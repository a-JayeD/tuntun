import type { Ctx, Mechanic, Role } from "../types";
import { angleDiff, clamp, int, mod, need, unknown } from "../util";
import { REACH } from "../engine";

export type Spot = readonly [x: number, z: number];
export const near = (ctx: Ctx, role: Role, [x, z]: Spot, reach = REACH) => Math.hypot(ctx.pos[role].x - x, ctx.pos[role].z - z) <= reach + 0.4;

/* ------------------------------------------------------------------ 1. The Bird in the Box */
interface Chime { phase: "chime" | "wind" | "done"; pattern: number[]; played: number; target: number; wound: number; slips: number }
/** A reads the engraved wing-marks aloud, B plays them. Then B reads the spring gauge while A winds. */
export const chime: Mechanic<Chime> = {
  kind: "chime",
  init: (ctx) => {
    const len = { casual: 4, adventure: 6, challenge: 8 }[ctx.difficulty];
    const pattern = Array.from({ length: len }, () => ctx.int(0, 1));
    if (pattern.every((p) => p === pattern[0])) pattern[1] = 1 - pattern[0];
    return { phase: "chime", pattern, played: 0, target: ctx.int(4, 9), wound: 0, slips: 0 };
  },
  act: (s, role, a, ctx) => {
    if (a.type === "ring") {
      need(role === "B" && s.phase === "chime", "NOT_NOW");
      const note = int(a, "note", 0, 1);
      ctx.fx({ t: "sfx", id: note ? "chirp-hi" : "chirp-lo" });
      if (note !== s.pattern[s.played]) {
        s.played = 0;
        s.slips++;
        ctx.mistake();
        ctx.fx({ t: "bubble", who: "box", text: s.slips === 1 ? "…krrk?" : s.slips === 2 ? "(a very small, very disappointed whirr)" : "(something in the box is definitely laughing)" });
        return;
      }
      if (++s.played === s.pattern.length) {
        s.phase = "wind";
        ctx.contribute("B", "chime");
        ctx.fx({ t: "sfx", id: "unlock" });
        ctx.fx({ t: "toast", text: "The upper latch springs open. A tiny winding-gauge lights up in the archive.", tone: "good" });
      }
    } else if (a.type === "crank") {
      need(role === "A" && s.phase === "wind", "NOT_NOW");
      s.wound++;
      ctx.fx({ t: "sfx", id: "ratchet" });
      if (s.wound > 12) {
        s.wound = 0;
        ctx.fx({ t: "sfx", id: "sproing" });
        ctx.fx({ t: "shake", power: 0.3 });
      }
    } else if (a.type === "release") {
      need(role === "A" && s.phase === "wind" && s.wound > 0, "NOT_NOW");
      if (s.wound === s.target) {
        s.phase = "done";
        ctx.contribute("A", "wind");
        ctx.fx({ t: "sfx", id: "tuntun" });
        ctx.fx({ t: "burst", kind: "feathers" });
      } else {
        ctx.mistake();
        ctx.fx({ t: "sfx", id: "sproing" });
        ctx.fx({ t: "bubble", who: "box", text: s.wound < s.target ? "tun… tuuu… (it runs down like a tired clock)" : "TUNTUNTUNTUN— (it overshoots and head-butts the lid)" });
        s.wound = 0;
      }
    } else unknown(a);
  },
  view: (s, role) =>
    role === "A"
      ? { phase: s.phase, pattern: s.pattern, played: s.played, wound: s.wound }
      : { phase: s.phase, played: s.played, length: s.pattern.length, gauge: s.phase === "chime" ? null : s.target },
  solved: (s) => s.phase === "done",
};

/* ------------------------------------------------------------------ 2. The wave comes in */
interface Valve { at: Spot; turns: number; high: boolean; flipAt: number }
interface Flood { level: number; valves: Valve[]; mishaps: number; done: boolean; drained: number }
const TURNS = 3;
/** A can read the pressure gauges or work the pump, but they are at opposite ends of the room. B must only touch a valve that is calm. */
export const flood: Mechanic<Flood> = {
  kind: "flood",
  tickMs: 500,
  init: (ctx) => {
    const xs = (ctx.cfg.valves as Spot[]).slice(0, ctx.difficulty === "casual" ? 3 : ctx.cfg.valves.length);
    const start = ctx.int(0, xs.length - 1);
    return { level: 22, mishaps: 0, done: false, drained: 0, valves: xs.map((at, i) => ({ at, turns: 0, high: i !== start && ctx.rand() < 0.6, flipAt: ctx.gt + ctx.int(7, 13) * 1000 * ctx.ease })) };
  },
  act: (s, role, a, ctx) => {
    if (a.type === "pump") {
      need(role === "A", "NOT_YOURS");
      need(near(ctx, "A", ctx.cfg.pump), "TOO_FAR");
      s.level = Math.max(0, s.level - 2.4 * ctx.ease);
      s.drained++;
      if (s.drained >= 6) ctx.contribute("A", "pump");
      ctx.fx({ t: "sfx", id: "pump" });
    } else if (a.type === "turn") {
      need(role === "B", "NOT_YOURS");
      const v = s.valves[int(a, "valve", 0, s.valves.length - 1)];
      need(near(ctx, "B", v.at), "TOO_FAR");
      need(v.turns < TURNS, "ALREADY_DONE");
      if (v.high) {
        v.turns = 0;
        s.level += 9;
        ctx.mistake();
        ctx.fx({ t: "sfx", id: "splash" });
        ctx.fx({ t: "burst", kind: "splash", x: v.at[0], z: v.at[1] });
        ctx.fx({ t: "shake", power: 0.6, to: "B" });
        ctx.fx({ t: "bubble", who: "B", text: ctx.pick(["PFFFT— that one was NOT calm!", "I have been hosed.", "There is a fish in my collar.", "Next time: ask first. Then turn."]) });
        ctx.place("B", v.at[0] * 0.35, v.at[1] * 0.35 + 1);
        return;
      }
      v.turns++;
      ctx.fx({ t: "sfx", id: "valve" });
      if (v.turns === TURNS) {
        ctx.contribute("B", `valve-${s.valves.indexOf(v)}`);
        ctx.fx({ t: "sfx", id: "clunk" });
      }
    } else unknown(a);
  },
  tick: (s, dt, ctx) => {
    const open = s.valves.filter((v) => v.turns < TURNS);
    s.level = Math.max(0, s.level + (dt / 1000) * open.length * (0.34 / ctx.ease));
    for (const v of open) {
      if (ctx.gt >= v.flipAt) {
        // Always leave at least one valve that can be turned safely.
        const calm = open.filter((o) => !o.high);
        v.high = v.high ? false : calm.length > 1 ? ctx.rand() < 0.7 : false;
        v.flipAt = ctx.gt + ctx.int(7, 13) * 1000 * ctx.ease;
      }
    }
    if (open.length && !open.some((v) => !v.high)) open[0].high = false;
    if (s.level >= 100) {
      s.level = 52;
      s.mishaps++;
      ctx.mistake();
      const closed = s.valves.filter((v) => v.turns >= TURNS);
      if (closed.length > 1) closed[closed.length - 1].turns = 1;
      ctx.fx({ t: "sfx", id: "wave" });
      ctx.fx({ t: "shake", power: 1 });
      ctx.fx({ t: "bubble", who: "B", text: "I'm on top of a bookcase. I live here now." });
      ctx.fx({ t: "bubble", who: "A", text: "Are you— are you using an encyclopedia as a paddle?" });
      ctx.tuntun("scared", "tun-tun-tun-TUN!");
    }
    if (!s.valves.some((v) => v.turns < TURNS) && s.level <= 12) s.done = true;
  },
  view: (s, role, ctx) => {
    const all = s.valves.every((v) => v.turns >= TURNS);
    return role === "A"
      ? {
          level: Math.round(s.level), atGauges: near(ctx, "A", ctx.cfg.gauges, 2.6), atPump: near(ctx, "A", ctx.cfg.pump), allClosed: all,
          gauges: near(ctx, "A", ctx.cfg.gauges, 2.6) ? s.valves.map((v, i) => ({ id: i, high: v.high, closed: v.turns >= TURNS })) : null,
        }
      : { level: Math.round(s.level), allClosed: all, valves: s.valves.map((v, i) => ({ id: i, turns: v.turns, of: TURNS })) };
  },
  props: (s, role, _ctx, base) =>
    role === "A" ? base : [
      ...base,
      ...s.valves.map((v, i) => ({ id: `valve-${i}`, kind: "valve", x: v.at[0], z: v.at[1], label: `Valve ${["I", "II", "III", "IV", "V"][i]}`, act: { type: "turn", valve: i }, disabled: v.turns >= TURNS, look: { turns: v.turns, n: i, closed: v.turns >= TURNS } })),
    ],
  solved: (s) => s.done,
};

/* ------------------------------------------------------------------ 3. Power to the Bones */
interface Fuses { fuses: number[]; slots: (number | null)[]; taps: number[]; targets: number[]; main: boolean; breaker: boolean; done: boolean }
const lineSum = (s: Fuses, l: number) => (s.slots[l * 2] === null ? 0 : s.fuses[s.slots[l * 2]!]) + (s.slots[l * 2 + 1] === null ? 0 : s.fuses[s.slots[l * 2 + 1]!]);
/** A sees what each line needs and sets the multiplier. B has the fuses and knows their values, but not the targets. */
export const fuses: Mechanic<Fuses> = {
  kind: "fuses",
  init: (ctx): Fuses => {
    const values = ctx.shuffle([2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 6);
    const order = ctx.shuffle([0, 1, 2, 3, 4, 5]);
    const top = ctx.difficulty === "casual" ? 2 : 3;
    const taps = [0, 1, 2].map(() => ctx.int(1, top));
    return {
      fuses: values, slots: [null, null, null, null, null, null], taps: [1, 1, 1],
      targets: [0, 1, 2].map((l) => (values[order[l * 2]] + values[order[l * 2 + 1]]) * taps[l]), main: false, breaker: false, done: false,
    };
  },
  act: (s, role, a, ctx) => {
    const live = () => [0, 1, 2].map((l) => lineSum(s, l) * s.taps[l]);
    switch (a.type) {
      case "place": {
        need(role === "B", "NOT_YOURS");
        const f = int(a, "fuse", 0, 5);
        const slot = int(a, "slot", 0, 5);
        s.slots = s.slots.map((v) => (v === f ? null : v));
        s.slots[slot] = f;
        ctx.fx({ t: "sfx", id: "clunk" });
        break;
      }
      case "pull": {
        need(role === "B", "NOT_YOURS");
        s.slots[int(a, "slot", 0, 5)] = null;
        ctx.fx({ t: "sfx", id: "click" });
        break;
      }
      case "tap": {
        need(role === "A", "NOT_YOURS");
        s.taps[int(a, "line", 0, 2)] = int(a, "value", 1, 3);
        ctx.fx({ t: "sfx", id: "click" });
        break;
      }
      case "main": case "breaker": {
        need((a.type === "main") === (role === "A"), "NOT_YOURS");
        need(s.slots.every((v) => v !== null), "EMPTY_SLOTS", "Every slot needs a fuse before the switch will move.");
        const ok = live().every((v, i) => v === s.targets[i]);
        if (!ok) {
          s.main = s.breaker = false;
          ctx.mistake();
          ctx.fx({ t: "sfx", id: "zap" });
          ctx.fx({ t: "burst", kind: "sparks" });
          ctx.fx({ t: "shake", power: 0.5 });
          ctx.tuntun("scared", "tun?! (its feathers are all standing up)");
          const hot = live().findIndex((v, i) => v !== s.targets[i]);
          const slot = hot * 2 + ctx.int(0, 1);
          (s.slots as (number | null)[])[slot] = null;
          ctx.fx({ t: "toast", text: `A fuse pops out of the ${["lamp", "rotation", "pump"][hot]} line and pings off the wall.`, tone: "bad" });
          return;
        }
        s[a.type] = true;
        ctx.contribute(role, a.type);
        ctx.fx({ t: "sfx", id: "switch" });
        if (s.main && s.breaker) s.done = true;
        break;
      }
      default: unknown(a);
    }
    if (a.type !== "main" && a.type !== "breaker") s.main = s.breaker = false;
  },
  view: (s, role) =>
    role === "A"
      ? { targets: s.targets, taps: s.taps, readings: [0, 1, 2].map((l) => lineSum(s, l) * s.taps[l]), main: s.main, breaker: s.breaker }
      : { fuses: s.fuses, slots: s.slots, main: s.main, breaker: s.breaker },
  solved: (s) => s.done,
};

/* ------------------------------------------------------------------ 4. The Sealed Stair */
export const GLYPHS = 24;
interface Glyphs { columns: number[][]; answer: number; engraved: number[]; pressed: number[]; phase: "press" | "wheels" | "done"; signs: number[]; wheels: number[]; closets: number }
/** A sees unlabelled carvings; only one of B's journal columns holds all of them. Then A's window shows the tide-code for B's wheels. */
export const glyphs: Mechanic<Glyphs> = {
  kind: "glyphs",
  init: (ctx): Glyphs => {
    const n = { casual: 3, adventure: 5, challenge: 6 }[ctx.difficulty];
    const pool = ctx.shuffle(Array.from({ length: GLYPHS }, (_, i) => i));
    const answer = ctx.int(0, n - 1);
    const right = pool.slice(0, 6);
    const engraved = ctx.shuffle(right).slice(0, 4);
    // Decoys share up to three of the four engraved marks, so half a description is never enough.
    const columns = Array.from({ length: n }, (_, c) => {
      if (c === answer) return right;
      const share = ctx.shuffle(engraved).slice(0, ctx.int(2, 3));
      const rest = ctx.shuffle(pool.filter((g) => !engraved.includes(g))).slice(0, 6 - share.length);
      return ctx.shuffle([...share, ...rest]);
    });
    return { columns, answer, engraved, pressed: [], phase: "press" as const, signs: [ctx.int(0, 7), ctx.int(0, 7), ctx.int(0, 7)], wheels: [0, 0, 0], closets: 0 };
  },
  act: (s, role, a, ctx) => {
    if (a.type === "press") {
      need(role === "A" && s.phase === "press", "NOT_NOW");
      const g = int(a, "glyph", 0, GLYPHS - 1);
      need(s.engraved.includes(g) && !s.pressed.includes(g), "BAD_ACTION");
      const order = s.columns[s.answer].filter((x) => s.engraved.includes(x));
      ctx.fx({ t: "sfx", id: "stone" });
      s.pressed.push(g);
      if (g !== order[s.pressed.length - 1]) {
        s.pressed = [];
        s.closets++;
        ctx.mistake();
        ctx.fx({ t: "sfx", id: "clatter" });
        ctx.fx({ t: "toast", text: s.closets === 1 ? "A hidden door swings open! It is a broom closet." : "The broom closet again. The brooms seem pleased to see you.", tone: "bad" });
        ctx.tuntun("mischief", "tun-tun! (it has found a mop and is very happy)");
        return;
      }
      if (s.pressed.length === 4) {
        s.phase = "wheels";
        ctx.contribute("A", "press");
        ctx.fx({ t: "sfx", id: "unlock" });
        ctx.fx({ t: "toast", text: "Three carvings light up above. Three wheels unlock below.", tone: "good" });
      }
    } else if (a.type === "wheel") {
      need(role === "B" && s.phase === "wheels", "NOT_NOW");
      const w = int(a, "wheel", 0, 2);
      s.wheels[w] = mod(s.wheels[w] + (int(a, "dir", -1, 1) || 1), 8);
      ctx.fx({ t: "sfx", id: "ratchet" });
    } else if (a.type === "open") {
      need(role === "B" && s.phase === "wheels", "NOT_NOW");
      if (s.wheels.every((v, i) => v === s.signs[i])) {
        s.phase = "done";
        ctx.contribute("B", "wheels");
        ctx.fx({ t: "sfx", id: "stone-door" });
        ctx.fx({ t: "shake", power: 0.7 });
      } else {
        ctx.mistake();
        ctx.fx({ t: "sfx", id: "thud" });
        const right = s.wheels.filter((v, i) => v === s.signs[i]).length;
        ctx.fx({ t: "toast", text: ctx.difficulty === "challenge" ? "The door considers it, and declines." : `The door shudders. ${["None of the wheels feel", "One wheel feels", "Two wheels feel"][right]} right.`, tone: "bad" });
      }
    } else unknown(a);
  },
  view: (s, role) =>
    role === "A"
      ? { phase: s.phase, engraved: s.engraved, pressed: s.pressed, signs: s.phase === "press" ? null : s.signs }
      : { phase: s.phase, columns: s.columns, pressedCount: s.pressed.length, wheels: s.wheels },
  solved: (s) => s.phase === "done",
};

/* ------------------------------------------------------------------ 5. Aligning the Lens */
const WINDS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
const TIDES = ["ebb", "slack", "flood"];
const MOONS = ["new", "crescent", "half", "full"];
interface Lens {
  wind: number; tide: number; moon: number; barometer: number; table: number[][]; elev: number[]; baroRule: { below: number; add: number }; moonRule: { moon: number; add: number };
  bearing: number; elevation: number; heavy: number; weights: boolean[]; locked: boolean; clamped: boolean; done: boolean; lastWrong: string | null;
}
const WEIGHTS = [1, 2, 4, 8];
export const lensAnswer = (s: Lens) => ({
  bearing: mod(s.table[s.tide][s.wind] + (s.barometer < s.baroRule.below ? s.baroRule.add : 0), 360),
  elevation: s.elev[s.moon] + (s.moon === s.moonRule.moon ? s.moonRule.add : 0),
});
/** A reads the storm instruments and steers a lens the size of a house; B turns readings into numbers, and balances the counterweight blind. */
export const lens: Mechanic<Lens> = {
  kind: "lens",
  init: (ctx) => {
    const below = ctx.pick([975, 980, 985, 990]);
    return {
      wind: ctx.int(0, 7), tide: ctx.int(0, 2), moon: ctx.int(0, 3), barometer: 960 + ctx.int(0, 9) * 5,
      table: TIDES.map(() => WINDS.map(() => ctx.int(0, 71) * 5)), elev: ctx.shuffle([4, 10, 16, 22, 28, 34]).slice(0, 4),
      baroRule: { below, add: ctx.pick([10, 15, 20, 25]) }, moonRule: { moon: ctx.int(0, 3), add: 2 },
      bearing: 0, elevation: 0, heavy: ctx.int(3, 14), weights: [false, false, false, false], locked: false, clamped: false, done: false, lastWrong: null,
    };
  },
  act: (s, role, a, ctx) => {
    const target = lensAnswer(s);
    const load = WEIGHTS.reduce((n, w, i) => n + (s.weights[i] ? w : 0), 0);
    switch (a.type) {
      case "aim": {
        need(role === "A", "NOT_YOURS");
        need(!s.locked, "LOCKED");
        s.bearing = int(a, "bearing", 0, 355);
        s.elevation = int(a, "elevation", 0, 40);
        need(s.bearing % 5 === 0 && s.elevation % 2 === 0, "BAD_ACTION");
        ctx.fx({ t: "sfx", id: "gear", to: "A" });
        break;
      }
      case "weight": {
        need(role === "B", "NOT_YOURS");
        need(!s.clamped, "LOCKED");
        const i = int(a, "index", 0, 3);
        s.weights[i] = !s.weights[i];
        ctx.fx({ t: "sfx", id: "clunk" });
        break;
      }
      case "lock": {
        need(role === "A", "NOT_YOURS");
        if (s.locked) { s.locked = false; break; }
        const okB = s.bearing === target.bearing;
        const okE = s.elevation === target.elevation;
        if (!okB || !okE) {
          ctx.mistake();
          s.lastWrong = ctx.difficulty === "challenge" ? "The beam scatters across the ceiling." : !okB && !okE ? "The beam scatters: bearing and height are both off." : !okB ? "The height is right, but the beam slides past the glass. Bearing is off." : "The bearing sings, but the beam hits the sea. Height is off.";
          ctx.fx({ t: "sfx", id: "thud" });
          ctx.fx({ t: "toast", text: s.lastWrong, tone: "bad" });
          return;
        }
        s.locked = true;
        s.lastWrong = null;
        ctx.contribute("A", "aim");
        ctx.fx({ t: "sfx", id: "glass" });
        break;
      }
      case "clamp": {
        need(role === "B", "NOT_YOURS");
        if (s.clamped) { s.clamped = false; break; }
        if (load !== s.heavy) {
          ctx.mistake();
          ctx.fx({ t: "sfx", id: "creak" });
          ctx.fx({ t: "shake", power: 0.5, to: "A" });
          ctx.fx({ t: "toast", text: "The whole lens tips like a drunk admiral. Not balanced yet.", tone: "bad" });
          return;
        }
        s.clamped = true;
        ctx.contribute("B", "balance");
        ctx.fx({ t: "sfx", id: "clunk" });
        break;
      }
      default: unknown(a);
    }
    if (s.locked && s.clamped) s.done = true;
  },
  view: (s, role) => {
    const load = WEIGHTS.reduce((n, w, i) => n + (s.weights[i] ? w : 0), 0);
    return role === "A"
      ? { wind: WINDS[s.wind], tide: TIDES[s.tide], moon: MOONS[s.moon], barometer: s.barometer, bearing: s.bearing, elevation: s.elevation, tilt: clamp(load - s.heavy, -8, 8), locked: s.locked, clamped: s.clamped, lastWrong: s.lastWrong }
      : { winds: WINDS, tides: TIDES, moons: MOONS, table: s.table, elev: s.elev, baroRule: s.baroRule, moonRule: { moon: MOONS[s.moonRule.moon], add: s.moonRule.add }, weights: WEIGHTS, on: s.weights, locked: s.locked, clamped: s.clamped };
  },
  solved: (s) => s.done,
};

/* ------------------------------------------------------------------ 6. The Beacon */
interface Beacon { rpm: number; band: [number, number]; bandAt: number; angle: number; isles: { bearing: number; lit: boolean }[]; phase: "signal" | "levers" | "done"; pulled: Partial<Record<Role, number>>; misses: number; stokes: number }
export const FLASH_TOLERANCE = 24;
/** B keeps the turbine turning but cannot see how fast it should go; A can, and times the shutter. Then two levers, one moment. */
export const beacon: Mechanic<Beacon> = {
  kind: "beacon",
  tickMs: 250,
  init: (ctx) => {
    const base = ctx.int(0, 119);
    return {
      rpm: 3, band: [7, 11], bandAt: ctx.gt + 16_000 * ctx.ease, angle: 0, phase: "signal", pulled: {}, misses: 0, stokes: 0,
      isles: Array.from({ length: ctx.difficulty === "challenge" ? 5 : 3 }, (_, i, ) => ({ bearing: mod(base + i * (ctx.difficulty === "challenge" ? 72 : 120) + ctx.int(-15, 15), 360), lit: false })),
    };
  },
  act: (s, role, a, ctx) => {
    if (a.type === "stoke") {
      need(role === "B" && s.phase !== "done", "NOT_NOW");
      s.rpm = Math.min(18, s.rpm + 1.1);
      s.stokes++;
      ctx.fx({ t: "sfx", id: "pump" });
    } else if (a.type === "vent") {
      need(role === "B" && s.phase !== "done", "NOT_NOW");
      s.rpm = Math.max(0, s.rpm - 1.6);
      ctx.fx({ t: "sfx", id: "steam" });
      ctx.fx({ t: "burst", kind: "steam", to: "B" });
    } else if (a.type === "flash") {
      need(role === "A" && s.phase === "signal", "NOT_NOW");
      const inBand = s.rpm >= s.band[0] && s.rpm <= s.band[1];
      const isle = s.isles.find((i) => !i.lit && Math.abs(angleDiff(s.angle, i.bearing)) <= FLASH_TOLERANCE * Math.min(1.25, ctx.ease));
      if (inBand && isle) {
        isle.lit = true;
        ctx.contribute("A", "flash");
        ctx.contribute("B", "speed");
        ctx.fx({ t: "sfx", id: "beacon" });
        ctx.fx({ t: "burst", kind: "stars" });
        if (s.isles.every((i) => i.lit)) {
          s.phase = "levers";
          ctx.fx({ t: "toast", text: "Every signal answered. Now — both final levers, together!", tone: "good" });
        }
      } else {
        s.misses++;
        ctx.mistake();
        ctx.fx({ t: "sfx", id: "thud", to: "A" });
        ctx.fx({ t: "toast", text: !inBand ? "The flash smears into fog — the lamp isn't turning at the right speed." : "The flash goes out to sea. Somewhere, a fish is dazzled.", tone: "bad", to: "A" });
      }
    } else if (a.type === "lever") {
      need(s.phase === "levers", "NOT_NOW");
      s.pulled[role] = ctx.gt;
      ctx.fx({ t: "sfx", id: "switch" });
      const partner = s.pulled[role === "A" ? "B" : "A"];
      if (partner !== undefined && ctx.gt - partner <= 5000 * ctx.ease) {
        s.phase = "done";
        ctx.fx({ t: "sfx", id: "beacon-full" });
        ctx.fx({ t: "shake", power: 1 });
      }
    } else unknown(a);
  },
  tick: (s, dt, ctx) => {
    s.rpm = Math.max(0, s.rpm - (dt / 1000) * 0.42 / ctx.ease);
    s.angle = mod(s.angle + (s.rpm * 6 * dt) / 1000, 360);
    if (s.phase === "signal" && ctx.gt >= s.bandAt) {
      const mid = ctx.int(6, 13);
      s.band = [mid - 2, mid + 2];
      s.bandAt = ctx.gt + 18_000 * ctx.ease;
      ctx.fx({ t: "sfx", id: "creak" });
    }
    for (const r of ["A", "B"] as Role[]) {
      const at = s.pulled[r];
      if (s.phase === "levers" && at !== undefined && ctx.gt - at > 5000 * ctx.ease) {
        delete s.pulled[r];
        ctx.fx({ t: "sfx", id: "clunk" });
        ctx.fx({ t: "toast", text: "The lever sinks back. Count it down together: three, two, one…", tone: "info" });
      }
    }
  },
  view: (s, role) =>
    role === "A"
      ? { phase: s.phase, angle: s.angle, rpm: s.rpm, strobe: s.rpm < s.band[0] ? "slow" : s.rpm > s.band[1] ? "fast" : "good", isles: s.isles, pulled: s.pulled.A !== undefined, partnerPulled: s.pulled.B !== undefined }
      : { phase: s.phase, rpm: s.rpm, lit: s.isles.filter((i) => i.lit).length, of: s.isles.length, pulled: s.pulled.B !== undefined, partnerPulled: s.pulled.A !== undefined },
  solved: (s) => s.phase === "done",
};
