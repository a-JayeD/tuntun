import { other, type Ctx, type Mechanic, type Role } from "../types";
import { clamp, int, mod, need, str, unknown } from "../util";
import { told } from "./story1";

const by = <T>(ctx: Ctx, casual: T, adventure: T, challenge: T): T => ({ casual, adventure, challenge })[ctx.difficulty];
const oops = (ctx: Ctx, text: string, sfx = "thud", shake = 0) => { ctx.mistake(); ctx.fx({ t: "sfx", id: sfx }); if (shake) ctx.fx({ t: "shake", power: shake }); ctx.fx({ t: "toast", text, tone: "bad" }); };
const good = (ctx: Ctx, text: string, sfx = "discover") => { ctx.fx({ t: "sfx", id: sfx }); ctx.fx({ t: "toast", text, tone: "good" }); };

/* ------------------------------------------------------------------ Points and parcels */
interface Rails { points: number[]; signs: number[]; rusty: number[]; parcels: number[]; at: number; wrong: number; ran: number | null }
/** Where a wagon ends up: seven sets of points in three rows, eight stations. A rusty one goes the other way. */
export function runs(points: number[], rusty: number[]) { let n = 0; for (let d = 0; d < 3; d++) n = n * 2 + 1 + (points[n] ^ (rusty.includes(n) ? 1 : 0)); return n - 7; }
/** A throws the points and sees where the lines lead. B knows where the parcel is going, and which points are lying. */
export const rails: Mechanic<Rails> = {
  kind: "rails",
  init: (ctx) => ({ points: Array.from({ length: 7 }, () => ctx.int(0, 1)), signs: ctx.shuffle([0, 1, 2, 3, 4, 5, 6, 7]), rusty: rust(ctx), parcels: ctx.shuffle([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, by(ctx, 3, 4, 5)), at: 0, wrong: 0, ran: null }),
  act: (s, role, a, ctx) => {
    if (a.type === "throw") { need(role === "A", "NOT_YOURS"); const i = int(a, "point", 0, 6); s.points[i] = 1 - s.points[i]; ctx.contribute("A", "points"); ctx.fx({ t: "sfx", id: "clunk" }); }
    else if (a.type === "send") {
      need(role === "B", "NOT_YOURS"); const end = runs(s.points, s.rusty); s.ran = end; ctx.fx({ t: "sfx", id: "cart" });
      if (s.signs[end] !== s.parcels[s.at]) { s.wrong++; return oops(ctx, told(ctx, "astray", "It arrives, with great confidence, at entirely the wrong place, and rolls back.")); }
      s.at++; ctx.contribute("B", `sent-${s.at}`); ctx.contribute("A", "line"); good(ctx, told(ctx, "home", "Delivered. Somebody at the far end rings a small bell."), "bell"); if (s.at < s.parcels.length) s.rusty = rust(ctx);
    } else unknown(a);
  },
  view: (s, role) => (role === "A" ? { points: s.points, signs: s.signs, at: s.at, of: s.parcels.length, ran: s.ran } : { parcel: s.parcels[Math.min(s.at, s.parcels.length - 1)], rusty: s.rusty, at: s.at, of: s.parcels.length }),
  solved: (s) => s.at >= s.parcels.length,
};
const rust = (ctx: Ctx) => ctx.shuffle([0, 1, 2, 3, 4, 5, 6]).slice(0, by(ctx, 1, 2, 3)).sort((a, b) => a - b);

/* ------------------------------------------------------------------ What belongs with what */
export interface Thing { id: string; title: string; text: string }
interface Match { left: string[]; right: string[]; done: string[]; offer: { A: string | null; B: string | null }; wrong: number }
/** A has things. B has the places, people or answers they belong to. Neither can see the other's side. */
export const match: Mechanic<Match> = {
  kind: "match",
  init: (ctx) => ({ left: ctx.shuffle((ctx.cfg.things as Thing[]).map((x) => x.id)), right: ctx.shuffle((ctx.cfg.homes as Thing[]).map((x) => x.id)), done: [], offer: { A: null, B: null }, wrong: 0 }),
  act: (s, role, a, ctx) => {
    if (a.type !== "offer") unknown(a); const pairs = ctx.cfg.pairs as Record<string, string>;
    const id = str(a, "id", role === "A" ? s.left.filter((x) => !s.done.includes(x)) : s.right.filter((x) => !s.done.some((d) => pairs[d] === x))); s.offer[role] = s.offer[role] === id ? null : id; ctx.fx({ t: "sfx", id: "paper" });
    const { A, B } = s.offer; if (!A || !B) return; s.offer = { A: null, B: null };
    if (pairs[A] === B) { s.done.push(A); ctx.contribute("A", `match-${A}`); ctx.contribute("B", `match-${A}`); good(ctx, (ctx.cfg.reveals as Record<string, string>)[A], "unlock"); }
    else { s.wrong++; oops(ctx, told(ctx, "wrong", "Those two look at each other politely. They have never met.")); }
  },
  view: (s, role, ctx) => { const all = ctx.cfg[role === "A" ? "things" : "homes"] as Thing[], pairs = ctx.cfg.pairs as Record<string, string>, gone = role === "A" ? s.done : s.done.map((d) => pairs[d]); return { cards: (role === "A" ? s.left : s.right).map((id) => ({ ...all.find((x) => x.id === id)!, done: gone.includes(id) })), mine: s.offer[role], theirs: s.offer[other(role)] !== null, at: s.done.length, of: (ctx.cfg.things as Thing[]).length, told: s.done.map((d) => (ctx.cfg.reveals as Record<string, string>)[d]) }; },
  solved: (s) => s.done.length >= s.left.length,
};

/* ------------------------------------------------------------------ A picture in pieces */
interface Mosaic { tiles: { piece: number; rot: number }[]; tries: number; done: boolean }
/** A remembers the whole picture. B has the pieces, some of them upside down. */
export const mosaic: Mechanic<Mosaic> = {
  kind: "mosaic",
  init: (ctx) => { let tiles: Mosaic["tiles"]; const keep = by(ctx, 5, 3, 1); do { const fixed = ctx.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, keep), loose = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((i) => !fixed.includes(i)), mixed = ctx.shuffle(loose); tiles = Array.from({ length: 9 }, (_, i) => (fixed.includes(i) ? { piece: i, rot: ctx.rand() < 0.4 ? ctx.int(1, 3) : 0 } : { piece: mixed[loose.indexOf(i)], rot: ctx.int(0, 3) })); } while (tiles.every((t, i) => t.piece === i && !t.rot)); return { tiles, tries: 0, done: false }; },
  act: (s, role, a, ctx) => {
    if (a.type === "trade") { need(role === "B", "NOT_YOURS"); const i = int(a, "from", 0, 8), j = int(a, "to", 0, 8); [s.tiles[i], s.tiles[j]] = [s.tiles[j], s.tiles[i]]; ctx.contribute("B", "piece"); ctx.fx({ t: "sfx", id: "stone" }); }
    else if (a.type === "spin") { need(role === "B", "NOT_YOURS"); const t = s.tiles[int(a, "tile", 0, 8)]; t.rot = mod(t.rot + 1, 4); ctx.contribute("B", "piece"); ctx.fx({ t: "sfx", id: "gear" }); }
    else if (a.type === "agree") { need(role === "A", "NOT_YOURS"); s.tries++; ctx.contribute("A", "agree"); const right = s.tiles.filter((t, i) => t.piece === i && !t.rot).length; if (right === 9) { s.done = true; ctx.fx({ t: "sfx", id: "echo" }); return; } oops(ctx, right > 6 ? told(ctx, "near", "So close. Only a few pieces are still out of place.") : told(ctx, "blur", "The picture flickers. Several pieces are not where you remember them.")); }
    else unknown(a);
  },
  view: (s, role, ctx) => (role === "A" ? { picture: ctx.cfg.picture, tries: s.tries } : { picture: ctx.cfg.picture, tiles: s.tiles }),
  solved: (s) => s.done,
};

/* ------------------------------------------------------------------ Setting something free */
interface Untangle { tags: number[]; over: [number, number][]; cut: boolean[]; calm: number; restAt: number }
/** A can see which rope lies over which. B has the knife, and can feel the animal's heart. */
export const untangle: Mechanic<Untangle> = {
  kind: "untangle", tickMs: 500,
  init: (ctx) => { const n = by(ctx, 5, 6, 7), order = ctx.shuffle(Array.from({ length: n }, (_, i) => i)), over: [number, number][] = []; for (let i = 1; i < n; i++) { over.push([order[ctx.int(0, i - 1)], order[i]]); if (i > 2 && ctx.rand() < 0.55) { const j = order[ctx.int(0, i - 1)]; if (!over.some(([a, b]) => a === j && b === order[i])) over.push([j, order[i]]); } } return { tags: ctx.shuffle([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, n), over: ctx.shuffle(over), cut: Array(n).fill(false), calm: 60, restAt: 0 }; },
  act: (s, role, a, ctx) => {
    if (a.type === "hum") { need(role === "A", "NOT_YOURS"); need(ctx.gt >= s.restAt, "TIRED"); s.restAt = ctx.gt + 700; s.calm = clamp(s.calm + 13, 0, 100); ctx.contribute("A", "hum"); ctx.fx({ t: "sfx", id: "echo" }); return; }
    if (a.type !== "cut") unknown(a); need(role === "B", "NOT_YOURS"); const i = s.tags.indexOf(int(a, "tag", 0, 7)); need(i >= 0 && !s.cut[i], "ALREADY_DONE"); need(s.calm >= 40, "SCARED", told(ctx, "scared", "It is far too frightened. If you cut now it will thrash. Ask your partner to calm it."));
    if (s.over.some(([x, y]) => y === i && !s.cut[x])) { s.calm = 15; return oops(ctx, told(ctx, "snag", "That one was pinned under another. It pulls tight, and the poor thing panics."), "creak", 0.8); }
    s.cut[i] = true; s.calm = clamp(s.calm - 24, 0, 100); ctx.contribute("B", "cut"); ctx.fx({ t: "sfx", id: "spring" }); if (s.cut.every(Boolean)) ctx.fx({ t: "burst", kind: "splash" });
  },
  tick: (s, _dt, _ctx) => { s.calm = clamp(s.calm - 0.6, 0, 100); },
  view: (s, role) => (role === "A" ? { ropes: s.tags.map((tag, i) => ({ tint: i, tag, cut: s.cut[i] })), over: s.over.filter(([x, y]) => !s.cut[x] && !s.cut[y]), left: s.cut.filter((c) => !c).length } : { ends: [...s.tags].sort((a, b) => a - b).map((tag) => ({ tag, cut: s.cut[s.tags.indexOf(tag)] })), calm: Math.round(s.calm), left: s.cut.filter((c) => !c).length }),
  solved: (s) => s.cut.every(Boolean),
};

/* ------------------------------------------------------------------ Follow the recipe */
export interface Bottle { tint: number; shape: number; does: number }
interface Brew { names: number[]; bottles: Bottle[]; steps: { ing: number; heat: number; stirs: number; way: number }[]; at: number; heat: number; put: boolean; stirred: [number, number]; odd: { id: string; until: number } | null; spills: number }
/** A has the recipe and the fire. B has a shelf without labels, a spoon, and the only thermometer. */
export const brew: Mechanic<Brew> = {
  kind: "brew", tickMs: 1000,
  init: (ctx) => {
    const n = by(ctx, 3, 4, 5), bottles: Bottle[] = []; const base: Bottle = { tint: ctx.int(0, 5), shape: ctx.int(0, 2), does: ctx.int(0, 3) };
    // Look-alikes on purpose: every bottle shares something with another.
    while (bottles.length < 7) { const from = bottles.length ? ctx.pick(bottles) : base, b = { ...from }; const k = ctx.int(0, 2); if (k === 0) b.tint = ctx.int(0, 5); else if (k === 1) b.shape = ctx.int(0, 2); else b.does = ctx.int(0, 3); if (!bottles.some((x) => x.tint === b.tint && x.shape === b.shape && x.does === b.does)) bottles.push(b); else if (ctx.rand() < 0.2) bottles.push({ tint: (b.tint + 1) % 6, shape: (b.shape + 1) % 3, does: (b.does + 1) % 4 }); }
    const uniq = bottles.filter((b, i) => bottles.findIndex((x) => x.tint === b.tint && x.shape === b.shape && x.does === b.does) === i), order = ctx.shuffle(uniq.map((_, i) => i)); let heat = 2;
    return { names: ctx.shuffle(Array.from({ length: (ctx.cfg.names as string[]).length }, (_, i) => i)).slice(0, uniq.length), bottles: uniq, steps: order.slice(0, Math.min(n, uniq.length)).map((ing) => { let h = ctx.int(1, 5); if (h === heat) h = (h % 5) + 1; heat = h; return { ing, heat: h, stirs: ctx.int(1, 4), way: ctx.int(0, 1) }; }), at: 0, heat: 2, put: false, stirred: [0, 0], odd: null, spills: 0 };
  },
  act: (s, role, a, ctx) => {
    const st = s.steps[s.at], mishap = (text: string) => { const all = (ctx.cfg.mishaps ?? []) as { id: string; text: string }[], m = all[s.spills % Math.max(1, all.length)]; s.spills++; if (m) { s.odd = { id: m.id, until: ctx.gt + 25_000 }; ctx.fx({ t: "bubble", who: "tuntun", text: "TUN?!" }); } s.put = false; s.stirred = [0, 0]; ctx.fx({ t: "burst", kind: "steam" }); oops(ctx, m?.text ?? text, "splash", 0.4); };
    if (a.type === "fire") { need(role === "A", "NOT_YOURS"); s.heat = clamp(s.heat + (int(a, "dir", -1, 1) || 1), 0, 6); ctx.contribute("A", "fire"); ctx.fx({ t: "sfx", id: "fire" }); }
    else if (a.type === "add") { need(role === "B" && !s.put, "NOT_NOW"); const i = int(a, "bottle", 0, s.bottles.length - 1); ctx.fx({ t: "sfx", id: "drip" }); if (i !== st.ing) return mishap(told(ctx, "wrong", "That was not it. That was very much not it.")); if (s.heat !== st.heat) return mishap(told(ctx, "heat", s.heat > st.heat ? "Far too hot. It leaps out of the pot and runs." : "Not hot enough. It sits at the bottom and sulks.")); s.put = true; ctx.contribute("B", "add"); }
    else if (a.type === "stir") { need(role === "B" && s.put, "NOT_NOW", "Something has to go in first."); s.stirred[int(a, "way", 0, 1)]++; ctx.fx({ t: "sfx", id: "steam" }); }
    else if (a.type === "taste") {
      need(role === "A" && s.put, "NOT_NOW", "There is nothing new in it to taste."); const want: [number, number] = st.way ? [0, st.stirs] : [st.stirs, 0]; ctx.contribute("A", "taste"); ctx.fx({ t: "sfx", id: "munch" });
      if (s.stirred[0] !== want[0] || s.stirred[1] !== want[1]) return mishap(told(ctx, "stir", "Stirred wrong. It has opinions about that, and they are loud."));
      s.at++; s.put = false; s.stirred = [0, 0]; const lines = (ctx.cfg.steps ?? []) as string[]; good(ctx, lines[s.at - 1] ?? told(ctx, "yes", "It hums, and changes colour. That is exactly right."), "unlock");
    } else unknown(a);
  },
  tick: (s, _dt, ctx) => { if (s.odd && ctx.gt > s.odd.until) s.odd = null; },
  view: (s, role, ctx) => { const st = s.steps[Math.min(s.at, s.steps.length - 1)], names = ctx.cfg.names as string[], common = { at: s.at, of: s.steps.length, odd: s.odd?.id ?? null, put: s.put }; return role === "A" ? { ...common, name: names[s.names[st.ing]], look: s.bottles[st.ing], heat: st.heat, stirs: st.stirs, way: st.way } : { ...common, bottles: s.bottles, heat: s.heat, stirred: s.stirred }; },
  solved: (s) => s.at >= s.steps.length,
};

/* ------------------------------------------------------------------ Holding a house up */
interface Level { h: number[]; want: number; moves: number }
/** Four jacks, two each. One of you sees it lean, the other sees it tip; one hears it twist, the other knows how high. */
export const level: Mechanic<Level> = {
  kind: "level",
  init: (ctx) => { const want = ctx.int(4, 6), n = by(ctx, 1, 2, 3); let h: number[]; do h = [0, 0, 0, 0].map(() => clamp(want + ctx.int(-n - 1, n + 1), 0, 9)); while (h.every((v) => v === want) || h[0] === want && h[3] === want || h[1] === want && h[2] === want); return { h, want, moves: 0 }; },
  act: (s, role, a, ctx) => {
    if (a.type !== "jack") unknown(a); const i = int(a, "corner", 0, 3); need([0, 3].includes(i) === (role === "A"), "NOT_YOURS"); const d = int(a, "dir", -1, 1) || 1; need(s.h[i] + d >= 0 && s.h[i] + d <= 9, "WALL", "It will not go any further.");
    s.h[i] += d; s.moves++; ctx.contribute(role, `jack-${i}`); ctx.fx({ t: "sfx", id: "ratchet" }); if (Math.max(...s.h) - Math.min(...s.h) > 6) { ctx.fx({ t: "sfx", id: "creak" }); ctx.fx({ t: "shake", power: 0.4 }); }
    if (s.h.every((v) => v === s.want)) ctx.fx({ t: "sfx", id: "stone-door" });
  },
  view: (s, role) => { const [a, b, c, d] = s.h; return role === "A" ? { mine: [0, 3], lean: a - b + c - d, twist: a - b - c + d } : { mine: [1, 2], tip: a + b - c - d, lift: a + b + c + d - 4 * s.want }; },
  solved: (s) => s.h.every((v) => v === s.want),
};

/* ------------------------------------------------------------------ The road that is only sometimes there */
interface Forks { stops: { roads: number[]; right: number; sun: number; shows: number[] }[]; at: number; tilt: number; wrong: number }
/** A sees the roads and the light. B has a map that tells the truth from one direction only. */
export const forks: Mechanic<Forks> = {
  kind: "forks",
  init: (ctx) => { const n = ((ctx.cfg.marks ?? []) as string[]).length; return { at: 0, tilt: 0, wrong: 0, stops: Array.from({ length: by(ctx, 4, 6, 8) }, () => { const roads = ctx.shuffle(Array.from({ length: n }, (_, i) => i)).slice(0, 3), right = ctx.int(0, 2), sun = ctx.int(1, 7); return { roads, right, sun, shows: Array.from({ length: 8 }, (_, a) => (a === sun ? roads[right] : ctx.rand() < 0.3 ? -1 : roads[ctx.int(0, 2)])) }; }) }; },
  act: (s, role, a, ctx) => {
    if (a.type === "tilt") { need(role === "B", "NOT_YOURS"); s.tilt = mod(s.tilt + (int(a, "dir", -1, 1) || 1), 8); ctx.contribute("B", "map"); ctx.fx({ t: "sfx", id: "paper", to: "B" }); }
    else if (a.type === "take") {
      need(role === "A", "NOT_YOURS"); const r = int(a, "road", 0, 2), st = s.stops[s.at]; ctx.contribute("A", "road");
      if (r !== st.right) { s.wrong++; return oops(ctx, told(ctx, "lost", "The road goes round a corner, thinks better of it, and brings you back."), "clatter", 0.4); }
      s.at++; const lines = (ctx.cfg.passed ?? []) as string[]; good(ctx, lines[(s.at - 1) % Math.max(1, lines.length)] ?? told(ctx, "yes", "The road holds. On you go."), "map");
    } else unknown(a);
  },
  view: (s, role, ctx) => { const st = s.stops[Math.min(s.at, s.stops.length - 1)], marks = ctx.cfg.marks as string[]; return role === "A" ? { roads: st.roads.map((i) => ({ id: i, name: marks[i] })), sun: st.sun, at: s.at, of: s.stops.length } : { tilt: s.tilt, shows: st.shows[s.tilt] < 0 ? null : { id: st.shows[s.tilt], name: marks[st.shows[s.tilt]] }, at: s.at, of: s.stops.length }; },
  solved: (s) => s.at >= s.stops.length,
};

/* ------------------------------------------------------------------ A forest that rearranges itself */
interface Labyrinth { cell: number; start: number; goal: number; night: boolean; walls: { right: boolean[]; down: boolean[] }[]; marks: Record<number, number>; puffs: number[]; dizzy: number; moves: number }
export const WOOD = 5;
const STEP: Record<string, number> = { n: -WOOD, s: WOOD, w: -1, e: 1 }, BACK: Record<string, string> = { n: "s", s: "n", w: "e", e: "w" };
export function passage(w: { right: boolean[]; down: boolean[] }, cell: number, dir: string): number { const t = cell + STEP[dir]; if (t < 0 || t >= WOOD * WOOD || ((dir === "e" || dir === "w") && Math.floor(t / WOOD) !== Math.floor(cell / WOOD))) return -1; const lo = Math.min(cell, t); return (dir === "e" || dir === "w" ? w.right[lo] : w.down[lo]) ? t : -1; }
/** A is inside, and sees one clearing at a time. B sits above with a map, and can turn day into night and back. */
export const labyrinth: Mechanic<Labyrinth> = {
  kind: "labyrinth",
  init: (ctx) => {
    const n = WOOD * WOOD, start = n - 3, goal = 2, open = by(ctx, 0.62, 0.52, 0.45);
    for (let tries = 0; ; tries++) {
      const make = () => ({ right: Array.from({ length: n }, () => ctx.rand() < open), down: Array.from({ length: n }, () => ctx.rand() < open) }), walls = [make(), make()];
      const far = (both: boolean) => { const seen = new Set([`${start}0`]), q: [number, number, number][] = [[start, 0, 0]]; while (q.length) { const [c, l, d] = q.shift()!; if (c === goal) return d; for (const k of both ? [l, 1 - l] : [l]) for (const dir of Object.keys(STEP)) { const t = passage(walls[k], c, dir); if (t >= 0 && !seen.has(`${t}${k}`)) { seen.add(`${t}${k}`); q.push([t, k, d + 1]); } } } return -1; };
      if (tries < 400 && (far(true) < 5 || far(false) >= 0)) continue;
      if (far(true) < 0) continue;
      const cells = ctx.shuffle(Array.from({ length: n }, (_, i) => i).filter((i) => i !== start && i !== goal));
      return { cell: start, start, goal, night: false, walls, marks: Object.fromEntries(cells.slice(0, 9).map((c, i) => [c, i])), puffs: cells.slice(9, 9 + by(ctx, 2, 4, 6)), dizzy: 0, moves: 0 };
    }
  },
  act: (s, role, a, ctx) => {
    if (a.type === "light") { need(role === "B", "NOT_YOURS"); s.night = !s.night; ctx.contribute("B", "light"); ctx.fx({ t: "sfx", id: s.night ? "night" : "rustle" }); return; }
    if (a.type !== "walk") unknown(a); need(role === "A", "NOT_YOURS"); let dir = str(a, "dir", ["n", "s", "e", "w"]); if (s.dizzy) dir = BACK[dir];
    const to = passage(s.walls[+s.night], s.cell, dir); need(to >= 0, "WALL", told(ctx, "shut", "The branches are knitted shut. Perhaps in a different light."));
    s.cell = to; s.moves++; if (s.dizzy) s.dizzy--; ctx.contribute("A", "walk"); ctx.fx({ t: "sfx", id: "rustle" });
    if (s.puffs.includes(to)) { s.dizzy = 3; ctx.fx({ t: "burst", kind: "steam" }); ctx.fx({ t: "bubble", who: "A", text: told(ctx, "puff", "A mushroom sneezed on me. Why is everything the wrong way round?") }); }
    if (to === s.goal) { ctx.contribute("B", "guide"); ctx.fx({ t: "sfx", id: "stone-door" }); }
  },
  view: (s, role) => (role === "A" ? { ways: ["n", "e", "s", "w"].filter((d) => passage(s.walls[+s.night], s.cell, s.dizzy ? BACK[d] : d) >= 0), mark: s.marks[s.cell] ?? null, home: s.cell === s.start, dizzy: s.dizzy, night: s.night, moves: s.moves } : { size: WOOD, night: s.night, right: s.walls[+s.night].right, down: s.walls[+s.night].down, marks: s.marks, puffs: s.puffs, start: s.start, goal: s.goal }),
  solved: (s) => s.cell === s.goal,
};

/* ------------------------------------------------------------------ What do we mend first? */
interface Defend { parts: number[]; hits: number[][]; wave: number; crews: number; helped: boolean; lost: number; base: number[] }
/** A reads the sky: where the next blow will land, and how hard. B knows what is still standing, and has too few hands. */
export const defend: Mechanic<Defend> = {
  kind: "defend",
  init: (ctx) => {
    const parts = [0, 0, 0, 0, 0].map(() => ctx.int(3, 6) * 10), hits: number[][] = [], now = [...parts], crews = by(ctx, 4, 3, 3);
    for (let w = 0; w < by(ctx, 3, 4, 5); w++) {
      // Work backwards from a plan that would have been enough, so that there always is one.
      const give = [0, 0, 0, 0, 0], struck = ctx.shuffle([0, 1, 2, 3, 4]).slice(0, ctx.int(2, 3)); for (let c = 0; c < crews; c++) give[struck[c % struck.length]] += 20; give[ctx.pick(struck)] += 10;
      const hit = now.map((v, i) => (struck.includes(i) ? Math.max(10, Math.min(90, Math.floor((v + give[i] - ctx.int(5, 14)) / 5) * 5)) : 0)); hits.push(hit); for (let i = 0; i < 5; i++) now[i] = Math.min(100, Math.max(5, now[i] + give[i] - hit[i]) + 10);
    }
    return { parts, hits, wave: 0, crews, helped: false, lost: 0, base: [...parts] };
  },
  act: (s, role, a, ctx) => {
    const crews = by(ctx, 4, 3, 3);
    if (a.type === "mend") { need(role === "B", "NOT_YOURS"); need(s.crews > 0, "EMPTY", "Everybody is already busy."); const i = int(a, "part", 0, 4); s.parts[i] = Math.min(100, s.parts[i] + 20); s.crews--; ctx.contribute("B", `mend-${i}`); ctx.fx({ t: "sfx", id: "build" }); }
    else if (a.type === "call") { need(role === "A" && !s.helped, "ALREADY_DONE"); const i = int(a, "part", 0, 4); s.parts[i] = Math.min(100, s.parts[i] + 10); s.helped = true; ctx.contribute("A", "call"); ctx.fx({ t: "sfx", id: "bell" }); }
    else if (a.type === "brace") {
      need(role === "A", "NOT_YOURS"); const hit = s.hits[s.wave], after = s.parts.map((v, i) => v - hit[i]); ctx.fx({ t: "sfx", id: "thunder" }); ctx.fx({ t: "shake", power: 1 }); s.crews = crews; s.helped = false; ctx.contribute("A", "brace");
      if (after.some((v) => v < 0)) { s.lost++; s.parts = [...s.base]; s.hits[s.wave] = hit.map((v) => Math.max(0, v - 10)); // it comes round again a little weaker, so nobody can be stuck
        return oops(ctx, told(ctx, "broken", "Something gives way. Everyone runs, everyone is fine, and everyone helps put it back. That gust is coming round again."), "clatter"); }
      s.parts = after.map((v) => Math.min(100, Math.max(5, v) + 10)); s.base = [...s.parts]; s.wave++; if (s.wave < s.hits.length) good(ctx, told(ctx, "held", "It held. It creaked, but it held. Quick, before the next one."), "solve"); else ctx.fx({ t: "sfx", id: "discover" });
    } else unknown(a);
  },
  view: (s, role, ctx) => { const names = ctx.cfg.parts as string[], w = Math.min(s.wave, s.hits.length - 1), common = { names, wave: s.wave, of: s.hits.length }; return role === "A" ? { ...common, hits: s.hits[w], helped: s.helped, idle: s.crews } : { ...common, parts: s.parts, crews: s.crews, helped: s.helped }; },
  solved: (s) => s.wave >= s.hits.length,
};

/* ------------------------------------------------------------------ Hold still */
interface Photo { beasts: { id: number; x: number; y: number }[]; marks: { id: number; x: number; y: number }[]; list: number[]; at: number; cam: { x: number; y: number }; still: number; restAt: number; hopAt: number }
export const FRAME = { w: 8, h: 4 };
/** A sees the whole valley and every animal in it. B sees what fits in the camera. */
export const photo: Mechanic<Photo> = {
  kind: "photo", tickMs: 500,
  init: (ctx) => { const cells = ctx.shuffle(Array.from({ length: FRAME.w * FRAME.h }, (_, i) => i)), at = (i: number) => ({ x: cells[i] % FRAME.w, y: Math.floor(cells[i] / FRAME.w) }); return { marks: [0, 1, 2, 3, 4, 5, 6].map((id) => ({ id, ...at(id) })), beasts: [0, 1, 2, 3, 4, 5].map((id) => ({ id, ...at(7 + id) })), list: ctx.shuffle([0, 1, 2, 3, 4, 5]).slice(0, by(ctx, 3, 4, 5)), at: 0, cam: { x: 3, y: 1 }, still: 0, restAt: 0, hopAt: ctx.gt + 9000 }; },
  act: (s, role, a, ctx) => {
    if (a.type === "whistle") { need(role === "A", "NOT_YOURS"); need(ctx.gt >= s.restAt, "TIRED"); s.restAt = ctx.gt + 9000; s.still = ctx.gt + 6500 * ctx.ease; ctx.contribute("A", "whistle"); ctx.fx({ t: "sfx", id: "chirp-hi" }); }
    else if (a.type === "aim") { need(role === "B", "NOT_YOURS"); s.cam.x = clamp(s.cam.x + int(a, "dx", -1, 1), 0, FRAME.w - 1); s.cam.y = clamp(s.cam.y + int(a, "dy", -1, 1), 0, FRAME.h - 1); ctx.fx({ t: "sfx", id: "gear", to: "B" }); }
    else if (a.type === "snap") {
      need(role === "B", "NOT_YOURS"); ctx.fx({ t: "sfx", id: "shutter" }); const b = s.beasts.find((x) => x.x === s.cam.x && x.y === s.cam.y);
      if (!b || b.id !== s.list[s.at]) return oops(ctx, told(ctx, "empty", b ? "A lovely picture of the wrong animal." : "A lovely picture of some grass."));
      if (ctx.gt > s.still) return oops(ctx, told(ctx, "blur", "It moved. You have photographed a smear. Ask your partner to make it look up first."));
      s.at++; ctx.contribute("B", `photo-${s.at}`); ctx.contribute("A", `spot-${s.at}`); const lines = (ctx.cfg.shots ?? []) as string[]; good(ctx, lines[s.at - 1] ?? told(ctx, "yes", "Got it. Sharp, still, and looking right at you."));
    } else unknown(a);
  },
  tick: (s, _dt, ctx) => { if (ctx.gt < s.hopAt || ctx.gt < s.still) return; s.hopAt = ctx.gt + ctx.int(7000, 11_000) * ctx.ease; const b = ctx.pick(s.beasts), free: { x: number; y: number }[] = []; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = b.x + dx, y = b.y + dy; if (x >= 0 && x < FRAME.w && y >= 0 && y < FRAME.h && ![...s.beasts, ...s.marks].some((o) => o.x === x && o.y === y)) free.push({ x, y }); } if (free.length) Object.assign(b, ctx.pick(free)); },
  view: (s, role, ctx) => { const beasts = ctx.cfg.beasts as string[], marks = ctx.cfg.marks as string[], left = Math.max(0, s.still - ctx.gt), common = { at: s.at, of: s.list.length }; return role === "A" ? { ...common, w: FRAME.w, h: FRAME.h, beasts: s.beasts.map((b) => ({ ...b, name: beasts[b.id] })), marks: s.marks.map((m) => ({ ...m, name: marks[m.id] })), want: s.at < s.list.length ? { id: s.list[s.at], name: beasts[s.list[s.at]] } : null, still: left, ready: Math.max(0, s.restAt - ctx.gt) } : { ...common, seen: [...s.beasts.map((b) => ({ kind: "beast", ...b, name: beasts[b.id] })), ...s.marks.map((m) => ({ kind: "mark", ...m, name: marks[m.id] }))].map((o) => ({ ...o, x: o.x - s.cam.x, y: o.y - s.cam.y })).filter((o) => Math.abs(o.x) <= 1 && Math.abs(o.y) <= 1), edge: { l: s.cam.x === 0, r: s.cam.x === FRAME.w - 1, t: s.cam.y === 0, b: s.cam.y === FRAME.h - 1 } }; },
  solved: (s) => s.at >= s.list.length,
};

/* ------------------------------------------------------------------ Everything you have been through */
interface Memory { id: string; clue: string; name: string }
interface Recall { order: number[]; at: number; options: number[]; wrong: number }
/** One of you is reminded of something. The other has to find it, among all the places you have been. Then the other way round. */
export const recall: Mechanic<Recall> = {
  kind: "recall",
  init: (ctx) => { const n = (ctx.cfg.memories as Memory[]).length, order = ctx.shuffle(Array.from({ length: n }, (_, i) => i)).slice(0, by(ctx, 8, 12, n)); return { order, at: 0, options: choices(ctx, order[0], n), wrong: 0 }; },
  act: (s, role, a, ctx) => {
    if (a.type !== "light") unknown(a); const finder: Role = s.at % 2 ? "A" : "B"; need(role === finder, "NOT_YOURS"); const all = ctx.cfg.memories as Memory[], i = all.findIndex((m) => m.id === a.id); need(s.options.includes(i), "BAD_ACTION");
    if (i !== s.order[s.at]) { s.wrong++; return oops(ctx, told(ctx, "wrong", "That light stays dark. It belongs to another day.")); }
    s.at++; ctx.contribute(finder, `light-${s.at}`); ctx.contribute(other(finder), `clue-${s.at}`); ctx.fx({ t: "sfx", id: "beacon" }); ctx.fx({ t: "burst", kind: "stars" }); if (s.at < s.order.length) s.options = choices(ctx, s.order[s.at], all.length); else ctx.fx({ t: "sfx", id: "beacon-full" });
  },
  view: (s, role, ctx) => { const all = ctx.cfg.memories as Memory[], finder: Role = s.at % 2 ? "A" : "B", now = all[s.order[Math.min(s.at, s.order.length - 1)]], common = { at: s.at, of: s.order.length, lit: s.order.slice(0, s.at).map((i) => all[i].id) }; return role === finder ? { ...common, finder: true, options: s.options.map((i) => ({ id: all[i].id, name: all[i].name })) } : { ...common, finder: false, clue: now.clue }; },
  solved: (s) => s.at >= s.order.length,
};
const choices = (ctx: Ctx, right: number, n: number) => ctx.shuffle([right, ...ctx.shuffle(Array.from({ length: n }, (_, i) => i).filter((i) => i !== right)).slice(0, 5)]);
