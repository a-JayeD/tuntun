import { other, type Ctx, type Mechanic, type Role } from "../types";
import { clamp, int, mod, need, str, unknown } from "../util";

/* Puzzles for chapters 6 to 18. Each one can wear many costumes: a chapter gives it words, names and numbers through `cfg`. */
const by = <T>(ctx: Ctx, casual: T, adventure: T, challenge: T): T => ({ casual, adventure, challenge })[ctx.difficulty];
/** What a chapter would like said when something happens, or the usual thing. */
export const told = (ctx: Ctx, key: string, usual: string): string => { const x = ctx.cfg.say?.[key]; return Array.isArray(x) ? ctx.pick(x as string[]) : (x ?? usual); };
const oops = (ctx: Ctx, text: string, sfx = "thud", shake = 0) => { ctx.mistake(); ctx.fx({ t: "sfx", id: sfx }); if (shake) ctx.fx({ t: "shake", power: shake }); ctx.fx({ t: "toast", text, tone: "bad" }); };
const good = (ctx: Ctx, text: string, sfx = "discover") => { ctx.fx({ t: "sfx", id: sfx }); ctx.fx({ t: "toast", text, tone: "good" }); };

/* ------------------------------------------------------------------ The checklist */
export interface Switch { shape: number; tint: number }
interface Launch { plate: number; switches: Switch[]; pages: { plate: number; steps: number[] }[]; at: number; phase: "list" | "go" | "done"; go: Partial<Record<Role, number>> }
/** A sits among unlabelled switches; B has four checklists and has to be told which one is for this machine. */
export const launch: Mechanic<Launch> = {
  kind: "launch",
  init: (ctx) => {
    const all = ctx.shuffle(Array.from({ length: 16 }, (_, i): Switch => ({ shape: i % 4, tint: Math.floor(i / 4) }))), switches = all.slice(0, 8), n = by(ctx, 4, 6, 8), plates = ctx.shuffle([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, 4);
    return { plate: ctx.pick(plates), switches, pages: plates.map((plate) => ({ plate, steps: ctx.shuffle([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, n) })), at: 0, phase: "list", go: {} };
  },
  act: (s, role, a, ctx) => {
    if (a.type === "flip") {
      need(role === "A" && s.phase === "list", "NOT_NOW"); const i = int(a, "switch", 0, 7), steps = s.pages.find((p) => p.plate === s.plate)!.steps;
      ctx.fx({ t: "sfx", id: "switch" });
      if (steps[s.at] !== i) { s.at = 0; return oops(ctx, told(ctx, "wrong", "A bell rings, disappointed. Every switch flips back. From the top."), "power-down"); }
      if (++s.at === steps.length) { s.phase = "go"; ctx.contribute("A", "list"); good(ctx, told(ctx, "ready", "Everything is awake. Now both of you, together.")); }
    } else if (a.type === "go") {
      need(s.phase === "go", "NOT_NOW"); s.go[role] = ctx.gt; ctx.fx({ t: "sfx", id: "click" }); const mine = s.go[role]!, theirs = s.go[other(role)];
      if (theirs === undefined) return;
      if (Math.abs(mine - theirs) > 4000 * ctx.ease) { s.go = { [role]: mine }; return void ctx.fx({ t: "toast", text: told(ctx, "late", "Too far apart. Count it down, and press together."), tone: "info" }); }
      s.phase = "done"; ctx.contribute("A", "go"); ctx.contribute("B", "go"); ctx.fx({ t: "sfx", id: "beacon-full" }); ctx.fx({ t: "shake", power: 0.7 });
    } else unknown(a);
  },
  view: (s, role) => (role === "A" ? { phase: s.phase, plate: s.plate, switches: s.switches.map((x, i) => ({ ...x, on: s.pages.find((p) => p.plate === s.plate)!.steps.slice(0, s.at).includes(i) })), at: s.at, of: s.pages[0].steps.length, pressed: s.go.A !== undefined, partnerPressed: s.go.B !== undefined }
    : { phase: s.phase, pages: s.pages.map((p) => ({ plate: p.plate, steps: p.steps.map((i) => s.switches[i]) })), at: s.at, of: s.pages[0].steps.length, pressed: s.go.B !== undefined, partnerPressed: s.go.A !== undefined }),
  solved: (s) => s.phase === "done",
};

/* ------------------------------------------------------------------ Steering blind */
interface Pilot { go: Record<Role, boolean>; rows: boolean[][]; drift: number[]; row: number; lane: number; hull: number; charge: number; clock: number; saved: number }
export const LANES = 5;
/** A holds the wheel and feels the current; B sees what is coming and can clear one thing out of the way at a time. */
export const pilot: Mechanic<Pilot> = {
  kind: "pilot", tickMs: 250,
  init: (ctx) => {
    const n = by(ctx, 14, 20, 28), rows: boolean[][] = [], drift: number[] = [];
    for (let r = 0; r < n; r++) {
      const wall = r > 3 && r % 6 === 4, blocked = by(ctx, 2, 3, 3), hit = wall ? [0, 1, 2, 3, 4] : ctx.shuffle([0, 1, 2, 3, 4]).slice(0, r < 1 ? 0 : blocked - (ctx.rand() < 0.4 ? 1 : 0));
      rows.push(Array.from({ length: LANES }, (_, i) => hit.includes(i))); drift.push(r > 1 && ctx.rand() < by(ctx, 0.2, 0.35, 0.5) ? (ctx.rand() < 0.5 ? -1 : 1) : 0);
    }
    return { go: { A: false, B: false }, rows, drift, row: 0, lane: 2, hull: 3, charge: 2, clock: 0, saved: 0 };
  },
  act: (s, role, a, ctx) => {
    if (a.type === "go") { s.go[role] = true; ctx.fx({ t: "sfx", id: "click" }); return; }
    need(s.go.A && s.go.B, "NOT_NOW", "You both have to be ready first.");
    if (a.type === "steer") { need(role === "A", "NOT_YOURS"); s.lane = clamp(s.lane + (int(a, "dir", -1, 1) || 1), 0, LANES - 1); ctx.contribute("A", "steer"); ctx.fx({ t: "sfx", id: "gear", to: "A" }); }
    else if (a.type === "clear") {
      need(role === "B", "NOT_YOURS"); need(s.charge >= 1, "EMPTY_CHARGE", told(ctx, "empty", "It needs a moment to fill up again.")); const d = int(a, "ahead", 1, 4), lane = int(a, "lane", 0, LANES - 1), row = s.rows[s.row + d]; need(row?.[lane], "EMPTY");
      row[lane] = false; s.charge--; ctx.contribute("B", "clear"); ctx.fx({ t: "sfx", id: "zap" }); ctx.fx({ t: "burst", kind: "sparks" });
    } else unknown(a);
  },
  tick: (s, dt, ctx) => {
    if (!s.go.A || !s.go.B || s.row >= s.rows.length - 1) return;
    s.clock += dt; const step = by(ctx, 4200, 3300, 2500); if (s.clock < step) return; s.clock = 0;
    s.lane = clamp(s.lane + s.drift[s.row], 0, LANES - 1); const next = s.rows[s.row + 1];
    if (next[s.lane]) {
      s.hull--; next[s.lane] = false; ctx.contribute("B", "watch");
      if (s.hull <= 0) { s.row = s.saved; s.hull = 3; s.lane = 2; s.charge = 2; return oops(ctx, told(ctx, "lost", "That was one bump too many. Back a little way, and breathe."), "clatter", 1); }
      return oops(ctx, told(ctx, "hit", "Bump! Something is now slightly less attached than it was."), "clatter", 0.8);
    }
    s.row++; s.charge = Math.min(2, s.charge + 0.25); if (s.row % 7 === 0) { s.saved = s.row; ctx.contribute("B", "watch"); }
    // Holding steady is steering too: a lucky pair may never have had to turn the wheel.
    if (s.row >= s.rows.length - 1) { ctx.contribute("A", "arrive"); ctx.contribute("B", "arrive"); ctx.fx({ t: "sfx", id: "discover" }); }
  },
  view: (s, role, ctx) => {
    const common = { ready: s.go[role], partnerReady: s.go[other(role)], lane: s.lane, lanes: LANES, hull: s.hull, row: s.row, of: s.rows.length - 1, next: 1 - s.clock / by(ctx, 4200, 3300, 2500) };
    return role === "A" ? { ...common, drift: s.drift[s.row] ?? 0 } : { ...common, ahead: [1, 2, 3, 4].map((d) => s.rows[s.row + d] ?? null), charge: Math.floor(s.charge) };
  },
  solved: (s) => s.row >= s.rows.length - 1,
};

/* ------------------------------------------------------------------ Plates in the air */
interface Juggle { go: Record<Role, boolean>; level: number[]; rate: number[]; surge: number; surgeT: number; left: number; rest: Record<Role, number>; upset: number }
/** Four things run down. You can top up two of them, and see only the two that are not yours. */
export const juggle: Mechanic<Juggle> = {
  kind: "juggle", tickMs: 250,
  init: (ctx) => ({ go: { A: false, B: false }, level: [70, 60, 65, 75], rate: [0, 0, 0, 0].map(() => 3 + ctx.rand() * 1.6), surge: -1, surgeT: 9000, left: by(ctx, 40_000, 60_000, 80_000), rest: { A: 0, B: 0 }, upset: 0 }),
  act: (s, role, a, ctx) => {
    if (a.type === "go") { s.go[role] = true; ctx.fx({ t: "sfx", id: "click" }); return; }
    if (a.type !== "tend") unknown(a);
    need(s.go.A && s.go.B, "NOT_NOW", "You both have to be ready first."); const i = int(a, "which", 0, 3); need(i < 2 === (role === "A"), "NOT_YOURS"); need(ctx.gt >= s.rest[role], "TIRED"); s.rest[role] = ctx.gt + 650;
    s.level[i] += 24; ctx.contribute(role, `tend-${i}`); ctx.fx({ t: "sfx", id: "valve", to: role });
    if (s.level[i] > 112) { s.level[i] = 45; oops(ctx, told(ctx, "over", "Too much! It bursts, and most of it goes on the ceiling."), "steam", 0.3); } else s.level[i] = Math.min(100, s.level[i]);
  },
  tick: (s, dt, ctx) => {
    if (!s.go.A || !s.go.B || s.left <= 0) return;
    const t = dt / 1000 / ctx.ease; s.surgeT -= dt; if (s.surgeT < 0) { s.surge = s.surge < 0 ? ctx.int(0, 3) : -1; s.surgeT = s.surge < 0 ? 5000 + ctx.rand() * 4000 : 4000; if (s.surge >= 0) ctx.fx({ t: "sfx", id: "creak" }); }
    s.level = s.level.map((v, i) => v - s.rate[i] * t * (s.surge === i ? 2.6 : 1)); s.left -= dt;
    if (s.level.some((v) => v <= 0)) { s.level = [60, 60, 60, 60]; s.surge = -1; s.left = Math.min(by(ctx, 40_000, 60_000, 80_000), s.left + 12_000); s.upset++; oops(ctx, told(ctx, "out", "One of them ran out. You catch it just in time, but it cost you."), "power-down", 0.6); }
    if (s.left <= 0) ctx.fx({ t: "sfx", id: "discover" });
  },
  view: (s, role, ctx) => { const mine = role === "A" ? [0, 1] : [2, 3], names = (ctx.cfg.names ?? []) as string[]; return { ready: s.go[role], partnerReady: s.go[other(role)], mine: mine.map((id) => ({ id, name: names[id] })), theirs: [0, 1, 2, 3].filter((i) => !mine.includes(i)).map((id) => ({ id, name: names[id], level: Math.round(s.level[id]), surge: s.surge === id })), left: Math.max(0, s.left), of: by(ctx, 40_000, 60_000, 80_000) }; },
  solved: (s) => s.left <= 0,
};

/* ------------------------------------------------------------------ Two halves of a wave */
export interface Wave { tall: number; wide: number; shift: number }
interface Signal { goal: Wave; now: Wave; round: number; misses: number; heard: number }
/** B hears what the signal should be; A sees what it is. Each of them has some of the knobs. */
export const signal: Mechanic<Signal> = {
  kind: "signal",
  init: (ctx) => ({ goal: wave(ctx), now: { tall: 3, wide: 3, shift: 0 }, round: 0, misses: 0, heard: 0 }),
  act: (s, role, a, ctx) => {
    if (a.type === "knob") {
      const k = str(a, "which", ["tall", "wide", "shift"]) as keyof Wave; need((k === "wide") === (role === "B"), "NOT_YOURS"); const d = int(a, "dir", -1, 1) || 1;
      s.now[k] = k === "shift" ? mod(s.now.shift + d, 4) : clamp(s.now[k] + d, 1, 5); ctx.contribute(role, "tune"); ctx.fx({ t: "sfx", id: "ratchet", to: role });
    } else if (a.type === "lock") {
      need(role === "B", "NOT_YOURS"); const g = s.goal, n = s.now;
      if (g.tall !== n.tall || g.wide !== n.wide || g.shift !== n.shift) { s.misses++; const off = [g.tall !== n.tall, g.wide !== n.wide, g.shift !== n.shift].filter(Boolean).length; return oops(ctx, off === 1 ? told(ctx, "near", "Nearly. One thing about it is still wrong.") : told(ctx, "noise", "Only noise. More than one thing is off."), "radio"); }
      const lines = (ctx.cfg.messages ?? []) as string[]; s.round++; ctx.contribute("B", `lock-${s.round}`); ctx.contribute("A", `lock-${s.round}`); ctx.fx({ t: "sfx", id: "radio" }); ctx.fx({ t: "burst", kind: "stars" }); if (lines[s.round - 1]) ctx.fx({ t: "toast", text: lines[s.round - 1], tone: "good" });
      if (s.round < rounds(ctx)) { const was = s.goal; do s.goal = wave(ctx); while (s.goal.tall === was.tall && s.goal.wide === was.wide); }
    } else unknown(a);
  },
  view: (s, role, ctx) => { const common = { round: s.round, rounds: rounds(ctx), heard: ((ctx.cfg.messages ?? []) as string[]).slice(0, s.round) }; return role === "A" ? { ...common, now: s.now } : { ...common, goal: s.goal }; },
  solved: (s) => s.round >= 3,
};
const rounds = (_c: Ctx) => 3;
const wave = (ctx: Ctx): Wave => { const w = { tall: ctx.int(1, 5), wide: ctx.int(1, 5), shift: ctx.int(0, 3) }; return w.tall === 3 && w.wide === 3 ? { ...w, tall: 5 } : w; };

/* ------------------------------------------------------------------ Building a way up */
export interface Block { id: number; name: number; h: number; flat: boolean }
interface Stack { blocks: Block[]; gaps: { need: number; pile: number[]; done: boolean }[]; falls: number }
const fits = (free: Block[], gaps: number[]): boolean => {
  if (!gaps.length) return true; const [g, ...rest] = gaps;
  for (let m = 1; m < 1 << free.length; m++) { const pick = free.filter((_, i) => m & (1 << i)); if (pick.length > 4 || pick.reduce((n, b) => n + b.h, 0) !== g || !pick.some((b) => b.flat)) continue; if (fits(free.filter((b) => !pick.includes(b)), rest)) return true; }
  return false;
};
/** A knows how high each pile must be, and climbs it. B knows how tall things are, and which of them will roll. */
export const stack: Mechanic<Stack> = {
  kind: "stack",
  init: (ctx) => {
    const gaps: Stack["gaps"] = [], blocks: Block[] = [], names = ctx.shuffle(Array.from({ length: ((ctx.cfg.blocks ?? []) as string[]).length || 10 }, (_, i) => i));
    for (let g = 0; g < 3; g++) { let need = 0; const n = g ? ctx.int(2, 3) : 2; for (let i = 0; i < n; i++) { const h = ctx.int(1, 5); need += h; blocks.push({ id: 0, name: 0, h, flat: i === 0 || ctx.rand() < 0.35 }); } gaps.push({ need, pile: [], done: false }); }
    for (let i = 0; i < by(ctx, 1, 2, 3) && blocks.length < 10; i++) blocks.push({ id: 0, name: 0, h: ctx.int(1, 5), flat: ctx.rand() < 0.4 });
    return { gaps, falls: 0, blocks: ctx.shuffle(blocks).map((b, id) => ({ ...b, id, name: names[id % names.length] })) };
  },
  act: (s, role, a, ctx) => {
    const g = s.gaps[int(a, "gap", 0, s.gaps.length - 1)]; need(!g.done, "ALREADY_DONE");
    if (a.type === "put") { need(role === "B", "NOT_YOURS"); const id = int(a, "block", 0, s.blocks.length - 1); need(!s.gaps.some((x) => x.pile.includes(id)), "TAKEN"); need(g.pile.length < 4, "FULL"); g.pile.push(id); ctx.contribute("B", "pile"); ctx.fx({ t: "sfx", id: "wood" }); }
    else if (a.type === "take") { need(role === "B", "NOT_YOURS"); need(g.pile.length, "EMPTY"); g.pile.pop(); ctx.fx({ t: "sfx", id: "wood" }); }
    else if (a.type === "climb") {
      need(role === "A", "NOT_YOURS"); need(g.pile.length, "EMPTY"); const high = g.pile.reduce((n, id) => n + s.blocks[id].h, 0), roll = !s.blocks[g.pile[0]].flat;
      if (roll || high !== g.need) { g.pile = []; s.falls++; ctx.fx({ t: "bubble", who: "A", text: roll ? told(ctx, "roll", "The bottom one ROLLED. Who puts a round thing at the bottom?") : high < g.need ? told(ctx, "short", "Too low! I am hanging by my fingernails!") : told(ctx, "tall", "Too high! I have hit my head on the sky!") }); return oops(ctx, told(ctx, "fall", "The whole pile comes down, with great enthusiasm."), "clatter", 0.5); }
      g.done = true; ctx.contribute("A", "climb"); ctx.fx({ t: "sfx", id: "discover" });
      const left = s.gaps.filter((x) => !x.done), used = s.gaps.flatMap((x) => (x.done ? x.pile : [])); for (const x of left) x.pile = [];
      while (left.length && !fits(s.blocks.filter((b) => !used.includes(b.id)), left.map((x) => x.need))) s.blocks.push({ id: s.blocks.length, name: s.blocks.length % 10, h: Math.min(5, left[0].need), flat: true }, ...(left[0].need > 5 ? [{ id: s.blocks.length + 1, name: (s.blocks.length + 1) % 10, h: left[0].need - 5, flat: true }] : []));
    } else unknown(a);
  },
  view: (s, role, ctx) => (role === "A" ? { gaps: s.gaps.map((g) => ({ need: g.need, piled: g.pile.length, done: g.done })) } : { names: ctx.cfg.blocks ?? null, blocks: s.blocks.map((b) => ({ ...b, used: s.gaps.some((g) => g.pile.includes(b.id)) })), gaps: s.gaps.map((g) => ({ pile: g.pile, done: g.done })) }),
  solved: (s) => s.gaps.every((g) => g.done),
};

/* ------------------------------------------------------------------ Past the sleeping thing */
interface Sneak { at: number; of: number; squeaks: number[]; mood: "calm" | "stirring" | "awake"; until: number; readyAt: number; deep: boolean; caught: number; saved: number }
/** A watches the creature. B watches the floor. Only one of them can move, and never while it is looking. */
export const sneak: Mechanic<Sneak> = {
  kind: "sneak", tickMs: 250,
  init: (ctx) => { const of = by(ctx, 12, 16, 22), squeaks: number[] = []; for (let i = 3; i < of; i += ctx.int(3, 4)) squeaks.push(i); return { at: 0, of, squeaks, mood: "calm", until: ctx.gt + 6000, readyAt: 0, deep: false, caught: 0, saved: 0 }; },
  act: (s, role, a, ctx) => {
    if (a.type === "distract") { need(role === "A", "NOT_YOURS"); need(ctx.gt >= s.readyAt, "TIRED"); need(s.mood !== "calm", "NOT_NOW", told(ctx, "early", "It is calm already. Save it for when you need it.")); s.readyAt = ctx.gt + 9000 * (2 - Math.min(1.5, ctx.ease)); s.mood = "calm"; s.deep = false; s.until = ctx.gt + 6500 * ctx.ease; ctx.contribute("A", "distract"); ctx.fx({ t: "sfx", id: "chirp-hi" }); return; }
    if (a.type !== "step" && a.type !== "hop") unknown(a);
    need(role === "B", "NOT_YOURS"); const to = Math.min(s.of, s.at + (a.type === "hop" ? 2 : 1));
    if (s.mood === "awake") return caught(s, ctx, told(ctx, "seen", "It looked straight at you. You looked straight at it. You are now back where you started."));
    s.at = to; ctx.contribute("B", "creep"); ctx.fx({ t: "sfx", id: a.type === "hop" ? "step-run" : "step" });
    if (s.squeaks.includes(to) && to < s.of) { ctx.mistake(); s.mood = "awake"; s.until = ctx.gt + 3500; ctx.fx({ t: "sfx", id: "creak" }); ctx.fx({ t: "bubble", who: "B", text: told(ctx, "squeak", "…the floor just said ‘eek’.") }); return; }
    if (s.at > s.saved + 5) s.saved = s.at;
    // Half way, it always wakes properly, and only your partner can settle it.
    if (!s.deep && s.at >= Math.floor(s.of / 2) && s.at - (a.type === "hop" ? 2 : 1) < Math.floor(s.of / 2)) { s.mood = "awake"; s.deep = true; s.until = ctx.gt + 9e8; ctx.fx({ t: "bubble", who: ctx.cfg.watcher ?? "cat", text: told(ctx, "wake", "Mrrrow?") }); }
    if (s.at >= s.of) ctx.fx({ t: "sfx", id: "discover" });
  },
  tick: (s, _dt, ctx) => {
    if (ctx.gt < s.until || s.at >= s.of) return;
    if (s.mood === "calm") { s.mood = "stirring"; s.until = ctx.gt + 2200 * ctx.ease; } else if (s.mood === "stirring") { s.mood = "awake"; s.until = ctx.gt + ctx.int(2500, 4000); } else { s.mood = "calm"; s.until = ctx.gt + ctx.int(4500, 7500) * ctx.ease; }
  },
  view: (s, role, ctx) => (role === "A" ? { mood: s.mood, left: Math.max(0, Math.min(9000, s.until - ctx.gt)), deep: s.deep, ready: Math.max(0, s.readyAt - ctx.gt), at: s.at, of: s.of } : { at: s.at, of: s.of, squeaks: s.squeaks.filter((q) => q > s.at && q <= s.at + 4), saved: s.saved }),
  solved: (s) => s.at >= s.of,
};
const caught = (s: Sneak, ctx: Ctx, text: string) => { s.at = s.saved; s.caught++; s.mood = "calm"; s.deep = false; s.until = ctx.gt + 5000 * ctx.ease; oops(ctx, text, "yelp", 0.5); };

/* ------------------------------------------------------------------ Singing each other's garden open */
interface Bloom { open: Record<Role, boolean[]>; notes: Record<Role, number[]>; sung: number }
export const PETALS = 6;
/** Your notes open and close flowers that only your partner can see. Theirs do the same to yours. */
export const bloom: Mechanic<Bloom> = {
  kind: "bloom",
  init: (ctx) => {
    const n = by(ctx, 3, 4, 5), make = () => { const masks: number[] = []; while (masks.length < n) { const m = ctx.shuffle([0, 1, 2, 3, 4, 5]).slice(0, ctx.int(2, 3)).reduce((x, i) => x | (1 << i), 0); if (!masks.includes(m)) masks.push(m); } let press = 0; while (!press) press = ctx.int(1, (1 << n) - 1); const shut = masks.reduce((x, m, i) => (press & (1 << i) ? x ^ m : x), 0); return { masks, shut }; };
    let a = make(), b = make(); while (!a.shut) a = make(); while (!b.shut) b = make();
    const field = (shut: number) => Array.from({ length: PETALS }, (_, i) => !(shut & (1 << i)));
    return { open: { A: field(b.shut), B: field(a.shut) }, notes: { A: a.masks, B: b.masks }, sung: 0 };
  },
  act: (s, role, a, ctx) => {
    if (a.type !== "sing") unknown(a); const i = int(a, "note", 0, s.notes[role].length - 1), them = other(role); need(!s.open[them].every(Boolean), "ALREADY_DONE", "Your partner's side is already wide awake.");
    s.open[them] = s.open[them].map((v, k) => (s.notes[role][i] & (1 << k) ? !v : v)); s.sung++; ctx.contribute(role, "sing"); ctx.fx({ t: "sfx", id: i % 2 ? "pot-hi" : "pot-lo" });
    if (s.open[them].every(Boolean)) { ctx.fx({ t: "burst", kind: "petals", to: them }); good(ctx, told(ctx, "open", "One whole side is awake and shining."), "unlock"); }
  },
  view: (s, role) => ({ open: s.open[role], notes: s.notes[role].length, mine: s.open[role].every(Boolean), theirs: s.open[other(role)].every(Boolean) }),
  solved: (s) => s.open.A.every(Boolean) && s.open.B.every(Boolean),
};

/* ------------------------------------------------------------------ Parts and plans */
/** Eight crooked shapes, in four mirrored pairs. "An L" is not a good enough description. */
export const PARTS: readonly (readonly [number, number][])[] = [
  [[0, 0], [0, 1], [0, 2], [1, 2]], [[1, 0], [1, 1], [1, 2], [0, 2]], [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]], [[0, 0], [1, 0], [0, 1], [1, 1], [1, 2]],
  [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]], [[1, 0], [0, 0], [2, 1], [1, 1], [1, 2]], [[1, 0], [1, 1], [0, 2], [1, 2], [0, 3]], [[0, 0], [0, 1], [1, 2], [0, 2], [1, 3]],
];
interface Blueprint { goal: { part: number; rot: number }[]; set: ({ part: number; rot: number } | null)[]; tries: number; right: number | null; done: boolean }
/** A has the plan. B has the parts, and has never seen the plan. */
export const blueprint: Mechanic<Blueprint> = {
  kind: "blueprint",
  init: (ctx) => { const n = by(ctx, 3, 4, 5); return { goal: ctx.shuffle([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, n).map((part) => ({ part, rot: ctx.int(0, 3) })), set: Array(n).fill(null), tries: 0, right: null, done: false }; },
  act: (s, role, a, ctx) => {
    if (a.type === "fit") { need(role === "B", "NOT_YOURS"); s.set[int(a, "slot", 0, s.goal.length - 1)] = { part: int(a, "part", 0, 7), rot: int(a, "rot", 0, 3) }; ctx.contribute("B", "fit"); ctx.fx({ t: "sfx", id: "build" }); }
    else if (a.type === "test") {
      need(role === "A", "NOT_YOURS"); need(s.set.every(Boolean), "INCOMPLETE"); s.tries++; ctx.contribute("A", "test"); s.right = s.goal.filter((g, i) => g.part === s.set[i]!.part && g.rot === s.set[i]!.rot).length;
      if (s.right === s.goal.length) { s.done = true; ctx.fx({ t: "sfx", id: "beacon" }); return; }
      s.set = s.set.map((x, i) => (x!.part === s.goal[i].part && x!.rot === s.goal[i].rot ? x : null)); oops(ctx, told(ctx, "bad", "It shudders, coughs, and spits out whatever did not belong."), "clatter", 0.4);
    } else unknown(a);
  },
  view: (s, role) => (role === "A" ? { goal: s.goal, full: s.set.every(Boolean), filled: s.set.filter(Boolean).length, right: s.right, tries: s.tries } : { slots: s.set, right: s.right }),
  solved: (s) => s.done,
};

/* ------------------------------------------------------------------ Its own language */
interface Echo { round: number; seq: number[]; heard: boolean; at: number; word: number[]; key: number[]; slips: number }
/** A hears it speak, in colours, and can put a word to each. B has the keys, and knows which word each of them means. */
export const echo: Mechanic<Echo> = {
  kind: "echo",
  init: (ctx) => ({ round: 0, slips: 0, ...phrase(ctx, 0) }),
  act: (s, role, a, ctx) => {
    if (a.type === "listen") { need(role === "A", "NOT_YOURS"); s.heard = true; ctx.contribute("A", `listen-${s.round}`); ctx.fx({ t: "sfx", id: ctx.cfg.sound ?? "echo" }); }
    else if (a.type === "key") {
      need(role === "B", "NOT_YOURS"); need(s.heard, "NOT_NOW", "Your partner has to listen to it first."); const k = int(a, "key", 0, 4); ctx.fx({ t: "sfx", id: k % 2 ? "chirp-hi" : "chirp-lo" });
      if (s.key[k] !== s.word[s.seq[s.at]]) { s.at = 0; s.slips++; return oops(ctx, told(ctx, "rude", "Whatever you just said, it was rude. Start that sentence again."), "splash"); }
      if (++s.at < s.seq.length) return; s.round++; ctx.contribute("B", `answer-${s.round}`); const lines = (ctx.cfg.replies ?? []) as string[]; good(ctx, lines[s.round - 1] ?? told(ctx, "yes", "It understood you. It sounds pleased."), "unlock"); if (s.round < 3) Object.assign(s, phrase(ctx, s.round));
    } else unknown(a);
  },
  view: (s, role, ctx) => { const words = ctx.cfg.words as string[]; return role === "A" ? { round: Math.min(2, s.round), rounds: 3, heard: s.heard, seq: s.heard ? s.seq : null, chart: s.word.map((w) => words[w]) } : { round: Math.min(2, s.round), rounds: 3, heard: s.heard, at: s.at, len: s.seq.length, chart: s.key.map((w) => words[w]) }; },
  solved: (s) => s.round >= 3,
};
const phrase = (ctx: Ctx, round: number) => ({ seq: Array.from({ length: by(ctx, 3, 4, 5) + round }, () => ctx.int(0, 4)), heard: false, at: 0, word: ctx.shuffle([0, 1, 2, 3, 4]), key: ctx.shuffle([0, 1, 2, 3, 4]) });
