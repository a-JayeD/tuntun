import { other, type Mechanic, type Prop, type Role } from "../types";
import { int, mod, need, unknown } from "../util";
import { told } from "./story1";
import { near, type Spot } from "./ch1";

/* ------------------------------------------------------------------ 1. Checking In */
interface Field { id: string; label: string; options: string[]; answer: number; echo: string; wrong: string }
interface CheckIn { fields: number[]; at: number; wrongs: number; bell: { hour: number; guests: number; lift: boolean }; rung: number; phase: "form" | "bell" | "done" }
export const bellCount = (b: CheckIn["bell"]) => b.hour + 1 + (b.guests - 1) - (b.lift ? 0 : 1);
/** The living player holds the pen; the listening player hears how the last guest answered. */
export const checkin: Mechanic<CheckIn> = {
  kind: "checkin",
  init: (ctx) => ({ fields: ctx.shuffle((ctx.cfg.fields as Field[]).map((_, i) => i)).slice(0, { casual: 4, adventure: 6, challenge: 8 }[ctx.difficulty]), at: 0, wrongs: 0, phase: "form", rung: 0, bell: { hour: ctx.int(1, 2), guests: ctx.int(1, 4), lift: ctx.rand() < 0.5 } }),
  act: (s, role, a, ctx) => {
    if (a.type === "write") {
      need(role === "A" && s.phase === "form", "NOT_NOW");
      const f = (ctx.cfg.fields as Field[])[s.fields[s.at]];
      const o = int(a, "option", 0, f.options.length - 1);
      if (o === f.answer) {
        s.at++;
        ctx.contribute("A", "form");
        ctx.fx({ t: "sfx", id: "stamp" });
        if (s.at >= s.fields.length) {
          s.phase = "bell";
          ctx.fx({ t: "bubble", who: "receptionist", text: "Delightful. And now, if one of you would ring for the porter. Correctly." });
        }
      } else {
        s.wrongs++;
        ctx.mistake();
        ctx.fx({ t: "sfx", id: "paper" });
        ctx.fx({ t: "bubble", who: "receptionist", text: f.wrong });
        if (s.wrongs % 3 === 0) ctx.tuntun("hiding", "(it is standing very still. it is a decoration. it has always been a decoration)");
      }
    } else if (a.type === "ring") {
      need(role === "B" && s.phase === "bell", "NOT_NOW");
      s.rung++;
      ctx.fx({ t: "sfx", id: "desk-bell" });
    } else if (a.type === "wait") {
      need(role === "B" && s.phase === "bell" && s.rung > 0, "NOT_NOW");
      if (s.rung === bellCount(s.bell)) {
        s.phase = "done";
        ctx.contribute("B", "bell");
        ctx.fx({ t: "sfx", id: "unlock" });
      } else {
        ctx.mistake();
        ctx.fx({ t: "bubble", who: "receptionist", text: s.rung > bellCount(s.bell) ? "This is a hotel, not a fire station." : "Did somebody… almost ring? How modest." });
        s.rung = 0;
      }
    } else unknown(a);
  },
  view: (s, role, ctx) => {
    const f = (ctx.cfg.fields as Field[])[s.fields[Math.min(s.at, s.fields.length - 1)]];
    const common = { phase: s.phase, at: s.at, total: s.fields.length };
    return role === "A" ? { ...common, label: f.label, options: f.options } : { ...common, echo: s.phase === "form" ? f.echo : null, bell: s.phase === "bell" ? { hour: ["morning", "afternoon", "evening"][s.bell.hour], guests: s.bell.guests, lift: s.bell.lift } : null, rung: s.rung };
  },
  solved: (s) => s.phase === "done",
};

/* ------------------------------------------------------------------ 2. Then and Now */
export interface Curio { id: number; shape: string; colour: string; mark: string }
interface ThenNow { round: 0 | 1; past: (Curio | null)[]; present: (Curio | null)[]; tray: Curio[]; ghosts: number[]; ready: Record<Role, boolean>; tries: number; done: boolean }
const SHAPES = ["vase", "clock", "book", "shell", "candle", "frame", "boat", "teapot"];
const TINTS = ["blue", "green", "gold", "red"];
const MARKS = ["plain", "cracked", "striped"];
/** One sees the room as it is, the other as it was. Some things exist only in the memory until they are called back. */
export const thennow: Mechanic<ThenNow> = {
  kind: "thennow",
  init: (ctx) => {
    return { round: 0, ready: { A: false, B: false }, tries: 0, done: false, ...makeRoom(ctx) };
  },
  act: (s, role, a, ctx) => {
    const now: Role = s.round === 0 ? "A" : "B";
    switch (a.type) {
      case "swap": {
        need(role === now, "NOT_YOURS");
        const i = int(a, "from", 0, 8), j = int(a, "to", 0, 8);
        [s.present[i], s.present[j]] = [s.present[j], s.present[i]];
        ctx.fx({ t: "sfx", id: "clunk" });
        break;
      }
      case "put": {
        need(role === now, "NOT_YOURS");
        const t = int(a, "tray", 0, s.tray.length - 1), slot = int(a, "slot", 0, 8);
        need(!s.present[slot], "TAKEN");
        s.present[slot] = s.tray.splice(t, 1)[0];
        ctx.fx({ t: "sfx", id: "clunk" });
        break;
      }
      case "call": {
        need(role !== now, "NOT_YOURS");
        const c = s.past[int(a, "slot", 0, 8)];
        need(c, "EMPTY");
        if (!s.ghosts.includes(c.id)) {
          ctx.mistake();
          ctx.fx({ t: "toast", text: "Your hand meets something solid. That one is already in the room.", tone: "info", to: role });
          break;
        }
        s.ghosts = s.ghosts.filter((g) => g !== c.id);
        s.tray.push(c);
        ctx.contribute(role, `call-${s.round}`);
        ctx.fx({ t: "sfx", id: "echo" });
        break;
      }
      case "remember": {
        s.ready[role] = true;
        if (!s.ready.A || !s.ready.B) return;
        s.ready = { A: false, B: false };
        s.tries++;
        const right = s.past.filter((p, i) => (p?.id ?? -1) === (s.present[i]?.id ?? -1)).length;
        if (right < 9) {
          ctx.mistake();
          ctx.fx({ t: "sfx", id: "thud" });
          ctx.fx({ t: "toast", text: ctx.difficulty === "challenge" ? "The memory flickers, and does not recognise the room." : `The memory flickers. ${right} of 9 places feel right.`, tone: "bad" });
          return;
        }
        ctx.contribute(now, `arrange-${s.round}`);
        ctx.fx({ t: "sfx", id: "discover" });
        if (s.round === 1) { s.done = true; return; }
        Object.assign(s, makeRoom(ctx), { round: 1 });
        ctx.fx({ t: "toast", text: "The parlour remembers. In the next room, your eyes trade places.", tone: "good" });
        break;
      }
      default: unknown(a);
    }
    if (a.type !== "remember") s.ready = { A: false, B: false };
  },
  view: (s, role) => {
    const now: Role = s.round === 0 ? "A" : "B";
    const common = { round: s.round, present: role === now, ready: s.ready[role], partnerReady: s.ready[other(role)] };
    return role === now ? { ...common, shelf: s.present, tray: s.tray } : { ...common, shelf: s.past, tray: [] };
  },
  solved: (s) => s.done,
};
function makeRoom(ctx: Parameters<Mechanic["init"]>[0]) {
  // Near-duplicates on purpose: "the blue vase" should never be a complete description.
  const shapes = ctx.shuffle(SHAPES).slice(0, 4);
  const pool = ctx.shuffle(shapes.flatMap((shape) => TINTS.flatMap((colour) => MARKS.map((mark) => ({ shape, colour, mark }))))).slice(0, 7).map((c, id) => ({ id, ...c }));
  const past = ctx.shuffle([...pool, null, null] as (Curio | null)[]);
  const ghosts = ctx.shuffle(pool.map((c) => c.id)).slice(0, 2);
  const present = ctx.shuffle(past.map((c) => (c && ghosts.includes(c.id) ? null : c)));
  return { past, present, ghosts, tray: [] as Curio[] };
}

/* ------------------------------------------------------------------ 3. The Lift That Lies */
interface Room { id: string; name: string; now: string[]; memory: string; thanks: string }
interface Lift { perm: number[]; at: number; button: number | null; order: number[]; idx: number; wrong: number; rides: number }
/** A works a lift whose buttons are wrong; B sees the true floor in the mirror and holds the memories that need returning. */
export const lift: Mechanic<Lift> = {
  kind: "lift",
  init: (ctx) => {
    const n = (ctx.cfg.rooms as Room[]).length;
    const ids = Array.from({ length: n }, (_, i) => i);
    let perm = ctx.shuffle(ids);
    if (perm.every((p, i) => p === i)) perm = [...perm.slice(1), perm[0]];
    return { perm, at: ctx.int(0, n - 1), button: null, order: ctx.shuffle(ids).slice(0, { casual: 3, adventure: 4, challenge: 5 }[ctx.difficulty]), idx: 0, wrong: 0, rides: 0 };
  },
  act: (s, role, a, ctx) => {
    const rooms = ctx.cfg.rooms as Room[];
    if (a.type === "press") {
      need(role === "A", "NOT_YOURS");
      const b = int(a, "button", 0, rooms.length - 1);
      s.button = b;
      s.at = s.perm[b];
      s.rides++;
      ctx.contribute("A", "lift");
      ctx.fx({ t: "sfx", id: "lift" });
      if (s.rides === 3) ctx.fx({ t: "bubble", who: "A", text: "I pressed 2. This is a cupboard. This is a cupboard with a view." });
    } else if (a.type === "release") {
      need(role === "B", "NOT_YOURS");
      need(s.button !== null, "NOT_NOW", "The doors have not opened anywhere yet.");
      const want = s.order[s.idx];
      if (s.at === want) {
        s.idx++;
        ctx.contribute("B", `memory-${want}`);
        ctx.fx({ t: "sfx", id: "echo" });
        ctx.fx({ t: "burst", kind: "petals" });
        ctx.fx({ t: "toast", text: rooms[want].thanks, tone: "good" });
        if (ctx.difficulty !== "casual" && s.idx < s.order.length) {
          const [i, j] = ctx.shuffle(s.perm.map((_, k) => k));
          [s.perm[i], s.perm[j]] = [s.perm[j], s.perm[i]];
          s.button = null;
          ctx.fx({ t: "toast", text: "Behind the panel, two wires quietly change their minds.", tone: "info", to: "A" });
        }
      } else {
        s.wrong++;
        ctx.mistake();
        ctx.fx({ t: "sfx", id: "cart" });
        ctx.fx({ t: "toast", text: ["A ghostly luggage cart rolls in, looks at you both, and rolls out.", "The memory politely declines to live here.", "The luggage cart is back. It has brought a friend."][(s.wrong - 1) % 3], tone: "bad" });
      }
    } else unknown(a);
  },
  view: (s, role, ctx) => {
    const rooms = ctx.cfg.rooms as Room[];
    const common = { done: s.idx, total: s.order.length, floors: rooms.length, open: s.button !== null };
    return role === "A" ? { ...common, button: s.button, room: s.button === null ? null : rooms[s.at].now } : { ...common, floor: s.button === null ? null : s.at + 1, memory: s.idx < s.order.length ? rooms[s.order[s.idx]].memory : null };
  },
  solved: (s) => s.idx >= s.order.length,
};

/* ------------------------------------------------------------------ 4. The Last Waltz */
export const STEPS = ["left", "right", "turn", "bow"] as const;
interface Waltz { cards: Record<Role, number[]>; at: number; chosen: Partial<Record<Role, number>>; stumbles: number; streak: number; beatAt: number; limit: number }
/** Your dance card shows only your partner's steps. */
export const waltz: Mechanic<Waltz> = {
  kind: "waltz",
  tickMs: 500,
  init: (ctx) => {
    const n = { casual: 8, adventure: 12, challenge: 16 }[ctx.difficulty];
    const card = () => Array.from({ length: n }, () => ctx.int(0, 3));
    return { cards: { A: card(), B: card() }, at: 0, chosen: {}, stumbles: 0, streak: 0, beatAt: ctx.gt, limit: ctx.difficulty === "challenge" ? 9000 : 0 };
  },
  act: (s, role, a, ctx) => {
    if (a.type !== "step") unknown(a);
    s.chosen[role] = int(a, "move", 0, 3);
    ctx.fx({ t: "sfx", id: "shoe" });
    if (s.chosen.A === undefined || s.chosen.B === undefined) return;
    const okA = s.chosen.A === s.cards.A[s.at], okB = s.chosen.B === s.cards.B[s.at];
    s.chosen = {};
    s.beatAt = ctx.gt;
    if (okA && okB) {
      s.at++;
      s.streak++;
      ctx.contribute("A", "dance");
      ctx.contribute("B", "dance");
      ctx.fx({ t: "sfx", id: ctx.cfg.sound ?? "waltz" });
      if (s.streak === 5) ctx.fx({ t: "toast", text: told(ctx, "streak", "The ghosts have stopped dancing to watch."), tone: "good" });
    } else {
      s.stumbles++;
      s.streak = 0;
      ctx.mistake();
      if (s.at % 4 !== 0) s.at--;
      ctx.fx({ t: "sfx", id: "thud" });
      ctx.fx({ t: "bubble", who: !okA ? "A" : "B", text: ctx.pick((ctx.cfg.say?.stumbles ?? ["That was your foot. That was BOTH your feet.", "I turned. Into a pillar.", "A ghost just said ‘ouch’ out of politeness.", "I bowed at a lamp."]) as string[]) });
    }
  },
  tick: (s, _dt, ctx) => {
    if (!s.limit || ctx.gt - s.beatAt < s.limit) return;
    s.beatAt = ctx.gt;
    if (s.at % 4 !== 0) s.at--;
    s.chosen = {};
    s.streak = 0;
    ctx.fx({ t: "toast", text: told(ctx, "late", "The music sweeps on without you."), tone: "bad" });
  },
  view: (s, role, ctx) => ({ at: s.at, total: s.cards.A.length, partnerMoves: s.cards[other(role)].slice(s.at, s.at + 3).map((m) => STEPS[m]), chosen: s.chosen[role] ?? null, partnerChosen: s.chosen[other(role)] !== undefined, stumbles: s.stumbles, left: s.limit ? Math.max(0, s.limit - (ctx.gt - s.beatAt)) / s.limit : null }),
  solved: (s) => s.at >= s.cards.A.length,
};

/* ------------------------------------------------------------------ 5. Letters Never Sent */
interface Letter { id: string; title: string; postmark: string; voice: string; object: string; ghost: string; ending: string }
interface Letters { idx: number; offer: string | null; call: string | null; wrong: number; carrying: string | null }
/** A can read the envelope but not hear the voice; B hears the voice but cannot read the name. */
export const letters: Mechanic<Letters> = {
  kind: "letters",
  init: () => ({ idx: 0, offer: null, call: null, wrong: 0, carrying: null }),
  act: (s, role, a, ctx) => {
    const L = (ctx.cfg.letters as Letter[])[s.idx];
    const objects = ctx.cfg.objects as { id: string; label: string; at: Spot }[];
    const ghosts = ctx.cfg.ghosts as { id: string; at: Spot }[];
    if (a.type === "take") {
      need(role === "A", "NOT_YOURS");
      const o = objects.find((x) => x.id === a.object);
      need(o && near(ctx, "A", o.at), "TOO_FAR");
      s.carrying = o.id;
      s.offer = null;
      ctx.fx({ t: "sfx", id: "rustle" });
      return;
    }
    if (a.type === "offer") {
      need(role === "A" && s.carrying, "NOT_NOW", "Bring something to the writing desk first.");
      need(near(ctx, "A", ctx.cfg.desk, 2.6), "TOO_FAR");
      s.offer = s.carrying;
    } else if (a.type === "call") {
      need(role === "B", "NOT_YOURS");
      const g = ghosts.find((x) => x.id === a.ghost);
      need(g && near(ctx, "B", g.at, 2.6), "TOO_FAR");
      s.call = g.id;
    } else unknown(a);
    ctx.fx({ t: "sfx", id: "paper" });
    if (!s.offer || !s.call) return;
    const okO = s.offer === L.object, okG = s.call === L.ghost;
    s.offer = s.call = null;
    if (okO && okG) {
      s.idx++;
      s.carrying = null;
      ctx.contribute("A", `letter-${L.id}`);
      ctx.contribute("B", `letter-${L.id}`);
      ctx.fx({ t: "sfx", id: "echo" });
      ctx.fx({ t: "burst", kind: "petals" });
      ctx.fx({ t: "bubble", who: L.ghost, text: L.ending });
      ctx.tuntun("sad", "…tun.");
    } else {
      s.wrong++;
      ctx.mistake();
      ctx.fx({ t: "toast", text: okO ? "The right keepsake, but the wrong person reaches for it." : okG ? "They look at what you brought, smile kindly, and shake their head." : "The room stays quiet. Neither feels right.", tone: "bad" });
    }
  },
  view: (s, role, ctx) => {
    const all = ctx.cfg.letters as Letter[];
    const L = all[s.idx];
    const common = { idx: s.idx, total: all.length, title: L?.title ?? "" };
    return role === "A"
      ? { ...common, postmark: L?.postmark ?? null, carrying: (ctx.cfg.objects as { id: string; label: string }[]).find((o) => o.id === s.carrying)?.label ?? null, offered: s.offer !== null, partnerReady: s.call !== null }
      : { ...common, voice: L?.voice ?? null, called: s.call, partnerReady: s.offer !== null };
  },
  props: (s, role, ctx, base) =>
    role === "A"
      ? [...base, ...(ctx.cfg.objects as { id: string; label: string; kind: string; at: Spot }[]).map((o): Prop => ({ id: `obj-${o.id}`, kind: `obj-${o.kind}`, x: o.at[0], z: o.at[1], label: `Take ${o.label}`, act: { type: "take", object: o.id }, disabled: s.carrying === o.id, look: { held: s.carrying === o.id } }))]
      : [...base, ...(ctx.cfg.ghosts as { id: string; name: string; at: Spot; look: string }[]).map((g): Prop => ({ id: `ghost-${g.id}`, kind: "ghost", x: g.at[0], z: g.at[1], label: `Call to ${g.name}`, act: { type: "call", ghost: g.id }, look: { who: g.look, id: g.id, called: s.call === g.id } }))],
  solved: (s) => s.idx >= 3,
};

/* ------------------------------------------------------------------ 6. The Mechanical Heart */
/** Pipe connections as bits: north 1, east 2, south 4, west 8. */
const rot = (bits: number, n: number) => { let b = bits; for (let i = 0; i < mod(n, 4); i++) b = ((b << 1) | (b >> 3)) & 15; return b; };
interface Heart { rows: number; tiles: number[]; turns: number[]; phase: "flow" | "pulse" | "done"; beats: number; lastAt: number; lastBy: Role | null; inRow: number; outRow: number; faint: number }
export const HEART_HALF = 3;
const COLS = HEART_HALF * 2;
export function flow(s: Pick<Heart, "rows" | "tiles" | "turns" | "inRow">): Set<number> {
  const live = (i: number) => rot(s.tiles[i], s.turns[i]);
  const lit = new Set<number>();
  const first = s.inRow * COLS;
  if (!(live(first) & 8)) return lit;
  const queue = [first];
  lit.add(first);
  while (queue.length) {
    const i = queue.shift()!;
    const c = i % COLS, r = Math.floor(i / COLS);
    for (const [bit, back, dc, dr] of [[1, 4, 0, -1], [2, 8, 1, 0], [4, 1, 0, 1], [8, 2, -1, 0]] as const) {
      const nc = c + dc, nr = r + dr, j = nr * COLS + nc;
      if (nc < 0 || nc >= COLS || nr < 0 || nr >= s.rows || lit.has(j)) continue;
      if (live(i) & bit && live(j) & back) { lit.add(j); queue.push(j); }
    }
  }
  return lit;
}
/** One heart, two halves. Light has to leave one player's half exactly where it enters the other's. */
export const heart: Mechanic<Heart> = {
  kind: "heart",
  tickMs: 500,
  init: (ctx) => {
    const rows = { casual: 3, adventure: 4, challenge: 5 }[ctx.difficulty];
    const inRow = ctx.int(0, rows - 1);
    const links = new Map<number, number>();
    const add = (i: number, bit: number) => links.set(i, (links.get(i) ?? 0) | bit);
    // Walk a winding path from the left edge to the right edge; everything else is decoration that also turns.
    let r = inRow;
    let i = r * COLS;
    add(i, 8);
    for (let c = 0; c < COLS; c++) {
      const to = ctx.int(0, rows - 1);
      while (r !== to) {
        const step = to > r ? 1 : -1;
        add(i, step > 0 ? 4 : 1);
        r += step;
        i = r * COLS + c;
        add(i, step > 0 ? 1 : 4);
      }
      add(i, 2);
      if (c < COLS - 1) { i = r * COLS + c + 1; add(i, 8); }
    }
    const tiles = Array.from({ length: rows * COLS }, (_, k) => links.get(k) ?? ctx.pick([5, 3, 3, 7]));
    let turns = tiles.map(() => ctx.int(0, 3));
    const s: Heart = { rows, tiles, turns, phase: "flow", beats: 0, lastAt: 0, lastBy: null, inRow, outRow: r, faint: 0 };
    while (reached(s)) { turns = tiles.map(() => ctx.int(0, 3)); s.turns = turns; }
    return s;
  },
  act: (s, role, a, ctx) => {
    if (a.type === "rotate") {
      need(s.phase === "flow", "NOT_NOW");
      const k = int(a, "tile", 0, s.tiles.length - 1);
      need((k % COLS < HEART_HALF) === (role === "A"), "NOT_YOURS");
      s.turns[k] = mod(s.turns[k] + 1, 4);
      ctx.contribute(role, "pipes");
      ctx.fx({ t: "sfx", id: "gear" });
      if (reached(s)) {
        s.phase = "pulse";
        ctx.fx({ t: "sfx", id: "heartbeat" });
        ctx.fx({ t: "toast", text: told(ctx, "through", "Light runs all the way through. It needs a rhythm now: one, then the other, like footsteps."), tone: "good" });
      }
    } else if (a.type === "beat") {
      need(s.phase === "pulse", "NOT_NOW");
      const gap = ctx.gt - s.lastAt;
      ctx.fx({ t: "sfx", id: role === "A" ? "heart-lo" : "heart-hi" });
      const slowest = 3200 * ctx.ease;
      if (s.lastBy !== null && (s.lastBy === role || gap > slowest)) {
        if (s.beats > 2) { ctx.mistake(); s.faint++; ctx.fx({ t: "toast", text: s.lastBy === role ? "Two beats from the same side. Leave room for each other." : "The rhythm drifts away. Begin again, gently.", tone: "bad" }); }
        s.beats = 1;
      } else s.beats++;
      s.lastBy = role;
      s.lastAt = ctx.gt;
      ctx.contribute(role, "beat");
      if (s.beats >= 10) {
        s.phase = "done";
        ctx.fx({ t: "shake", power: 0.6 });
        ctx.fx({ t: "burst", kind: "petals" });
      }
    } else unknown(a);
  },
  view: (s, role) => {
    const lit = flow(s);
    const mine = (k: number) => (k % COLS < HEART_HALF) === (role === "A");
    return {
      phase: s.phase, rows: s.rows, cols: HEART_HALF, side: role === "A" ? "left" : "right", beats: s.beats, of: 10, lastByMe: s.lastBy === role,
      tiles: s.tiles.flatMap((t, k) => (mine(k) ? [{ id: k, bits: rot(t, s.turns[k]), lit: lit.has(k) }] : [])),
      edge: role === "A" ? s.inRow : s.outRow,
      // Each half knows which of its own seam pipes is glowing, and must say so out loud.
      seam: Array.from({ length: s.rows }, (_, r) => { const k = r * COLS + (role === "A" ? HEART_HALF - 1 : HEART_HALF); return lit.has(k) && !!(rot(s.tiles[k], s.turns[k]) & (role === "A" ? 2 : 8)); }),
    };
  },
  solved: (s) => s.phase === "done",
};
function reached(s: Heart) {
  const k = s.outRow * COLS + COLS - 1;
  return flow(s).has(k) && !!(rot(s.tiles[k], s.turns[k]) & 2);
}

