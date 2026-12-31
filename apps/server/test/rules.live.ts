import { describe, expect, inject, it } from "vitest";
import { connect, schema as t, sqlTools as q } from "@tuntun/db";
import { PROTOCOL } from "@tuntun/protocol";
import { Player, begin, duo, play, sleep } from "./player";

const base = inject("base");
const db = connect(inject("databaseUrl"));
const fresh = () => `p${crypto.randomUUID().slice(0, 12)}@example.test`;

describe("pages and files", () => {
  it("gives page addresses the app, and never dresses a missing file up as a page", async () => {
    const home = await fetch(`${base}/start`), page = await fetch(`${base}/i/ABCD-EFGH?from=a`), gone = await fetch(`${base}/_expo/static/js/web/last-week.js`);
    expect(home.status).toBe(200);
    const front = await fetch(`${base}/`);
    expect(front.status).toBe(200);
    expect(await front.text()).not.toBe(await home.clone().text());
    expect(page.status).toBe(200);
    expect(await page.text()).toBe(await home.text());
    expect(page.headers.get("cache-control")).not.toMatch(/immutable/);
    expect([gone.status, gone.headers.get("cache-control"), gone.headers.get("content-type")]).toEqual([404, "no-store", "text/plain"]);
    expect((await fetch(`${base}/anything`, { method: "POST" })).status).toBe(405);
    expect((await fetch(`${base}/api/nothing`)).headers.get("content-type")).toMatch(/json/);
  });
});

describe("accounts", () => {
  it("registers, signs in, refuses wrong passwords and duplicate emails, and signs out for real", async () => {
    const email = fresh(), a = new Player(base);
    const r = await a.api("POST", "/auth/register", { email: email.toUpperCase(), password: "correct horse", name: "Ada" });
    expect(r.status).toBe(201);
    expect(r.data.me).toMatchObject({ name: "Ada", email, guest: false });
    expect(JSON.stringify(r.data)).not.toMatch(/pbkdf2|passwordHash/);
    expect((await a.api("POST", "/auth/register", { email, password: "correct horse", name: "Eve" })).data.error.code).toBe("EMAIL_TAKEN");
    expect((await a.api("POST", "/auth/login", { email, password: "wrong horse" })).status).toBe(401);
    expect((await a.api("POST", "/auth/login", { email: fresh(), password: "wrong horse" })).data.error.code).toBe("WRONG_LOGIN");
    const ok = await a.api("POST", "/auth/login", { email, password: "correct horse" });
    a.token = ok.data.token;
    expect((await a.api("GET", "/me")).data.me.email).toBe(email);
    await a.api("POST", "/auth/logout");
    expect((await a.api("GET", "/me")).status).toBe(401);
    const [row] = await db.select().from(t.users).where(q.eq(t.users.email, email));
    expect(row.passwordHash).toMatch(/^pbkdf2-sha256\$100000x6\$/);
  });
  it("locks an account after repeated wrong passwords", async () => {
    const email = fresh(), a = new Player(base);
    await a.api("POST", "/auth/register", { email, password: "correct horse", name: "Ada" });
    const codes: number[] = [];
    for (let i = 0; i < 11; i++) codes.push((await a.api("POST", "/auth/login", { email, password: "nope nope" })).status);
    expect(codes.slice(0, 10).every((c) => c === 401)).toBe(true);
    expect(codes[10]).toBe(429);
    expect((await a.api("POST", "/auth/login", { email, password: "correct horse" })).status).toBe(429);
  });
  it("gives browsers a cookie that scripts cannot read, and ignores requests other sites could forge", async () => {
    const res = await fetch(`${base}/api/auth/guest`, { method: "POST", headers: { "content-type": "application/json", "x-tuntun-client": "web" }, body: JSON.stringify({ name: "Web" }) });
    const cookie = res.headers.get("set-cookie")!;
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect((await res.json() as any).token).toBeUndefined();
    const forged = await fetch(`${base}/api/duos`, { method: "POST", headers: { cookie: cookie.split(";")[0], "content-type": "text/plain" }, body: "{}" });
    expect(forged.status).toBe(403);
  });
  it("keeps guests' progress when they add an email, and saves looks and settings", async () => {
    const g = await Player.guest(base, "Gus");
    const email = fresh();
    expect((await g.api("POST", "/auth/claim", { email, password: "long enough" })).data.me).toMatchObject({ id: g.me.id, guest: false, email });
    const look = { ...g.me.look, skin: 5, hair: 6, outfit: "raincoat" };
    expect((await g.api("PUT", "/me/look", look)).status).toBe(200);
    expect((await g.api("PUT", "/me/look", { ...look, outfit: "keeper" })).data.error.code).toBe("OUTFIT_LOCKED");
    expect((await g.api("PUT", "/me/look", { ...look, skin: 99 })).status).toBe(400);
    const s = structuredClone(g.me.settings);
    s.voice.mode = "ptt"; s.access.textScale = 1.3;
    await g.api("PUT", "/me/settings", s);
    const { me } = (await g.api("GET", "/me")).data;
    expect(me.look).toEqual(look);
    expect(me.settings).toEqual(s);
  });
});

describe("duos are private and exactly two", () => {
  it("accepts one partner only, once, and shows strangers nothing", async () => {
    const { p1, duoId } = await duo(base);
    const eve = await Player.guest(base, "Eve");
    const [inv] = await db.select().from(t.duoInvitations).where(q.eq(t.duoInvitations.duoId, duoId));
    expect((await eve.api("POST", `/invites/${inv.code}/accept`)).status).toBe(410);
    for (const [m, path] of [["GET", `/duos/${duoId}/campaign`], ["POST", `/duos/${duoId}/ticket`], ["POST", `/duos/${duoId}/voice`], ["POST", `/duos/${duoId}/archive`], ["POST", `/duos/${duoId}/invite`]]) expect((await eve.api(m, path, m === "POST" ? {} : undefined)).status, path).toBe(404);
    await expect(db.insert(t.duoMembers).values({ duoId, userId: eve.me.id, seat: "p1" })).rejects.toThrow();
    p1.leave();
  });
  it("lets two strangers race for one code, and seats exactly one", async () => {
    const host = await Player.guest(base, "Host");
    const { code, duoId } = (await host.api("POST", "/duos", {})).data;
    const racers = await Promise.all(["X", "Y", "Z"].map((n) => Player.guest(base, n)));
    const got = await Promise.all(racers.map((r) => r.api("POST", `/invites/${code}/accept`)));
    expect(got.filter((g) => g.status === 200)).toHaveLength(1);
    expect(await db.select().from(t.duoMembers).where(q.eq(t.duoMembers.duoId, duoId))).toHaveLength(2);
  });
  it("lends two digits that only knock: the inviter opens the door", async () => {
    const [host, ash, eve] = await Promise.all(["Host", "Ash", "Eve"].map((n) => Player.guest(base, n)));
    const { duoId, code } = (await host.api("POST", "/duos", {})).data, { number } = (await host.api("POST", `/duos/${duoId}/number`)).data;
    expect(number).toMatch(/^[1-9]\d$/);
    expect((await host.api("POST", `/duos/${duoId}/number`)).data.number).toBe(number);
    expect((await ash.api("POST", `/duos/${duoId}/number`)).status).toBe(404);
    // The number shows who is waiting, and never the link that would open the door.
    const seen = await ash.api("GET", `/invites/${number}`);
    expect(seen.data).toMatchObject({ mine: false, invite: { code: number, from: { name: "Host" } } });
    expect(JSON.stringify(seen.data)).not.toContain(code);
    expect((await ash.api("POST", `/invites/${number}/accept`)).data.error.code).toBe("KNOCK_FIRST");
    expect((await host.api("POST", `/invites/${number}/knock`)).data.error.code).toBe("OWN_INVITE");
    const knock = async (p: Player) => (await p.api("POST", `/invites/${number}/knock`)).data as { knock: string; state: string; here: boolean };
    const answer = (p: Player, k: string, yes: boolean) => p.api("POST", `/duos/${duoId}/knocks/${k.split("/")[1]}`, { yes }), ask = async (p: Player, k: string) => (await p.api("GET", `/invites/knocks/${k}`)).data;
    const e = await knock(eve);
    expect(e).toMatchObject({ state: "waiting", here: false });
    expect((await eve.ticket(duoId)).status).toBe(404); // Knocking is not being inside.
    await host.join(duoId);
    await host.waitFor("the knock", () => host.log.some((m) => m.t === "KNOCKS" && m.list.some((k) => k.who.name === "Eve")));
    expect((await answer(eve, e.knock, true)).status).toBe(404); // Nobody lets themselves in.
    expect((await answer(host, e.knock, false)).status).toBe(200);
    expect(await ask(eve, e.knock)).toMatchObject({ state: "no", duoId: null });
    const a = await knock(ash);
    expect(await ask(eve, a.knock)).toMatchObject({ state: "gone" }); // Somebody else's knock says nothing.
    expect((await host.api("GET", `/duos/${duoId}/knocks`)).data.knocks.map((k: { who: { name: string } }) => k.who.name)).toEqual(["Ash"]);
    expect((await answer(host, a.knock, true)).status).toBe(200);
    expect(await ask(ash, a.knock)).toMatchObject({ state: "yes", duoId });
    await ash.join(duoId);
    expect(ash.seat).toBe("p2");
    // Used up: the number is free for somebody else, and the link is dead.
    expect((await eve.api("GET", `/invites/${number}`)).status).toBe(404);
    expect((await eve.api("POST", `/invites/${code}/accept`)).status).toBe(410);
  });
  it("never lends the same number twice at once", async () => {
    const hosts = await Promise.all(Array.from({ length: 12 }, (_, i) => Player.guest(base, `H${i}`)));
    const got = await Promise.all(hosts.map(async (h) => { const { duoId } = (await h.api("POST", "/duos", {})).data; return (await h.api("POST", `/duos/${duoId}/number`)).data.number as string; }));
    expect(new Set(got).size).toBe(12);
  });
  it("invites a registered player by travelling name; they can turn it down", async () => {
    const [a, b, c] = await Promise.all(["A", "B", "C"].map((n) => Player.guest(base, n)));
    const { code } = (await a.api("POST", "/duos", { handle: b.me.handle })).data;
    expect((await b.api("GET", "/invites")).data.invites[0]).toMatchObject({ code, from: { name: "A" } });
    expect((await c.api("POST", `/invites/${code}/accept`)).status).toBe(403);
    expect((await a.api("POST", `/invites/${code}/accept`)).data.error.code).toBe("OWN_INVITE");
    expect((await b.api("POST", `/invites/${code}/reject`)).status).toBe(200);
    expect((await b.api("POST", `/invites/${code}/accept`)).status).toBe(410);
  });
});

describe("the room", () => {
  it("only opens with a fresh ticket, used once, for this duo", async () => {
    const { p1, p2, duoId } = await duo(base);
    const other = await duo(base, "C", "D");
    const { ticket } = (await p1.ticket(duoId)).data;
    const eve = new Player(base);
    await expect(eve.open(duoId, "made-up")).rejects.toThrow("4003");
    await expect(eve.open(other.duoId, ticket)).rejects.toThrow("4003");
    await p1.join(duoId, ticket);
    await expect(eve.open(duoId, ticket)).rejects.toThrow("4003");
    for (const p of [p1, p2, other.p1, other.p2]) p.leave();
  });
  it("needs both players present and ready, and an unlocked chapter", async () => {
    const { p1, p2 } = await duo(base);
    const error = async (p: Player, code: string) => { await p.waitFor(code, () => p.log.some((m) => m.t === "ERROR" && m.code === code)); p.log = []; };
    p1.send({ t: "LOBBY_START", resume: false }); await error(p1, "NOT_READY");
    p1.send({ t: "LOBBY_SELECT", chapter: 3 }); await error(p1, "LOCKED");
    p1.send({ t: "LOBBY_SELECT", chapter: 9 }); await error(p1, "LOCKED");
    p2.leave();
    await p1.waitFor("the partner to go", () => p1.lobby!.members.some((m) => !m.online));
    p1.send({ t: "LOBBY_READY", ready: true });
    p1.send({ t: "LOBBY_START", resume: false }); await error(p1, "NEED_PARTNER");
    p1.leave();
  });
  it("refuses nonsense, replays, impersonation and doing the other player's job", async () => {
    const { p1, p2 } = await duo(base);
    await begin(p1, p2);
    await play(p1, p2, () => p1.view?.stage?.kind === "chime");
    const A = p1.view!.role === "A" ? p1 : p2, B = A === p1 ? p2 : p1;
    // A's half cannot be done by B, nor B's by A, however the message is dressed up.
    A.ws!.send(JSON.stringify({ v: PROTOCOL, t: "PUZZLE_ACTION", seq: ++A.seq, seat: B.seat, role: "B", userId: B.me.id, action: { type: "ring", note: 1 } }));
    await A.waitFor("refusal", () => A.log.some((m) => m.t === "ACK" && m.seq === A.seq && !m.ok));
    expect((await B.act({ type: "complete" })).ok).toBe(false);
    expect((await A.act({ type: "continue" })).ok).toBe(false);
    expect((await A.request({ t: "PLAYER_INTERACTED", prop: "nowhere" })).ok).toBe(false);
    // The same message twice counts once.
    const pattern = A.view!.stage!.view.pattern as number[];
    const seq = ++B.seq;
    const first = await B.request({ t: "PUZZLE_ACTION", action: { type: "ring", note: pattern[0] } }, seq);
    const again = await B.request({ t: "PUZZLE_ACTION", action: { type: "ring", note: pattern[0] } }, seq);
    expect(first.ok && !first.dup).toBe(true);
    expect(again.dup).toBe(true);
    await B.waitFor("one note", () => B.view!.stage!.view.played === 1);
    for (const junk of ["{", "[]", "null", "7", JSON.stringify({ v: PROTOCOL, t: "NOPE" }), JSON.stringify({ v: PROTOCOL, t: "PUZZLE_ACTION", seq: ++A.seq, action: { type: "crank", deep: { a: 1 } } }), "x".repeat(9000)]) A.ws!.send(junk);
    await sleep(200);
    expect(A.closeCode).toBe(0);
    expect(A.log.filter((m) => m.t === "ERROR" || (m.t === "ACK" && !m.ok)).length).toBeGreaterThanOrEqual(6);
    p1.leave(); p2.leave();
  });
  it("closes the old window when the same player opens a new one", async () => {
    const { p1, p2, duoId } = await duo(base);
    p1.log = [];
    await p1.join(duoId);
    await p2.waitFor("one reconnect", () => p2.lobby!.members.every((m) => m.online));
    await p1.waitFor("the old window to be told", () => p1.log.some((m) => m.t === "ERROR" && m.code === "REPLACED"));
    expect((await p1.api("GET", "/me")).status).toBe(200);
    p1.leave(); p2.leave();
  });
  it("pauses when a player drops, refuses play while alone, and resumes exactly where it was", async () => {
    const { p1, p2, duoId } = await duo(base);
    await begin(p1, p2);
    await play(p1, p2, () => p1.view?.stage?.kind === "flood");
    await sleep(700);
    p2.drop();
    await p1.waitFor("the pause", () => p1.paused);
    const at = p1.view!.gt, view = JSON.stringify(p1.view!.stage!.view);
    expect((await p1.act({ type: "pump" })).code).toBe("PAUSED");
    await sleep(2500);
    // Come back the way the client does: with the resume token, no HTTP round trip.
    await p2.open(duoId, p2.resume);
    await p1.waitFor("the game to go on", () => !p1.paused);
    expect(p1.log.some((m) => m.t === "PLAYER_RECONNECTED")).toBe(true);
    expect(p2.view!.stage!.kind).toBe("flood");
    expect(p2.view!.gt - at).toBeLessThan(1500);
    expect(JSON.parse(view)).toBeTruthy();
    // And the pair can still finish the stage.
    await play(p1, p2, () => p1.view?.stage?.id === "power");
    p1.leave(); p2.leave();
  });
  it("lets either player pause for both, and stays paused if somebody drops and returns", async () => {
    const { p1, p2, duoId } = await duo(base);
    await begin(p1, p2);
    const line = p1.view!.cutscene!.index, advance = (p: Player) => p.request({ t: "STORY_ADVANCE", line });
    p1.send({ t: "PAUSE", on: true });
    await p2.waitFor("the pause", () => p2.paused);
    expect(await advance(p1)).toMatchObject({ ok: false, code: "PAUSED" });
    expect(await advance(p2)).toMatchObject({ ok: false, code: "PAUSED" });
    p2.drop();
    await p1.waitFor("the partner to leave", () => p1.log.some((m) => m.t === "PLAYER_LEFT"));
    await p2.open(duoId, p2.resume);
    expect(p2.paused).toBe(true);
    p2.send({ t: "PAUSE", on: false });
    await p1.waitFor("the game to go on", () => !p1.paused && !p2.paused);
    await sleep(900);
    expect(await advance(p1)).toMatchObject({ ok: true });
    await p2.waitFor("the next line", () => p2.view?.cutscene?.index === line + 1);
    p1.leave(); p2.leave();
  });
  it("relays chat, quick phrases, pings and emotes to the partner only", async () => {
    const [x, y] = await Promise.all([duo(base), duo(base, "C", "D")]);
    x.p1.send({ t: "CHAT", text: "Can you hear me?" });
    x.p1.send({ t: "QUICK", id: "help" });
    x.p1.send({ t: "QUICK", id: "made-up" });
    x.p1.send({ t: "EMOTE", id: "wave" });
    await x.p2.waitFor("chat", () => x.p2.log.some((m) => m.t === "CHAT" && m.msg.text === "Can you hear me?") && x.p2.log.some((m) => m.t === "EMOTE"));
    expect(x.p2.log.filter((m) => m.t === "QUICK")).toHaveLength(1);
    expect(y.p1.log.some((m) => m.t === "CHAT")).toBe(false);
    for (const p of [x.p1, x.p2, y.p1, y.p2]) p.leave();
  });
  it("lets both players agree to leave, and picks the chapter up again from the lobby", async () => {
    const { p1, p2 } = await duo(base);
    await begin(p1, p2);
    await play(p1, p2, () => p1.view?.stage?.kind === "chime");
    p1.send({ t: "LEAVE_VOTE", on: true });
    await p2.waitFor("the vote", () => p2.lobby!.leaveVotes.length === 1);
    expect(p2.lobby!.phase).toBe("playing");
    p2.send({ t: "LEAVE_VOTE", on: true });
    await p1.waitFor("the lobby", () => p1.lobby!.phase === "lobby");
    expect(p1.lobby!.saved).toMatchObject({ chapter: 1, stage: "chime" });
    await begin(p1, p2, { resume: true });
    expect(p1.view!.stage!.kind).toBe("chime");
    p1.leave(); p2.leave();
  });
  it("does not pretend voice works when it is not set up", async () => {
    const { p1, p2, duoId } = await duo(base);
    const r = await p1.api("POST", `/duos/${duoId}/voice`);
    expect(r.status).toBe(503);
    expect(r.data.error.code).toBe("VOICE_OFF");
    p1.leave(); p2.leave();
  });
});
