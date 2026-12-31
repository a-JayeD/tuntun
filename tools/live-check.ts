/**
 * Plays one chapter on a published game, as two guests, over the public internet:
 *   npx tsx tools/live-check.ts https://tuntun.example.workers.dev [--no-chapter]
 * It leaves three guest players and one journey behind, which is why it plays once and no more.
 */
import { Agent } from "node:https";
import { Player, begin, play, sleep } from "../apps/server/test/player";

const base = process.argv[2]?.replace(/\/$/, "");
if (!base?.startsWith("https://")) { console.error("Give the address of the published game, starting with https://"); process.exit(2); }
Player.agent = new Agent({ proxyEnv: process.env } as ConstructorParameters<typeof Agent>[0]);
let bad = 0;
const check = (what: string, ok: unknown, more = "") => { console.log(`${ok ? "pass" : "FAIL"}  ${what}${more ? `  (${more})` : ""}`); if (!ok) bad++; };

const health = (await (await fetch(`${base}/api/health`)).json()) as { ok: boolean; voice: boolean; chapters: number };
check("the server answers", health.ok, `voice ${health.voice ? "on" : "not set up"}, ${health.chapters} chapters`);
const [p1, p2] = await Promise.all(["Test One", "Test Two"].map((n) => Player.guest(base, n))), { duoId } = (await p1.api("POST", "/duos", {})).data as { duoId: string };
const { number } = (await p1.api("POST", `/duos/${duoId}/number`)).data as { number: string };
check("an invitation is two digits", /^[1-9]\d$/.test(number), number);
await p1.join(duoId);
const { knock } = (await p2.api("POST", `/invites/${number}/knock`)).data as { knock: string };
await p1.waitFor("the knock", () => p1.log.some((m) => m.t === "KNOCKS" && m.list.length === 1));
check("typing it does not let anybody in", (await p2.ticket(duoId)).status === 404);
await p1.api("POST", `/duos/${knock}`.replace(/\/([^/]+)$/, "/knocks/$1"), { yes: true });
check("the inviter lets them in", ((await p2.api("GET", `/invites/knocks/${knock}`)).data as { state: string }).state === "yes");
await p2.join(duoId);
check("two guests share a room", p1.lobby?.members.length === 2 && p2.lobby?.members.length === 2);

const nobody = new Player(base), stranger = await Player.guest(base, "Test Stranger"), voice = (p: Player) => p.api("POST", `/duos/${duoId}/voice`);
check("nobody gets in without signing in", (await nobody.ticket(duoId)).status === 401 && (await voice(nobody)).status === 401);
check("another player cannot get in either", (await stranger.ticket(duoId)).status === 404 && (await voice(stranger)).status === 404);
if (health.voice) {
  const [a, b] = await Promise.all([voice(p1), voice(p2)]);
  check("both get a key to the same voice room", a.status === 200 && b.status === 200 && a.data.meetingId === b.data.meetingId && a.data.authToken !== b.data.authToken, `status ${a.status} and ${b.status}`);
}
if (process.argv.includes("--no-chapter")) { p1.leave(); p2.leave(); console.log(bad ? `${bad} failed.` : "All passed."); process.exit(bad ? 1 : 0); }

await begin(p1, p2, { chapter: 1 });
const trips: number[] = [], act = p1.act.bind(p1);
p1.act = async (a) => { const at = Date.now(), ack = await act(a); trips.push(Date.now() - at); return ack; };
const began = Date.now(), saves = () => p1.log.filter((m) => m.t === "CHECKPOINT_COMPLETED").length;
await play(p1, p2, () => saves() >= 2);
p2.drop();
await p1.waitFor("the pause", () => p1.paused, 60_000);
check("the story waits when one player drops", p1.paused);
await sleep(1000);
await p2.join(duoId);
await p1.waitFor("the return", () => !p1.paused);
check("the player comes back to the same place", p2.view?.beat === p1.view?.beat);
const refused = await play(p1, p2);
await p2.waitFor("the result", () => p1.result && p2.result);
trips.sort((a, b) => a - b);
check("the chapter finishes for both", JSON.stringify(p1.result) === JSON.stringify(p2.result), `${Math.round((Date.now() - began) / 1000)} s, ${saves()} checkpoints, ${refused.length} refused moves, an answer takes ${trips[trips.length >> 1]} ms`);

p1.leave(); p2.leave();
type Saved = { campaign: { chapters: { status: string }[]; totals: { contributions: Record<string, number> } } };
let saved: Saved | null = null;
for (let i = 0; i < 20 && saved?.campaign.chapters[0].status !== "complete"; i++) { await sleep(1000); saved = (await p2.api<Saved>("GET", `/duos/${duoId}/campaign`)).data; }
check("it is saved, and Chapter 2 is open", saved?.campaign.chapters[0].status === "complete" && saved.campaign.chapters[1].status === "unlocked", JSON.stringify(saved?.campaign.totals.contributions));
console.log(bad ? `${bad} failed.` : "All passed.");
process.exit(bad ? 1 : 0);
