import { other, type Ctx, type Mechanic, type Prop, type Role } from "../types";
import { angleDiff, clamp, int, mod, need, str, unknown } from "../util";
import { told } from "./story1";
import { near, type Spot } from "./ch1";

/* ------------------------------------------------------------------ 1. Washed Ashore (gather, craft, survive) */
export type Look = { colour: string; leaf: string; mark: string };
interface Node { id: string; item: string; scene: string; at: Spot; left: number; look?: Look; safe: boolean }
interface Camp {
  nodes: Node[]; carry: string[]; stamina: number; day: number; nights: number; wind: number; guide: { kind: string; look: Look; safe: boolean; note: string }[];
  fire: boolean; still: boolean; shelter: boolean; collapses: number; ate: Record<Role, boolean>; crab: { stage: "idle" | "stolen" | "back"; burrow: number }; hum: number; fishTries: number;
}
export const LANDMARKS = ["the wreck", "the tall palm", "the cave", "the stream", "the cliff", "the round rock"];
const LOOKS: Record<string, { colour: string[]; leaf: string[]; mark: string[] }> = {
  berry: { colour: ["red", "blue", "gold"], leaf: ["round leaves", "spiky leaves"], mark: ["plain", "dotted"] },
  mushroom: { colour: ["brown", "white", "violet"], leaf: ["flat cap", "pointed cap"], mark: ["smooth stalk", "ringed stalk"] },
  spring: { colour: ["clear", "greenish", "milky"], leaf: ["dragonflies above", "nothing living near"], mark: ["no smell", "smells of eggs"] },
};
const GOOD = ["Sweet. Slightly smug aftertaste.", "Harmless, filling, boring.", "The gulls eat these and the gulls are fine."];
const BAD = ["Do not. The author did.", "Causes humming.", "Tastes of regret, then of nothing for two days."];
export const RECIPES: Record<string, Record<string, number>> = { fire: { wood: 3, flint: 1 }, still: { coconut: 1, leaf: 2 }, shelter: { wood: 3, vine: 2, leaf: 2 } };
const CARRY = 4;

export const camp: Mechanic<Camp> = {
  kind: "camp",
  tickMs: 1000,
  init: (ctx) => {
    const guide: Camp["guide"] = [];
    const nodes: Node[] = [];
    for (const kind of ["berry", "mushroom", "spring"]) {
      const L = LOOKS[kind];
      const all = ctx.shuffle(L.colour.flatMap((colour) => L.leaf.flatMap((leaf) => L.mark.map((mark) => ({ colour, leaf, mark }))))).slice(0, ctx.difficulty === "casual" ? 4 : 6);
      const safeIdx = 0;
      const spots = (ctx.cfg.wild as { kind: string; scene: string; at: Spot }[]).filter((w) => w.kind === kind);
      all.forEach((look, i) => guide.push({ kind, look, safe: i === safeIdx || i > 3, note: i === safeIdx || i > 3 ? ctx.pick(GOOD) : ctx.pick(BAD) }));
      ctx.shuffle([0, 1, 2]).forEach((g, i) => spots[i] && nodes.push({ id: `${kind}${i}`, item: kind, scene: spots[i].scene, at: spots[i].at, left: 2, look: all[g], safe: g === safeIdx }));
    }
    for (const [i, n] of (ctx.cfg.plain as { item: string; scene: string; at: Spot; left: number }[]).entries()) nodes.push({ id: `${n.item}${i}`, item: n.item, scene: n.scene, at: n.at, left: n.left, safe: true });
    for (const k of Object.keys(ctx.inv)) delete ctx.inv[k];
    return { nodes, guide: ctx.shuffle(guide), carry: [], stamina: 100, day: 0, nights: 0, wind: ctx.int(0, 5), fire: false, still: false, shelter: false, collapses: 0, ate: { A: false, B: false }, crab: { stage: "idle", burrow: ctx.int(0, 2) }, hum: 0, fishTries: 0 };
  },
  act: (s, role, a, ctx) => {
    const pay = (r: Record<string, number>) => {
      for (const [k, n] of Object.entries(r)) need((ctx.inv[k] ?? 0) >= n, "NOT_ENOUGH", `Not enough ${k} in the stash.`);
      for (const [k, n] of Object.entries(r)) ctx.inv[k] -= n;
    };
    const inCamp = () => need(ctx.pos[role].scene === ctx.cfg.camp, "TOO_FAR", "You need to be at the camp for that.");
    switch (a.type) {
      case "gather": {
        need(role === "A", "NOT_YOURS");
        const n = s.nodes.find((x) => x.id === a.node);
        need(n && n.left > 0, "GONE");
        need(ctx.pos.A.scene === n.scene && near(ctx, "A", n.at), "TOO_FAR");
        need(s.carry.length < CARRY, "HANDS_FULL", "Your arms are full. Take it back to camp.");
        need(s.stamina >= 8, "TIRED", "You need a breather. Standing still helps; so does the campfire.");
        need(!(n.item === "wood" && s.crab.stage === "stolen"), "NO_HATCHET", "The hatchet is gone. The crab has it.");
        s.stamina -= 8;
        if (!n.safe) {
          n.left = 0;
          s.stamina = 0;
          s.hum = ctx.gt + 25_000;
          ctx.mistake();
          ctx.fx({ t: "sfx", id: "sproing" });
          ctx.fx({ t: "bubble", who: "A", text: n.item === "spring" ? "That is not water. That is… warm… history." : "Why am I humming? I can't stop hmmMMMmmm—" });
          ctx.tuntun("mischief", "tun-tuuun ♪ (it is harmonising)");
          return;
        }
        n.left--;
        s.carry.push(n.item === "berry" || n.item === "mushroom" ? "food" : n.item === "spring" ? "water" : n.item);
        ctx.fx({ t: "sfx", id: n.item === "wood" ? "chop" : n.item === "spring" ? "splash" : "rustle" });
        break;
      }
      case "fish": {
        need(role === "A" && ctx.pos.A.scene === ctx.cfg.fish.scene && near(ctx, "A", ctx.cfg.fish.at), "TOO_FAR");
        need(s.carry.length < CARRY, "HANDS_FULL");
        need(s.stamina >= 10, "TIRED");
        s.stamina -= 10;
        s.fishTries++;
        ctx.fx({ t: "sfx", id: "splash" });
        if (s.fishTries % 4 === 0) {
          s.carry.push("food");
          ctx.fx({ t: "bubble", who: "A", text: "HA! Got you, you smug little— it's looking at me." });
        } else ctx.fx({ t: "bubble", who: "A", text: ["It went through my hands.", "It went through my LEGS.", "It splashed me. On purpose."][(s.fishTries - 1) % 3] });
        break;
      }
      case "drop": {
        need(role === "A", "NOT_YOURS");
        inCamp();
        need(near(ctx, "A", ctx.cfg.stash, 2.6), "TOO_FAR");
        need(s.carry.length > 0, "EMPTY");
        for (const i of s.carry) ctx.inv[i] = (ctx.inv[i] ?? 0) + 1;
        s.carry = [];
        ctx.contribute("A", "supplies");
        ctx.fx({ t: "sfx", id: "clatter" });
        break;
      }
      case "craft": {
        need(role === "B", "NOT_YOURS");
        inCamp();
        const what = str(a, "what", ["fire", "still"]) as "fire" | "still";
        need(!s[what], "ALREADY_DONE");
        pay(RECIPES[what]);
        s[what] = true;
        ctx.contribute("B", what);
        if (what === "still") ctx.inv.water = (ctx.inv.water ?? 0) + 2;
        ctx.fx({ t: "sfx", id: what === "fire" ? "fire" : "drip" });
        if (what === "fire" && s.crab.stage === "idle") {
          s.crab.stage = "stolen";
          ctx.fx({ t: "sfx", id: "crab" });
          ctx.fx({ t: "toast", text: "A crab strolls into camp, picks up the hatchet, salutes, and leaves.", tone: "bad" });
        }
        break;
      }
      case "burrow": {
        need(role === "A" && s.crab.stage === "stolen", "NOT_NOW");
        const n = int(a, "n", 0, 2);
        need(ctx.pos.A.scene === ctx.cfg.burrows.scene && near(ctx, "A", ctx.cfg.burrows.at[n]), "TOO_FAR");
        if (n === s.crab.burrow) {
          s.crab.stage = "back";
          ctx.fx({ t: "sfx", id: "discover" });
          ctx.fx({ t: "bubble", who: "A", text: "Give. It. BACK. …Thank you. Good crab." });
        } else {
          ctx.mistake();
          ctx.fx({ t: "sfx", id: "crab" });
          ctx.fx({ t: "bubble", who: "A", text: ctx.pick(["Wrong crab! WRONG CRAB!", "This one is just a sock.", "It pinched my pride."]) });
        }
        break;
      }
      case "raise": {
        need(role === "B" && !s.shelter, "NOT_NOW");
        inCamp();
        const holes = a.holes;
        need(Array.isArray(holes) && holes.length === 3 && new Set(holes).size === 3 && holes.every((h) => Number.isInteger(h) && h >= 0 && h < 6), "BAD_ACTION");
        pay(RECIPES.shelter);
        const right = [s.wind, mod(s.wind + 1, 6), mod(s.wind + 3, 6)];
        if (right.every((h) => (holes as number[]).includes(h))) {
          s.shelter = true;
          ctx.contribute("B", "shelter");
          ctx.fx({ t: "sfx", id: "build" });
        } else {
          s.collapses++;
          ctx.mistake();
          ctx.inv.wood = (ctx.inv.wood ?? 0) + 3;
          ctx.inv.leaf = (ctx.inv.leaf ?? 0) + 2;
          ctx.inv.vine = (ctx.inv.vine ?? 0) + (ctx.difficulty === "challenge" ? 1 : 2);
          if (ctx.difficulty === "challenge") s.nodes.find((n) => n.item === "vine")!.left++;
          ctx.fx({ t: "sfx", id: "clatter" });
          ctx.fx({ t: "shake", power: 0.5 });
          ctx.fx({ t: "bubble", who: "B", text: s.collapses === 1 ? "It's standing! It's— it was standing." : "I meant to do that. It's a floor now." });
        }
        break;
      }
      case "eat": {
        inCamp();
        need(!s.ate[role], "ALREADY_DONE");
        need(s.fire, "NO_FIRE", "Raw? No. Fire first.");
        pay({ food: 1, water: 1 });
        s.ate[role] = true;
        if (role === "A") s.stamina = 100;
        ctx.fx({ t: "sfx", id: "munch" });
        ctx.fx({ t: "bubble", who: role, text: ctx.pick(["Smoky. Sandy. Magnificent.", "I have eaten worse. In restaurants."]) });
        break;
      }
      default: unknown(a);
    }
  },
  tick: (s, dt, ctx) => {
    const byFire = s.fire && ctx.pos.A.scene === ctx.cfg.camp;
    s.stamina = Math.min(100, s.stamina + (dt / 1000) * (byFire ? 6 : 1.6) * ctx.ease);
    s.day += dt / (390_000 * ctx.ease);
    if (s.day >= 1) {
      s.day = 0;
      s.nights++;
      s.stamina = 100;
      for (const n of s.nodes) if (n.safe) n.left++;
      ctx.fx({ t: "toast", text: s.shelter ? "Night passes. The roof holds." : "A long, cold, extremely damp night. Tuntun slept inside your hat.", tone: s.shelter ? "good" : "bad" });
      ctx.fx({ t: "sfx", id: "night" });
    }
  },
  view: (s, role, ctx) => {
    const common = { day: s.day, nights: s.nights, fire: s.fire, still: s.still, shelter: s.shelter, ate: s.ate, crab: s.crab.stage, landmarks: LANDMARKS, recipes: RECIPES, inCamp: ctx.pos[role].scene === ctx.cfg.camp };
    return role === "A"
      ? { ...common, carry: s.carry, max: CARRY, stamina: Math.round(s.stamina), humming: s.hum > ctx.gt, lean: s.wind }
      : { ...common, guide: s.guide.map((g) => ({ kind: g.kind, look: g.look, note: g.note })), burrow: s.crab.stage === "stolen" ? s.crab.burrow : null };
  },
  props: (s, role, ctx, base) => {
    if (role === "B") return base;
    const scene = ctx.pos.A.scene;
    const out: Prop[] = base.filter((p) => (p.look?.scene ?? ctx.cfg.camp) === scene);
    for (const n of s.nodes) {
      if (n.scene !== scene) continue;
      const label = n.look ? { berry: "Pick berries", mushroom: "Pick mushrooms", spring: "Fill the flask" }[n.item]! : { wood: "Chop driftwood", vine: "Cut vine", leaf: "Gather broad leaves", coconut: "Take the coconut", flint: "Pry out the flint" }[n.item]!;
      out.push({ id: n.id, kind: `node-${n.item}`, x: n.at[0], z: n.at[1], label, act: { type: "gather", node: n.id }, hold: 700, disabled: n.left <= 0, look: { ...(n.look ?? {}), left: n.left } });
    }
    if (scene === ctx.cfg.fish.scene) out.push({ id: "fish", kind: "tidepool", x: ctx.cfg.fish.at[0], z: ctx.cfg.fish.at[1], label: "Grab the fish", act: { type: "fish" } });
    if (scene === ctx.cfg.burrows.scene && s.crab.stage === "stolen") ctx.cfg.burrows.at.forEach((p: Spot, n: number) => out.push({ id: `burrow${n}`, kind: "burrow", x: p[0], z: p[1], label: ["Burrow by the driftwood", "Burrow under the shell arch", "Burrow with the tiny flag"][n], act: { type: "burrow", n }, look: { n } }));
    return out;
  },
  solved: (s) => s.fire && s.still && s.shelter && s.ate.A && s.ate.B,
};

/* ------------------------------------------------------------------ 2. The Ravine */
interface Gust { at: number; dir: -1 | 1 }
interface Ravine { leg: 0 | 1; step: number; of: number; tension: number; rotten: number[]; boards: number[]; bracing: boolean; gusts: Gust[]; dangling: number; falls: number; done: boolean }
export const RAVINE_STEPS = 12;
const plan = (ctx: Ctx) => {
  const rotten = ctx.shuffle([2, 3, 4, 5, 6, 7, 8, 9, 10]).slice(0, ctx.difficulty === "casual" ? 2 : ctx.difficulty === "challenge" ? 4 : 3).sort((a, b) => a - b);
  return { step: 0, tension: 60, rotten, boards: [] as number[], bracing: false, gusts: [{ at: ctx.gt + 7000 * ctx.ease, dir: (ctx.rand() < 0.5 ? -1 : 1) as -1 | 1 }], dangling: 0 };
};
/** The crosser sees rotten planks but not the wind; the anchor sees gusts coming and minds the rope, but not the planks. Then they trade places. */
export const ravine: Mechanic<Ravine> = {
  kind: "ravine",
  tickMs: 500,
  init: (ctx) => {
    return { leg: 0, of: RAVINE_STEPS, falls: 0, done: false, ...plan(ctx) };
  },
  act: (s, role, a, ctx) => {
    const crosser: Role = s.leg === 0 ? "A" : "B";
    const anchor = other(crosser);
    const slip = (text: string) => {
      s.dangling = 5;
      s.falls++;
      s.bracing = false;
      ctx.mistake();
      ctx.fx({ t: "sfx", id: "yelp" });
      ctx.fx({ t: "shake", power: 0.9 });
      ctx.fx({ t: "bubble", who: crosser, text });
      ctx.tuntun("scared", "TUN! TUN! TUN!");
    };
    if (a.type === "step") {
      need(role === crosser, "NOT_YOURS");
      need(s.dangling === 0, "DANGLING", "You are hanging from a rope. Shout for help.");
      need(!s.bracing, "BRACING", "Let go of the rope first.");
      need(s.tension >= 30, "SLACK", "The rope is too slack to stand on. Ask for tension!");
      need(s.tension <= 90, "TAUT", "The rope is humming like a harp string. Ask for slack!");
      const next = s.step + 1;
      if (s.rotten.includes(next) && !s.boards.includes(next)) return slip(told(ctx, "plank", "The plank just— AAAAAaaa I'm fine. I'm holding on."));
      s.step = next;
      s.tension = clamp(s.tension - 9, 0, 100);
      ctx.fx({ t: "sfx", id: "plank" });
      if (s.step >= s.of) {
        ctx.contribute(crosser, `cross-${s.leg}`);
        ctx.contribute(anchor, `anchor-${s.leg}`);
        ctx.fx({ t: "sfx", id: "discover" });
        if (s.leg === 1) { s.done = true; return; }
        Object.assign(s, plan(ctx), { leg: 1 });
        ctx.fx({ t: "toast", text: told(ctx, "across", "One across! Now trade places: the one who crossed holds the rope."), tone: "good" });
      }
    } else if (a.type === "brace") {
      need(role === crosser && s.dangling === 0, "NOT_NOW");
      s.bracing = a.on === true;
    } else if (a.type === "tension") {
      need(role === anchor, "NOT_YOURS");
      s.tension = clamp(s.tension + (int(a, "dir", -1, 1) || 1) * 8, 0, 100);
      ctx.fx({ t: "sfx", id: "ratchet" });
    } else if (a.type === "board") {
      need(role === anchor, "NOT_YOURS");
      const n = int(a, "plank", 1, RAVINE_STEPS);
      need(!s.boards.includes(n), "ALREADY_DONE");
      const max = s.rotten.length + (ctx.difficulty === "challenge" ? 0 : 1);
      if (s.boards.length >= max) s.boards.shift();
      s.boards.push(n);
      ctx.fx({ t: "sfx", id: "clunk" });
    } else if (a.type === "haul") {
      need(role === anchor && s.dangling > 0, "NOT_NOW");
      s.dangling--;
      ctx.fx({ t: "sfx", id: "creak" });
      if (s.dangling === 0) {
        s.step = Math.max(0, s.step - 1);
        ctx.contribute(anchor, "rescue");
        ctx.fx({ t: "bubble", who: crosser, text: ctx.pick(["I owe you a sandwich.", "I saw my whole life. It was mostly postcards.", "Thank you. My shoe did not make it."]) });
      }
    } else unknown(a);
  },
  tick: (s, _dt, ctx) => {
    const g = s.gusts[0];
    if (!g || ctx.gt < g.at) return;
    s.gusts = [{ at: ctx.gt + ctx.int(7, 12) * 1000 * ctx.ease, dir: ctx.rand() < 0.5 ? -1 : 1 }];
    ctx.fx({ t: "sfx", id: "gust" });
    if (s.step > 0 && s.dangling === 0 && !s.bracing) {
      s.dangling = 4;
      s.falls++;
      ctx.mistake();
      ctx.fx({ t: "shake", power: 0.8 });
      ctx.fx({ t: "bubble", who: s.leg === 0 ? "A" : "B", text: ctx.pick((ctx.cfg.say?.winds ?? ["WIND! Nobody said WIND!", "I am a FLAG! I have become a FLAG!"]) as string[]) });
    } else if (s.step > 0) ctx.fx({ t: "toast", text: "The gust howls past. The rope holds.", tone: "good" });
  },
  view: (s, role, ctx) => {
    const crosser: Role = s.leg === 0 ? "A" : "B";
    const common = { leg: s.leg, step: s.step, of: s.of, dangling: s.dangling, crossing: role === crosser, bracing: s.bracing, lockMove: role === crosser && s.step > 0, boards: s.boards };
    return role === crosser
      ? { ...common, rotten: s.rotten, feel: s.tension < 30 ? "slack" : s.tension > 90 ? "taut" : "firm" }
      : { ...common, tension: Math.round(s.tension), gust: s.gusts[0] && s.gusts[0].at - ctx.gt < 3600 * ctx.ease ? { inMs: Math.max(0, s.gusts[0].at - ctx.gt), dir: s.gusts[0].dir } : null };
  },
  solved: (s) => s.done,
};

/* ------------------------------------------------------------------ 3. The Painted Cave */
export const PAINTINGS = ["fish", "sun", "hand", "spiral", "bird", "boat", "moon", "eye"];
const GATES = ["shell", "wave", "star"] as const;
interface Cave {
  w: number; h: number; right: boolean[]; down: boolean[]; at: number; start: number; paint: Record<number, string>; pits: number[]; smudged: number[];
  parts: { cell: number; name: string; got: boolean }[]; gates: { edge: string; sym: string }[]; openGate: string | null; seen: number[]; dunks: number; moves: number; done: boolean;
}
const edgeKey = (a: number, b: number) => `${Math.min(a, b)}-${Math.max(a, b)}`;
export function caveOpen(s: Pick<Cave, "w" | "right" | "down" | "h">, from: number, to: number): boolean {
  const lo = Math.min(from, to), hi = Math.max(from, to);
  if (hi - lo === 1 && Math.floor(lo / s.w) === Math.floor(hi / s.w)) return s.right[lo];
  if (hi - lo === s.w) return s.down[lo];
  return false;
}
/** A walks in the dark and sees one step around. B has a smudged map with the pits and the gates, but not A. */
export const cave: Mechanic<Cave> = {
  kind: "cave",
  init: (ctx): Cave => {
    const [w, h] = { casual: [6, 5], adventure: [8, 6], challenge: [9, 7] }[ctx.difficulty];
    const n = w * h;
    const right = Array(n).fill(false), down = Array(n).fill(false);
    const start = w * (h - 1);
    // Depth-first maze, so there is exactly one route, then a few extra openings so it never feels like a corridor.
    const seen = new Set([start]);
    const parent: Record<number, number> = {};
    const stack = [start];
    const nbrs = (c: number) => [c % w > 0 ? c - 1 : -1, c % w < w - 1 ? c + 1 : -1, c - w, c + w < n ? c + w : -1].filter((x) => x >= 0);
    const carve = (a: number, b: number) => { const lo = Math.min(a, b); if (Math.abs(a - b) === 1) right[lo] = true; else down[lo] = true; };
    while (stack.length) {
      const c = stack[stack.length - 1];
      const next = ctx.shuffle(nbrs(c).filter((x) => !seen.has(x)));
      if (!next.length) { stack.pop(); continue; }
      seen.add(next[0]); parent[next[0]] = c; carve(c, next[0]); stack.push(next[0]);
    }
    const depth = (c: number) => { let d = 0; for (let x = c; x !== start; x = parent[x]) d++; return d; };
    const leaves = Array.from({ length: n }, (_, i) => i).filter((i) => i !== start && !Object.values(parent).includes(i)).sort((a, b) => depth(b) - depth(a));
    const pathOf = (c: number) => { const p = [c]; while (c !== start) { c = parent[c]; p.push(c); } return p; };
    const partCells = leaves.slice(0, 3);
    while (partCells.length < 3) { const c = ctx.int(1, n - 1); if (c !== start && !partCells.includes(c)) partCells.push(c); }
    const needed = new Set(partCells.flatMap(pathOf));
    const free = ctx.shuffle(Array.from({ length: n }, (_, i) => i).filter((i) => !needed.has(i)));
    const pits = free.slice(0, Math.min(free.length, { casual: 2, adventure: 4, challenge: 7 }[ctx.difficulty]));
    const gates = partCells.map((c, i) => ({ edge: edgeKey(c, parent[c]), sym: GATES[i] as string }));
    const paint: Record<number, string> = {};
    const spots = ctx.shuffle([...needed].filter((c) => c !== start && !partCells.includes(c)));
    ctx.shuffle(PAINTINGS).forEach((p, i) => { if (spots[i] !== undefined) paint[spots[i]] = p; });
    const smudged = ctx.shuffle(Array.from({ length: n }, (_, i) => i).filter((i) => !pits.includes(i) && paint[i] === undefined && !partCells.includes(i))).slice(0, Math.floor(n * { casual: 0.06, adventure: 0.14, challenge: 0.24 }[ctx.difficulty]));
    return { w, h, right, down, at: start, start, paint, pits, smudged, gates, openGate: null, seen: [start], dunks: 0, moves: 0, done: false, parts: partCells.map((cell, i) => ({ cell, name: ["copper coil", "battery", "antenna rod"][i], got: false })) };
  },
  act: (s, role, a, ctx) => {
    if (a.type === "move") {
      need(role === "A", "NOT_YOURS");
      const d = { n: -s.w, s: s.w, w: -1, e: 1 }[str(a, "dir", ["n", "s", "e", "w"])]!;
      const to = s.at + d;
      need(to >= 0 && to < s.w * s.h && caveOpen(s, s.at, to), "WALL", "Cold, wet wall.");
      const gate = s.gates.find((g) => g.edge === edgeKey(s.at, to));
      need(!gate || s.openGate === gate.sym, "GATE", `A stone gate carved with a ${gate?.sym}. It needs opening from outside.`);
      s.moves++;
      if (s.pits.includes(to)) {
        s.dunks++;
        ctx.mistake();
        const safe = [...s.seen].reverse().find((c) => s.paint[c] !== undefined && c !== s.at) ?? s.start;
        s.at = safe;
        ctx.fx({ t: "sfx", id: "splash" });
        ctx.fx({ t: "shake", power: 0.7 });
        ctx.fx({ t: "bubble", who: "A", text: ctx.pick(["That was not floor. That was a lake with ambitions.", "I'm wet. I'm somewhere else. I'm wet somewhere else.", "Something under there said hello."]) });
      } else {
        s.at = to;
        ctx.fx({ t: "sfx", id: "step-stone", to: "A" });
      }
      if (!s.seen.includes(s.at)) s.seen.push(s.at);
      const p = s.parts.find((x) => x.cell === s.at && !x.got);
      if (p) {
        p.got = true;
        ctx.inv[p.name] = 1;
        ctx.contribute("A", p.name);
        ctx.fx({ t: "sfx", id: "discover" });
        ctx.fx({ t: "toast", text: `Found the ${p.name}!`, tone: "good" });
        if (s.parts.filter((x) => x.got).length === 1) ctx.tuntun("mischief", "Tun! (it has found a shiny stone and is now wedged behind it)");
      }
      if (s.parts.every((x) => x.got) && s.at === s.start) s.done = true;
    } else if (a.type === "gate") {
      need(role === "B", "NOT_YOURS");
      s.openGate = str(a, "sym", GATES);
      ctx.contribute("B", `gate-${s.openGate}`);
      ctx.fx({ t: "sfx", id: "stone-door" });
    } else unknown(a);
  },
  view: (s, role) => {
    if (role === "B") return { w: s.w, h: s.h, right: s.right.map((v, i) => (s.smudged.includes(i) ? null : v)), down: s.down.map((v, i) => (s.smudged.includes(i) ? null : v)), smudged: s.smudged, pits: s.pits, paint: s.paint, gates: s.gates, openGate: s.openGate, start: s.start, parts: s.parts.map((p) => ({ cell: p.cell, name: p.name, got: p.got })) };
    const exits = (["n", "s", "e", "w"] as const).map((dir) => {
      const to = s.at + { n: -s.w, s: s.w, w: -1, e: 1 }[dir];
      const open = to >= 0 && to < s.w * s.h && caveOpen(s, s.at, to);
      const gate = open ? s.gates.find((g) => g.edge === edgeKey(s.at, to)) : undefined;
      return { dir, open, gate: gate?.sym ?? null, gateOpen: gate ? s.openGate === gate.sym : false, paint: open ? s.paint[to] ?? null : null };
    });
    return { exits, here: s.paint[s.at] ?? null, home: s.at === s.start, parts: s.parts.filter((p) => p.got).map((p) => p.name), of: 3, dunks: s.dunks, moves: s.moves, lockMove: true };
  },
  solved: (s) => s.done,
};

/* ------------------------------------------------------------------ 4. The Broken Radio */
export interface Wire { colour: string; stripe: boolean; thick: boolean }
interface Clause { text: string; test: string; pick: string; pickText: string }
interface Radio { wires: Wire[]; rules: { terminal: string; first: Clause; otherwise: { pick: string; pickText: string } }[]; answer: number[]; set: (number | null)[]; volt: number; voltTarget: number; zaps: number; done: boolean; sparked: boolean }
const COLOURS = ["copper", "blue", "red", "white"];
const count = (w: Wire[], f: (x: Wire) => boolean) => w.filter(f).length;
const TESTS: Record<string, { text: string; f: (w: Wire[]) => boolean }> = {
  moreCopper: { text: "If there are more copper wires than blue ones", f: (w) => count(w, (x) => x.colour === "copper") > count(w, (x) => x.colour === "blue") },
  noRed: { text: "If there are no red wires at all", f: (w) => count(w, (x) => x.colour === "red") === 0 },
  lastStriped: { text: "If the last wire is striped", f: (w) => w[w.length - 1].stripe },
  twoStriped: { text: "If two or more wires are striped", f: (w) => count(w, (x) => x.stripe) >= 2 },
  firstThick: { text: "If the first wire is thick", f: (w) => w[0].thick },
  oneWhite: { text: "If there is exactly one white wire", f: (w) => count(w, (x) => x.colour === "white") === 1 },
};
const PICKS: Record<string, { text: string; f: (w: Wire[]) => number }> = {
  first: { text: "use the first wire", f: () => 0 },
  last: { text: "use the last wire", f: (w) => w.length - 1 },
  second: { text: "use the second wire", f: () => 1 },
  firstStriped: { text: "use the first striped wire", f: (w) => w.findIndex((x) => x.stripe) },
  lastPlain: { text: "use the last wire without a stripe", f: (w) => w.map((x) => !x.stripe).lastIndexOf(true) },
  firstThick: { text: "use the first thick wire", f: (w) => w.findIndex((x) => x.thick) },
  lastThin: { text: "use the last thin wire", f: (w) => w.map((x) => !x.thick).lastIndexOf(true) },
  third: { text: "use the third wire", f: () => 2 },
};
/** A has the radio's insides; B has the manual, and the voltage dial whose needle only A can see. */
export const radio: Mechanic<Radio> = {
  kind: "radio",
  init: (ctx) => {
    for (;;) {
      const wires: Wire[] = Array.from({ length: 6 }, () => ({ colour: ctx.pick(COLOURS), stripe: ctx.rand() < 0.4, thick: ctx.rand() < 0.5 }));
      const tests = ctx.shuffle(Object.keys(TESTS)).slice(0, 3);
      const picks = ctx.shuffle(Object.keys(PICKS));
      const rules = tests.map((t, i) => ({ terminal: ["AERIAL", "COIL", "EARTH"][i], first: { text: TESTS[t].text, test: t, pick: picks[i * 2], pickText: PICKS[picks[i * 2]].text }, otherwise: { pick: picks[i * 2 + 1], pickText: PICKS[picks[i * 2 + 1]].text } }));
      const answer = rules.map((r) => PICKS[TESTS[r.first.test].f(wires) ? r.first.pick : r.otherwise.pick].f(wires));
      if (answer.includes(-1) || new Set(answer).size !== 3) continue;
      return { wires, rules, answer, set: [null, null, null], volt: 0, voltTarget: ctx.int(3, 9), zaps: 0, done: false, sparked: false };
    }
  },
  act: (s, role, a, ctx) => {
    if (a.type === "connect") {
      need(role === "A", "NOT_YOURS");
      const t = int(a, "terminal", 0, 2), w = int(a, "wire", 0, 5);
      s.set = s.set.map((v) => (v === w ? null : v));
      s.set[t] = w;
      ctx.fx({ t: "sfx", id: "click" });
    } else if (a.type === "volt") {
      need(role === "B", "NOT_YOURS");
      s.volt = int(a, "value", 0, 12);
      ctx.fx({ t: "sfx", id: "gear", to: "B" });
    } else if (a.type === "power") {
      need(role === "B", "NOT_YOURS");
      need(s.set.every((v) => v !== null), "EMPTY_SLOTS", "All three terminals need a wire.");
      const wires = s.set.filter((v, i) => v === s.answer[i]).length;
      if (wires === 3 && s.volt === s.voltTarget) {
        s.done = true;
        ctx.contribute("A", "wires");
        ctx.contribute("B", "power");
        ctx.fx({ t: "sfx", id: "radio" });
        return;
      }
      s.zaps++;
      ctx.mistake();
      ctx.fx({ t: "sfx", id: "zap" });
      ctx.fx({ t: "burst", kind: "sparks" });
      ctx.fx({ t: "toast", text: wires === 3 ? "The wiring hums, but the voltage is wrong." : ctx.difficulty === "challenge" ? "ZAP." : `ZAP. ${["No wire is", "One wire is", "Two wires are"][wires]} where it should be.`, tone: "bad" });
      ctx.tuntun("scared", s.zaps === 1 ? "tun!! (it is now perfectly spherical)" : "(it has moved to a safe distance: your hood)");
    } else unknown(a);
  },
  view: (s, role) => (role === "A" ? { wires: s.wires, set: s.set, terminals: s.rules.map((r) => r.terminal), needle: clamp(s.volt - s.voltTarget, -4, 4) } : { rules: s.rules.map((r) => ({ terminal: r.terminal, first: r.first.text, pick: r.first.pickText, otherwise: r.otherwise.pickText })), volt: s.volt, connected: s.set.filter((v) => v !== null).length }),
  solved: (s) => s.done,
};

/* ------------------------------------------------------------------ 5. The Signal Tower */
interface Tower { dir: number; power: number; dirT: number; powerT: number; lock: number; need: number; breaker: boolean; strikeAt: number; strikes: number; driftAt: number; done: boolean; offAt: number }
/** Each of them can see only the *other's* error. A steers by B's compass; B tunes by A's ears. And A can see the lightning. */
export const tower: Mechanic<Tower> = {
  kind: "tower",
  tickMs: 500,
  init: (ctx) => ({ dir: 0, power: 10, dirT: ctx.int(60, 300), powerT: ctx.int(35, 85), lock: 0, need: 12_000, breaker: true, strikeAt: ctx.gt + 22_000 * ctx.ease, strikes: 0, driftAt: ctx.gt + 15_000 * ctx.ease, done: false, offAt: 0 }),
  act: (s, role, a, ctx) => {
    if (a.type === "turn") {
      need(role === "A", "NOT_YOURS");
      s.dir = mod(s.dir + int(a, "by", -30, 30), 360);
      ctx.fx({ t: "sfx", id: "creak", to: "A" });
      ctx.contribute("A", "antenna");
    } else if (a.type === "power") {
      need(role === "B", "NOT_YOURS");
      s.power = int(a, "value", 0, 100);
      ctx.contribute("B", "power");
    } else if (a.type === "breaker") {
      need(role === "B", "NOT_YOURS");
      s.breaker = !s.breaker;
      ctx.fx({ t: "sfx", id: "switch" });
    } else unknown(a);
  },
  tick: (s, dt, ctx) => {
    if (ctx.gt >= s.driftAt) {
      s.driftAt = ctx.gt + ctx.int(13, 19) * 1000 * ctx.ease;
      s.dirT = mod(s.dirT + ctx.int(-35, 35), 360);
      s.powerT = clamp(s.powerT + ctx.int(-14, 14), 25, 92);
      ctx.fx({ t: "sfx", id: "gust" });
    }
    if (ctx.gt >= s.strikeAt) {
      s.strikeAt = ctx.gt + ctx.int(20, 30) * 1000 * ctx.ease;
      ctx.fx({ t: "sfx", id: "thunder" });
      if (s.breaker) {
        s.strikes++;
        s.lock *= 0.5;
        s.breaker = false;
        ctx.mistake();
        ctx.fx({ t: "shake", power: 1 });
        ctx.fx({ t: "burst", kind: "sparks" });
        ctx.fx({ t: "bubble", who: "B", text: ctx.pick(["My teeth are ringing.", "I can taste the colour blue."]) });
      } else ctx.fx({ t: "toast", text: "Lightning hits the mast — and finds nobody home. Breaker back on!", tone: "good" });
    }
    const good = s.breaker && Math.abs(angleDiff(s.dir, s.dirT)) <= 14 * Math.min(1.3, ctx.ease + 0.1) && Math.abs(s.power - s.powerT) <= 8 * Math.min(1.3, ctx.ease + 0.1);
    if (good) s.lock = Math.min(s.need, s.lock + dt);
    else s.lock = Math.max(0, s.lock - dt * 0.15);
    if (s.lock >= s.need) s.done = true;
  },
  view: (s, role, ctx) => {
    const common = { lock: s.lock / s.need, breaker: s.breaker };
    return role === "A"
      ? { ...common, dir: s.dir, hum: clamp(s.power - s.powerT, -40, 40), strikeIn: s.strikeAt - ctx.gt < 6500 * ctx.ease ? Math.max(0, s.strikeAt - ctx.gt) : null }
      : { ...common, power: s.power, needle: clamp(angleDiff(s.dir, s.dirT), -90, 90) };
  },
  solved: (s) => s.done,
};
