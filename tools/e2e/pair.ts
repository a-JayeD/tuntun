import type { Action, ClientView, Prop, Role, StageBeat } from "@tuntun/engine";
import { CHAPTERS } from "@tuntun/content";
import { decide, type Memory } from "@tuntun/testkit";
import type { Browser, BrowserContext, Page } from "playwright";
import { createRequire } from "node:module";

export const playwright = createRequire(import.meta.url)("playwright") as typeof import("playwright");
export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** `small` is a modest phone with the browser's own bars still showing. `upright` is a phone nobody has turned yet. */
export type Size = "desktop" | "phone" | "small" | "tablet" | "upright";
const SIZES: Record<Size, object> = {
  desktop: { viewport: { width: 1280, height: 720 } },
  phone: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true },
  small: { viewport: { width: 667, height: 320 }, hasTouch: true, isMobile: true },
  tablet: { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true },
  upright: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
};
/** One real browser, driven only through what is on its screen. The page's state is read, never written. */
export class Seat {
  errors: string[] = [];
  constructor(readonly ctx: BrowserContext, readonly page: Page, readonly name: string, readonly base: string) {
    page.on("pageerror", (e) => this.errors.push(`${name}: ${e.message}`));
    page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|GPU stall/.test(m.text())) this.errors.push(`${name}: ${m.text().slice(0, 300)}`); });
  }
  static async open(browser: Browser, base: string, name: string, size: Size = "desktop", quality = "low") {
    const ctx = await browser.newContext({ ...SIZES[size], baseURL: base, permissions: ["microphone"] });
    await ctx.addInitScript((q) => { if (!localStorage.getItem("tuntun.settings")) localStorage.setItem("tuntun.settings", JSON.stringify({ graphics: { quality: q } })); (globalThis as any).__draw = 1; }, quality);
    return new Seat(ctx, await ctx.newPage(), name, base);
  }
  id(id: string) { return this.page.locator(`[data-testid="${id}"]`).locator("visible=true").last(); }
  async tap(id: string, timeout = 15_000) { await this.id(id).click({ timeout }); }
  async has(id: string) { return (await this.id(id).count()) > 0; }
  async signIn(path = "/start") {
    await this.page.goto(path);
    if (path === "/start") { await this.tap("skip-opening"); await this.tap("begin"); }
    await this.id("name").fill(this.name);
    await this.tap("submit");
    await this.tap("save-look");
  }
  /** Draw a few real frames, then take the picture. */
  async shot(path: string, frames = 3) {
    await this.page.evaluate((n) => { (globalThis as any).__draw = n; }, frames);
    await this.page.waitForFunction(() => (globalThis as any).__draw <= 0 || !document.querySelector("canvas"), undefined, { timeout: 20_000 }).catch(() => {});
    await this.page.screenshot({ path });
  }
  /** Words in Latin letters that are on the screen now, for a player who reads Bangla. */
  english() { return this.page.evaluate(() => { const out: string[] = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) { const t = n.textContent!.trim(), e = n.parentElement!; if (/[A-Za-z]{2}/.test(t) && !/^(SCRIPT|STYLE|TITLE|NOSCRIPT)$/.test(e.tagName) && e.getClientRects().length) out.push(t.slice(0, 160)); } for (const e of document.querySelectorAll("[placeholder],[aria-label]")) if (e.getClientRects().length) for (const k of ["placeholder", "aria-label"]) { const t = e.getAttribute(k) ?? ""; if (/[A-Za-z]{2}/.test(t)) out.push(`${k}: ${t.slice(0, 160)}`); } return out; }).catch(() => [] as string[]); }
  view() { return this.page.evaluate(() => { const g = globalThis as any; return g.__room ? { view: g.__room.getState().view, paused: g.__room.getState().paused, link: g.__room.getState().link, problem: g.__room.getState().problem, result: g.__room.getState().result, walking: g.__world?.walking ?? false, me: g.__world ? { ...g.__world.me } : null, panel: g.__hud?.getState().panel?.id ?? null } : null; }) as Promise<{ view: ClientView | null; paused: boolean; link: string; problem: unknown; result: any; walking: boolean; me: any; panel: string | null } | null>; }
  async walk(x: number, z: number, prop: string | null = null) {
    await this.page.evaluate(([a, b, p]) => (globalThis as any).__world?.walk(a, b, p), [x, z, prop] as const);
    for (let i = 0; i < 120; i++) { await sleep(60); if (!(await this.page.evaluate(() => (globalThis as any).__world?.walking ?? false))) break; }
    await sleep(120);
  }
}

const id = (a: Action) => `do-${a.type}${Object.entries(a).filter(([k]) => k !== "type").map(([, v]) => `-${Array.isArray(v) ? v.join("_") : v}`).join("")}`;
/** Turn a decision into the presses a person would make. Returns false when nothing on screen offers it yet. */
async function press(s: Seat, a: any, v: ClientView): Promise<boolean> {
  const st = v.stage!, view = st.view as any, click = async (k: string) => { if (!(await s.has(k))) return false; await s.tap(k, 4000); return true; };
  const steps = async (pre: string, by: number, sizes: number[]) => { let left = by; for (const z of [...sizes].sort((p, q) => q - p)) while (Math.abs(left) >= z) { if (!(await click(`${pre}${left > 0 ? "+" : "-"}${z}`))) return false; left -= Math.sign(left) * z; await sleep(60); } return true; };
  switch (a.type) {
    case "continue": return click("continue");
    case "place": return st.kind === "fuses" ? (await click(`fuse-${a.fuse}`)) && click(`slot-${a.slot}`) : (await click(`mine-${a.card}`)) && click(`time-${a.slot}`);
    case "aim": if (a.bearing === undefined) return (!a.dx || (await click(`do-aim-${a.dx}-0`))) && (!a.dy || (await click(`do-aim-0-${a.dy}`))); return (await steps("bearing", ((a.bearing - view.bearing + 540) % 360) - 180, [5, 30, 90])) && (await steps("elevation", a.elevation - view.elevation, [2, 10])) && (await sleep(450), true); // the wheel is sent once it stops turning
    case "connect": return (await click(`wire-${a.wire}`)) && click(`terminal-${a.terminal}`);
    case "volt": return steps("volt", a.value - view.volt, [1, 3]);
    case "power": if (a.value === undefined) break; { let left = a.value - view.power; for (const z of [10, 3]) while (Math.abs(left) >= z) { if (!(await click(`power${left > 0 ? z : -z}`))) return false; left -= Math.sign(left) * z; } return true; }
    case "turn": if (st.kind !== "tower") break; { let left = a.by; for (const z of [30, 10, 5]) while (Math.abs(left) >= z) { if (!(await click(`do-turn-${left > 0 ? z : -z}`))) return false; left -= Math.sign(left) * z; } return true; }
    case "wheel": if (st.kind !== "reel") break; return steps("wheel", ((a.value - view.wheel) % view.letters + view.letters) % view.letters, [1, 5]);
    case "file": return (await click(`photo-${a.photo}`)) && click(`card-${a.card}`);
    case "raise": for (const h of a.holes) if (!(await click(`hole-${h}`))) return false; return click("do-raise");
    case "word": if (!(await s.has("word"))) return false; await s.id("word").fill(a.text); return click("do-word");
    case "swap": return (await click(`shelf-${a.from}`)) && click(`shelf-${a.to}`);
    case "fit": { if (!(await click(`part-${a.part}`))) return false; for (let i = 0; i < a.rot; i++) await click("turn-part"); break; }
    case "spin": case "trade": { const picked = s.page.locator('[data-testid^="tile-"][aria-selected="true"]'), first = a.type === "spin" ? a.tile : a.from, on = (await picked.count()) ? await picked.first().getAttribute("data-testid") : null; if (on && on !== `tile-${first}`) await click(on); if (on !== `tile-${first}` && !(await click(`tile-${first}`))) return false; return a.type === "spin" ? click("spin-tile") : click(`tile-${a.to}`); }
    case "put": if (a.block !== undefined) return (await click(`block-${a.block}`)) && click(`pile-${a.gap}`); return (await click(`tray-${a.tray}`)) && click(`shelf-${a.slot}`);
    case "call": if (a.slot === undefined) break; return click(`shelf-${a.slot}`);
    case "key": if (a.key !== undefined) break; return click("do-key");
    case "brace": return click("do-brace");
    case "restock": if (await s.has("kitchen-tab-2")) await click("kitchen-tab-2"); break;
    case "bin": if (await s.has("kitchen-tab-1")) await click("kitchen-tab-1"); break;
  }
  return click(id(a));
}
const same = (x: any, y: any) => Object.keys(x).every((k) => x[k] === y[k]);
const scene = (p: Prop, v: ClientView) => !(p.look as any)?.scene || (p.look as any).scene === v.pos[v.seat].scene;

export interface PlayOptions { /** Collects whatever is still in English on the screens. */ english?: Map<string, string>; /** Stop early. */ until?(v: ClientView): boolean; onStage?(stage: string, n: number): Promise<void>; /** The first time each role uses a close-up in a stage. */ onPanel?(stage: string, role: Role, seat: Seat): Promise<void>; onLine?(cut: string, i: number): Promise<void>; onSolved?(stage: string): Promise<void>; limitMs?: number; trace?: boolean }
/** Give a press time to come back from the server, so that nothing is pressed twice. */
async function settled(s: Seat, before: ClientView) {
  const was = JSON.stringify(before.stage?.view);
  for (let i = 0; i < 7; i++) { await sleep(60); if (JSON.stringify((await s.view())?.view?.stage?.view) !== was) return; }
}
/** Play the running chapter to its end, both sides, through the real screens. */
export async function playThrough(p1: Seat, p2: Seat, o: PlayOptions = {}) {
  const shown = new Set<string>(), tried = new Set<string>(), memory: Memory = {}, started = Date.now(), stuck = { key: "", n: 0, since: Date.now() }; let last = "", alive = Date.now(), said = 0, quiet = false;
  const timings: Record<string, number> = {}; let stageAt = Date.now(), looked = 0;
  while (Date.now() - started < (o.limitMs ?? 540_000)) {
    const [a, b] = await Promise.all([p1.view(), p2.view()]);
    if (a?.result && b?.result) return { result: a.result, timings, ms: Date.now() - started };
    if (o.until && a?.view && o.until(a.view)) return { result: null, timings, ms: Date.now() - started };
    if (!a?.view || !b?.view || a.paused || b.paused) {
      if (o.trace && !quiet) { quiet = true; console.log(`  ${((Date.now() - started) / 1000).toFixed(1)}s paused: ${a?.link}/${b?.link}`); }
      if (Date.now() - alive > 40_000) throw new Error(`Paused for 40 s in ${last}: ${JSON.stringify([a, b].map((x) => ({ paused: x?.paused, link: x?.link, problem: x?.problem, view: !!x?.view })))}`);
      await sleep(200); continue;
    }
    if (quiet) { quiet = false; console.log(`  ${((Date.now() - started) / 1000).toFixed(1)}s going on, after ${((Date.now() - alive) / 1000).toFixed(1)}s`); }
    alive = Date.now();
    const key = a.view.cutscene ? `c:${a.view.cutscene.id}` : `s:${a.view.stage!.id}`;
    if (key !== last) { if (last) timings[last] = Date.now() - stageAt; stageAt = Date.now(); last = key; if (o.trace) console.log(`  ${((Date.now() - started) / 1000).toFixed(0)}s ${key}`); await sleep(500); if (a.view.stage) await o.onStage?.(a.view.stage.id, a.view.stage.index); continue; }
    if (a.view.beat !== b.view.beat || a.view.cutscene?.index !== b.view.cutscene?.index) { await sleep(80); continue; }
    if (o.english && a.view.stage && Date.now() - looked > 700) { looked = Date.now(); for (const t of (await Promise.all([p1.english(), p2.english()])).flat()) o.english.set(t, key); }
    if (a.view.stage?.solved) await o.onSolved?.(a.view.stage.id);
    if (a.view.cutscene && !a.view.cutscene.choice) { await o.onLine?.(a.view.cutscene.id, a.view.cutscene.index); }
    const step = decide(a.view, b.view, memory);
    if (process.env.TRACE === "2" && step.kind === "wait" && Date.now() - said > 3000) { said = Date.now(); console.log(`     waiting: A ${JSON.stringify(a.view.role === "A" ? a.view.stage?.view : b.view.stage?.view)?.slice(0, 700)}`); }
    if (step.kind === "wait") { await sleep(Math.min(step.ms, 250)); continue; }
    const s = step.role === a.view.role ? p1 : p2, v = s === p1 ? a.view : b.view, note = JSON.stringify(step);
    if (process.env.TRACE === "2") console.log(`     ${note} panel=${(s === p1 ? a : b).panel} at ${v.pos[v.seat].x.toFixed(1)},${v.pos[v.seat].z.toFixed(1)}`);
    if (stuck.key === note) stuck.n++; else { Object.assign(stuck, { key: note, n: 0, since: Date.now() }); tried.clear(); }
    if (stuck.n > 30 && Date.now() - stuck.since > 20_000) throw new Error(`Stuck in ${key} as ${step.role}: ${note}\nview ${JSON.stringify(v.stage?.view ?? v.cutscene).slice(0, 1500)}\npanel ${(s === p1 ? a : b).panel}, at ${JSON.stringify(v.pos[v.seat])}`);
    if (step.kind === "move") { await s.walk(step.x, step.z); continue; }
    if (step.kind === "travel") { const p = v.stage!.props.find((x) => x.id === step.prop)!; await s.walk(p.x, p.z, p.id); await sleep(250); continue; }
    const act = step.action as any;
    if (act.type === "next") { if (await s.has("next-line")) await s.tap("next-line", 4000).catch(() => {}); await sleep(60); continue; }
    if (act.type === "choose") { if (await s.has(`choose-${act.option}`)) await s.tap(`choose-${act.option}`); await sleep(150); continue; }
    if (act.type === "dig") { const chapter = CHAPTERS.find((c) => c.number === v.chapter)!, k = (chapter.beats[v.beat] as StageBeat).keepsake!, sp = k.spots.find((x) => x.id === act.spot)!; await s.walk(sp.x, sp.z, `spot-${sp.id}`); if (stuck.n > 6) memory.skipKeepsake = true; await sleep(200); continue; }
    // A thing in the world that does this when used.
    const direct = v.stage!.props.find((p) => p.act && scene(p, v) && same(act, p.act));
    if (direct) { await s.walk(direct.x, direct.z, direct.id); await sleep((direct.hold ?? 0) + 180); continue; }
    if (o.onPanel && (s === p1 ? a : b).panel && !shown.has(`${key}${step.role}`)) { shown.add(`${key}${step.role}`); await sleep(350); await o.onPanel(v.stage!.id, step.role as Role, s); continue; }
    if (await press(s, act, v).catch(() => false)) { await settled(s, v); continue; }
    // Otherwise the control is on something that is not open yet.
    const me = v.pos[v.seat], off = (p: Prop) => Math.hypot(p.x - me.x, p.z - me.z), doors = v.stage!.props.filter((p) => p.opens && scene(p, v) && !p.disabled).sort((x, y) => off(x) - off(y)); // nearest first, as a person would
    if (!doors.length) { await sleep(200); continue; }
    if (doors.every((d) => tried.has(d.id))) tried.clear(); // each one once, or two that are close together would be all it ever sees
    const p = doors.find((d) => !tried.has(d.id))!; tried.add(p.id); await s.walk(p.x, p.z, p.id); await sleep(260);
  }
  throw new Error(`Ran out of time in ${last}`);
}
export const roleOf = (v: ClientView): Role => v.role;

/** Pretend the earlier chapters are finished, straight in the test database. Only for starting a run part-way. */
export async function unlock(databaseUrl: string, p: Seat, chapter: number) {
  const { connect, schema: t, sqlTools: q } = await import("@tuntun/db");
  const id: string = await p.page.evaluate(() => fetch("/api/me").then((r) => r.json()).then((r) => r.me.id));
  const db = connect(databaseUrl), [m] = await db.select().from(t.duoMembers).where(q.eq(t.duoMembers.userId, id)), [c] = await db.select().from(t.campaigns).where(q.eq(t.campaigns.duoId, m.duoId));
  await db.insert(t.chapterUnlocks).values(Array.from({ length: chapter - 1 }, (_, i) => ({ campaignId: c.id, chapterId: i + 2 }))).onConflictDoNothing();
}
/** Two travellers, one invitation, both on the map. */
export async function pair(browser: Browser, base: string, size: Size | [Size, Size] = "desktop", quality = "low", names = ["Mira", "Ash"]) {
  const [s1, s2] = Array.isArray(size) ? size : [size, size];
  const [p1, p2] = await Promise.all([Seat.open(browser, base, names[0], s1, quality), Seat.open(browser, base, names[1], s2, quality)]);
  await p1.signIn();
  await p1.id("atlas").waitFor(); await p1.tap("new-duo");
  const code = (await p1.id("invite-code").innerText()).trim();
  await p2.page.goto(`/i/${code}`); await p2.tap("accept-new");
  await p2.id("name").fill(p2.name); await p2.tap("submit"); await p2.tap("save-look"); await p2.tap("accept"); await p1.tap("let-in");
  await p2.id("lobby").waitFor();
  return { p1, p2, code };
}
export async function begin(p1: Seat, p2: Seat, chapter = 1) {
  if (chapter > 1) { await p1.page.goto("/map"); await p1.id("chapter-sheet").waitFor(); for (let i = 1; i < chapter; i++) await p1.tap("chapter-next"); await p1.tap("to-lobby", 20_000); await p1.page.waitForURL(/\/lobby/); }
  for (const p of [p1, p2]) { if (/\/lobby/.test(p.page.url())) continue; if (!/\/map/.test(p.page.url())) await p.page.goto("/map"); await p.tap("to-lobby", 20_000); await p.page.waitForURL(/\/lobby/); }
  await Promise.all([p1.tap("ready"), p2.tap("ready")]);
  await p1.tap("start");
  await Promise.all([p1, p2].map((p) => p.tap("intro-go", 30_000)));
}

/**
 * Two travellers whose saved journey is already at the start of a stage. The save is written to the test database the
 * way the room writes one, and the room rebuilds itself from it, exactly as it would after losing everything.
 */
export async function pairAt(browser: Browser, base: string, databaseUrl: string, chapter: number, stage: string, size: Size = "desktop", quality = "low", names = ["Mira", "Ash"], on: { before?(p: Seat, i: number): Promise<void>; lobby?(p: Seat): Promise<void>; intro?(p: Seat): Promise<void> } = {}) {
  const [{ connect, schema: t, sqlTools: q }, { playChapter }] = await Promise.all([import("@tuntun/db"), import("../../packages/testkit/src/simulate")]);
  const beats = CHAPTERS.find((c) => c.number === chapter)!.beats, stages = beats.filter((b): b is StageBeat => b.type === "stage").map((b) => b.id);
  if (!stages.includes(stage)) throw new Error(`Chapter ${chapter} has ${stages.join(", ")}`);
  const state = playChapter(chapter, Math.floor(Math.random() * 1e9), "adventure", (s) => s.stage?.id === stage).s, headers = { "x-tuntun-client": "web" };
  const seats = await Promise.all(names.map((n) => Seat.open(browser, base, n, size, quality))) as [Seat, Seat], [p1, p2] = seats;
  if (on.before) await Promise.all(seats.map((p, i) => on.before!(p, i)));
  const ids = await Promise.all(seats.map(async (p) => (await (await p.ctx.request.post("/api/auth/guest", { headers, data: { name: p.name } })).json()).me.id as string));
  const duo = await (await p1.ctx.request.post("/api/duos", { headers, data: {} })).json();
  await p2.ctx.request.post(`/api/invites/${duo.code}/accept`, { headers, data: {} });
  const db = connect(databaseUrl), [c] = await db.select().from(t.campaigns).where(q.eq(t.campaigns.duoId, duo.duoId)), sessionId = crypto.randomUUID();
  if (chapter > 1) await db.insert(t.chapterUnlocks).values(Array.from({ length: chapter - 1 }, (_, i) => ({ campaignId: c.id, chapterId: i + 2 }))).onConflictDoNothing();
  await db.insert(t.gameSessions).values({ id: sessionId, campaignId: c.id, chapterId: chapter, difficulty: "adventure", seed: state.seed });
  await db.insert(t.chapterProgress).values({ campaignId: c.id, chapterId: chapter, status: "in_progress" }).onConflictDoUpdate({ target: [t.chapterProgress.campaignId, t.chapterProgress.chapterId], set: { status: "in_progress" } });
  await db.insert(t.sessionPlayers).values(ids.map((userId, i) => ({ sessionId, userId, seat: i ? ("p2" as const) : ("p1" as const) })));
  await db.insert(t.gameCheckpoints).values({ sessionId, stageId: "start", beat: state.beat, contributedP1: true, contributedP2: true, state });
  for (const p of seats) { await p.page.goto("/map"); await p.tap("to-lobby", 20_000); await p.page.waitForURL(/\/lobby/); }
  await on.lobby?.(p1);
  await Promise.all(seats.map((p) => p.tap("ready")));
  await p1.tap("start");
  await on.intro?.(p2);
  await Promise.all(seats.map((p) => p.tap("intro-go", 30_000)));
  return { p1, p2 };
}
