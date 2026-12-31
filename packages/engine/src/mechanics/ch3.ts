import { type Mechanic, type Prop, type Role } from "../types";
import { clamp, int, need, str, unknown } from "../util";
import { told } from "./story1";
import { near, type Spot } from "./ch1";

/* ------------------------------------------------------------------ Kitchen data */
export const STAGES = ["quiet", "steaming", "bubbling", "golden", "smoking"] as const;
export interface Dish { id: string; name: string; station: "pot" | "pan" | "oven"; ings: string[]; until: 1 | 2 | 3; price: number }
export const DISHES: Record<string, Dish> = Object.fromEntries(
  ([
    ["toast", "Storm Toast", "pan", ["bread", "butter"], 3, 6],
    ["broth", "Harbour Broth", "pot", ["fish", "leek", "salt"], 2, 9],
    ["lantern", "Lantern Soup", "pot", ["pumpkin", "onion", "cream"], 1, 9],
    ["omelette", "Gull-Free Omelette", "pan", ["egg", "onion", "butter"], 3, 8],
    ["pie", "Fisher's Pie", "oven", ["fish", "potato", "butter"], 3, 12],
    ["bun", "Honey Bun", "oven", ["flour", "honey", "butter"], 3, 8],
    ["prawns", "Pepper Prawns", "pan", ["prawn", "pepper", "lemon"], 2, 13],
    ["dumplings", "Moon Dumplings", "pot", ["flour", "prawn", "leek"], 1, 14],
    ["loaf", "Sunrise Loaf", "oven", ["flour", "salt", "butter"], 3, 9],
    ["porridge", "Miller's Porridge", "pot", ["cream", "honey", "salt"], 2, 8],
    ["pancake", "Cloud Pancake", "pan", ["flour", "egg", "cream"], 3, 9],
    ["tart", "Lemon Tart", "oven", ["flour", "lemon", "egg"], 3, 10],
    ["stew", "Keeper's Stew", "pot", ["potato", "onion", "fish", "pepper"], 2, 15],
  ] as [string, string, Dish["station"], string[], 1 | 2 | 3, number][]).map(([id, name, station, ings, until, price]) => [id, { id, name, station, ings, until, price }]),
);
const same = (a: string[], b: string[]) => a.length === b.length && [...a].sort().join() === [...b].sort().join();

/* ------------------------------------------------------------------ 1. Market Morning */
interface Unit { quality: "fresh" | "tired" | "bad"; note: string; price: number; sold: boolean }
interface Market { stalls: { id: string; ing: string; at: Spot; units: Unit[] }[]; list: Record<string, number>; purse: number; start: number; point: { stall: number; unit: number } | null; bought: { ing: string; quality: string; price: number }[]; rejects: number; done: boolean }
export const MARKET_NOTES: Record<Unit["quality"], string[]> = {
  fresh: ["Bright, firm, smells of morning.", "Cold and shining. The good one.", "Heavy for its size. Perfect."],
  tired: ["A little soft, but honest.", "Yesterday's best. Still fine.", "Slightly bruised. So am I."],
  bad: ["It moved. It should not move.", "There is a smell with its own opinions.", "Grey. This was never meant to be grey."],
};
/** A can judge quality but not read prices; B holds the purse and the list but cannot tell a good fish from a crime. */
export const market: Mechanic<Market> = {
  kind: "market",
  init: (ctx) => {
    const list: Record<string, number> = { ...(ctx.cfg.list as Record<string, number>) };
    const extra = { casual: 16, adventure: 9, challenge: 3 }[ctx.difficulty];
    let cost = 0;
    const stalls = (ctx.cfg.stalls as { ing: string; at: Spot }[]).map((st, i) => {
      const base = ctx.int(3, 7);
      const n = list[st.ing] ?? 1;
      const kinds: Unit["quality"][] = ctx.shuffle([...Array(n).fill(ctx.rand() < 0.5 ? "fresh" : "tired"), "bad", "bad", "fresh"]);
      const units = kinds.map((quality): Unit => ({ quality, note: ctx.pick(MARKET_NOTES[quality]), sold: false, price: Math.max(1, base + (quality === "bad" ? ctx.int(-2, 1) : quality === "tired" ? ctx.int(-1, 1) : ctx.int(0, 3))) }));
      cost += units.filter((u) => u.quality !== "bad").map((u) => u.price).sort((a, b) => a - b).slice(0, n).reduce((a, b) => a + b, 0);
      return { id: `stall${i}`, ing: st.ing, at: st.at, units };
    });
    return { stalls, list, purse: cost + extra, start: cost + extra, point: null, bought: [], rejects: 0, done: false };
  },
  act: (s, role, a, ctx) => {
    if (a.type === "point") {
      need(role === "A", "NOT_YOURS");
      const stall = int(a, "stall", 0, s.stalls.length - 1);
      const unit = int(a, "unit", 0, s.stalls[stall].units.length - 1);
      need(near(ctx, "A", s.stalls[stall].at, 2.8), "TOO_FAR");
      need(!s.stalls[stall].units[unit].sold, "GONE");
      s.point = { stall, unit };
      ctx.fx({ t: "sfx", id: "click" });
    } else if (a.type === "buy") {
      need(role === "B" && s.point, "NOT_NOW", "Your partner needs to point at something first.");
      const st = s.stalls[s.point.stall];
      const u = st.units[s.point.unit];
      need(near(ctx, "B", st.at, 3.4), "TOO_FAR", "You need to be at the stall to pay.");
      need(u.price <= s.purse, "NO_MONEY", "The purse says no.");
      u.sold = true;
      s.purse -= u.price;
      s.point = null;
      ctx.fx({ t: "sfx", id: "coin" });
      if (u.quality === "bad") {
        ctx.mistake();
        ctx.fx({ t: "bubble", who: "B", text: ctx.pick(["Is it… looking at me?", "Why is it warm?", "We paid money for this. Actual money."]) });
      }
      s.bought.push({ ing: st.ing, quality: u.quality, price: u.price });
      ctx.contribute("B", `buy-${st.ing}`);
      ctx.contribute("A", `judge-${st.ing}`);
    } else if (a.type === "return") {
      need(role === "B", "NOT_YOURS");
      const i = int(a, "index", 0, s.bought.length - 1);
      const [b] = s.bought.splice(i, 1);
      const st = s.stalls.find((x) => x.ing === b.ing)!;
      need(near(ctx, "B", st.at, 3.4), "TOO_FAR", "Take it back to the stall it came from.");
      s.purse += b.price;
      s.rejects++;
      const u = st.units.find((x) => x.sold && x.quality === b.quality && x.price === b.price)!;
      if (b.quality !== "bad") u.sold = false;
      ctx.fx({ t: "sfx", id: "coin" });
      ctx.fx({ t: "bubble", who: "merchant", text: ctx.pick(["No refunds! …Fine. One refund.", "It was like that when I caught it.", "My grandmother picked that. …She's blind."]) });
    } else unknown(a);
    s.done = Object.entries(s.list).every(([ing, n]) => s.bought.filter((b) => b.ing === ing && b.quality !== "bad").length >= n);
  },
  view: (s, role, ctx) => {
    // Stalls are close together, so "in reach" can be true of two: always read the nearest one.
    const me = ctx.pos[role];
    const gap = (x: { at: Spot }) => Math.hypot(me.x - x.at[0], me.z - x.at[1]);
    const nearest = s.stalls.reduce((best, x, i) => (gap(x) < gap(s.stalls[best]) ? i : best), 0);
    const at = near(ctx, role, s.stalls[nearest].at, role === "A" ? 2.8 : 3.4) ? nearest : -1;
    const st = s.stalls[at];
    const p = s.point ? { stall: s.point.stall, unit: s.point.unit, ing: s.stalls[s.point.stall].ing } : null;
    return role === "A"
      ? { at, ing: st?.ing ?? null, units: st?.units.map((u) => ({ note: u.note, sold: u.sold })) ?? null, point: p }
      : { at, ing: st?.ing ?? null, prices: st?.units.map((u) => ({ price: u.price, sold: u.sold })) ?? null, point: p, list: s.list, purse: s.purse, bought: s.bought.map((b) => ({ ing: b.ing, price: b.price })), have: Object.fromEntries(Object.keys(s.list).map((k) => [k, s.bought.filter((b) => b.ing === k && b.quality !== "bad").length])) };
  },
  props: (s, _r, _c, base) => [...base, ...s.stalls.map((st) => ({ id: st.id, kind: "stall", x: st.at[0], z: st.at[1], label: `${st.ing[0].toUpperCase()}${st.ing.slice(1)} stall`, opens: "main", look: { ing: st.ing } }))],
  solved: (s) => s.done,
};

/* ------------------------------------------------------------------ 2. A shift at the Last Lantern */
interface Customer { id: number; who: string; table: number; dish: string; special: { kind: "no" | "extra"; ing: string } | null; patience: number; status: "waiting" | "ordered" | "eating"; until: number; line?: string }
interface Plate { id: number; dish: string | null; ings: string[]; stage: number }
interface Station { id: "pot" | "pan" | "oven"; ings: string[] | null; since: number }
interface Service {
  menu: string[]; stock: Record<string, number>; board: string[]; stations: Station[]; pass: Plate[]; customers: Customer[]; nextAt: number; nextId: number; served: number; goal: number; lost: number; happy: number;
  coins: number; pool: string[]; stageMs: number; stolen: boolean; impossible: boolean; tips: number;
}
const wants = (c: Customer) => (c.special?.kind === "no" ? DISHES[c.dish].ings.filter((i) => i !== c.special!.ing) : c.special?.kind === "extra" ? [...DISHES[c.dish].ings, c.special.ing] : DISHES[c.dish].ings);
/** The manager hears the orders and owns the recipe book; the chef sees only pots, smells and colours. */
export const service: Mechanic<Service> = {
  kind: "service",
  tickMs: 1000,
  init: (ctx) => {
    const menu = ctx.cfg.menu as string[];
    const all = [...new Set(menu.flatMap((d) => DISHES[d].ings))];
    const upgrade = ctx.flags["ch3.upgrade"];
    return {
      menu, stock: Object.fromEntries(all.map((i) => [i, 3])), board: [], pass: [], customers: [], nextAt: ctx.gt + 1500, nextId: 1, served: 0, lost: 0, happy: 0, tips: upgrade === "lanterns" ? 3 : 1,
      goal: ctx.cfg.goal + (ctx.difficulty === "challenge" ? 2 : ctx.difficulty === "casual" ? -1 : 0), coins: 12, pool: ctx.shuffle(ctx.cfg.guests as string[]),
      stations: (["pot", "pan", "oven"] as const).map((id) => ({ id, ings: null, since: 0 })), stageMs: 6500 * ctx.ease * (upgrade === "stove" ? 1.3 : 1), stolen: false, impossible: false,
    };
  },
  act: (s, role, a, ctx) => {
    const stageOf = (st: Station) => Math.min(4, Math.floor((ctx.gt - st.since) / s.stageMs));
    switch (a.type) {
      case "add": {
        need(role === "A", "NOT_YOURS");
        const ing = str(a, "ing", Object.keys(s.stock));
        need(s.board.length < 5, "FULL");
        need(s.stock[ing] > 0, "OUT_OF_STOCK", `Out of ${ing}. The manager can restock it.`);
        s.stock[ing]--;
        s.board.push(ing);
        ctx.fx({ t: "sfx", id: "chop" });
        break;
      }
      case "clear": {
        need(role === "A", "NOT_YOURS");
        for (const i of s.board) s.stock[i]++;
        s.board = [];
        break;
      }
      case "cook": {
        need(role === "A", "NOT_YOURS");
        const st = s.stations[int(a, "station", 0, 2)];
        need(!st.ings, "BUSY");
        need(s.board.length > 0, "EMPTY");
        st.ings = s.board;
        st.since = ctx.gt;
        s.board = [];
        ctx.fx({ t: "sfx", id: "sizzle" });
        break;
      }
      case "plate": {
        need(role === "A", "NOT_YOURS");
        const st = s.stations[int(a, "station", 0, 2)];
        need(st.ings, "EMPTY");
        need(s.pass.length < 4, "PASS_FULL", "The pass is full. Ask the manager to clear it.");
        const stage = stageOf(st);
        // Recognise the dish even with a guest's small change, so the manager can tell plates apart.
        const dish = s.menu.find((d) => DISHES[d].station === st.id && (same(DISHES[d].ings, st.ings!) || s.customers.some((c) => c.dish === d && same(wants(c), st.ings!)))) ?? null;
        s.pass.push({ id: s.nextId++, dish, ings: st.ings, stage });
        st.ings = null;
        ctx.contribute("A", "cook");
        ctx.fx({ t: "sfx", id: "plate" });
        if (stage === 4) {
          ctx.mistake();
          ctx.fx({ t: "burst", kind: "steam" });
          ctx.fx({ t: "bubble", who: "A", text: ctx.pick(["It's not burnt. It's… assertive.", "That's the colour of the inside of a chimney."]) });
        }
        break;
      }
      case "greet": {
        need(role === "B", "NOT_YOURS");
        const c = s.customers.find((x) => x.id === a.customer);
        need(c && c.status === "waiting", "NOT_NOW");
        need(near(ctx, "B", ctx.cfg.tables[c.table], 2.6), "TOO_FAR");
        c.status = "ordered";
        c.patience = Math.min(100, c.patience + 15);
        ctx.fx({ t: "sfx", id: "click" });
        break;
      }
      case "serve": {
        need(role === "B", "NOT_YOURS");
        const c = s.customers.find((x) => x.id === a.customer);
        const i = s.pass.findIndex((x) => x.id === a.plate);
        need(c && c.status === "ordered" && i >= 0, "NOT_NOW");
        need(near(ctx, "B", ctx.cfg.tables[c.table], 2.6), "TOO_FAR");
        const [p] = s.pass.splice(i, 1);
        const d = DISHES[c.dish];
        const right = c.dish === "impossible" ? true : same(p.ings, wants(c)) && d.station === (p.dish ? DISHES[p.dish].station : d.station);
        const stage = c.dish === "impossible" ? 0 : p.stage - d.until;
        if (!right || p.stage === 4) {
          c.patience -= 28;
          ctx.mistake();
          ctx.fx({ t: "sfx", id: "thud" });
          ctx.fx({ t: "bubble", who: `guest-${c.id}`, text: !right ? ctx.pick(["This is lovely. Whose is it?", "I ordered food. This is a surprise.", "Is this… a different meal?"]) : ctx.pick(["It crunches. Soup should not crunch.", "I can hear the smoke."]) });
          break;
        }
        const perfect = stage === 0;
        c.status = "eating";
        c.until = ctx.gt + 5000;
        s.served++;
        if (perfect) s.happy++;
        const pay = (c.dish === "impossible" ? 10 : d.price) + (perfect ? s.tips + Math.floor(c.patience / 40) : 0);
        s.coins += pay;
        ctx.contribute("B", "serve");
        ctx.fx({ t: "sfx", id: "coin" });
        ctx.fx({ t: "bubble", who: `guest-${c.id}`, text: c.dish === "impossible" ? "…It is exactly what I meant. How did you know?" : perfect ? ctx.pick(["Oh. Oh, that's home.", "I need a moment.", "My compliments to whoever is shouting back there."]) : stage < 0 ? "Bit shy of done, but I've eaten on boats." : "A little past its moment. Aren't we all." });
        break;
      }
      case "bin": {
        need(role === "B", "NOT_YOURS");
        const i = s.pass.findIndex((x) => x.id === a.plate);
        need(i >= 0, "GONE");
        s.pass.splice(i, 1);
        ctx.fx({ t: "sfx", id: "clatter" });
        break;
      }
      case "restock": {
        need(role === "B", "NOT_YOURS");
        const ing = str(a, "ing", Object.keys(s.stock));
        need(s.coins >= 2, "NO_MONEY");
        s.coins -= 2;
        s.stock[ing] += 3;
        ctx.fx({ t: "sfx", id: "coin" });
        break;
      }
      default: unknown(a);
    }
  },
  tick: (s, dt, ctx) => {
    const slow = (ctx.flags["ch3.upgrade"] === "bell" ? 0.75 : 1) / ctx.ease;
    for (const c of [...s.customers]) {
      if (c.status === "eating") {
        if (ctx.gt >= c.until) s.customers.splice(s.customers.indexOf(c), 1);
        continue;
      }
      c.patience -= (dt / 1000) * (c.status === "waiting" ? 1.1 : 0.72) * slow;
      if (c.patience <= 0) {
        s.customers.splice(s.customers.indexOf(c), 1);
        s.lost++;
        ctx.mistake();
        ctx.fx({ t: "sfx", id: "door" });
        ctx.fx({ t: "toast", text: "A guest gives up and leaves. They will be back. Everyone comes back.", tone: "bad" });
      }
    }
    // Keep the lights on: never let the kitchen run dry with an empty purse.
    if (s.coins < 2 && Object.values(s.stock).some((v) => v === 0) && !s.customers.some((c) => c.status === "eating")) s.coins += 4;
    const active = s.customers.filter((c) => c.status !== "eating").length;
    const max = Math.min(ctx.cfg.tables.length, ctx.cfg.busy ?? 3);
    if (ctx.gt >= s.nextAt && active < max && s.served + active < s.goal) {
      const taken = s.customers.map((c) => c.table);
      const table = [0, 1, 2, 3, 4, 5].find((t) => t < ctx.cfg.tables.length && !taken.includes(t));
      if (table !== undefined) {
        const impossible = ctx.cfg.impossible && !s.impossible && s.served >= 1;
        if (impossible) s.impossible = true;
        const dish = impossible ? "impossible" : ctx.pick(s.menu);
        const roll = ctx.rand();
        const d = DISHES[dish];
        const special = !d || !ctx.cfg.specials || roll > 0.45 || d.ings.length < 3 ? null : roll < 0.25 ? { kind: "no" as const, ing: ctx.pick(d.ings.slice(1)) } : { kind: "extra" as const, ing: ctx.pick(Object.keys(s.stock).filter((i) => !d.ings.includes(i))) };
        s.customers.push({ id: s.nextId++, who: s.pool[(s.nextId + s.served) % s.pool.length], table, dish, special, patience: 100, status: "waiting", until: 0 });
        ctx.fx({ t: "sfx", id: "doorbell" });
      }
      s.nextAt = ctx.gt + ctx.int(9, 15) * 1000 * ctx.ease;
    }
    if (!s.stolen && s.served >= 1 && (s.stock.bread ?? 0) > 0) {
      s.stolen = true;
      s.stock.bread--;
      ctx.fx({ t: "sfx", id: "tuntun" });
      ctx.tuntun("mischief", "tun! (it does not have bread. there are no crumbs. you saw nothing)");
    }
  },
  view: (s, role, ctx) =>
    role === "A"
      ? { stock: s.stock, board: s.board, stations: s.stations.map((st) => ({ id: st.id, ings: st.ings, stage: st.ings ? Math.min(4, Math.floor((ctx.gt - st.since) / s.stageMs)) : -1, since: st.since })), stageMs: s.stageMs, pass: s.pass.length, served: s.served, goal: s.goal, guests: s.customers.filter((c) => c.status === "ordered").length }
      : {
          customers: s.customers.map((c) => ({ id: c.id, who: c.who, table: c.table, status: c.status, patience: Math.round(c.patience), order: c.status === "waiting" ? null : c.dish === "impossible" ? { name: "“A soup. But dry.”", special: null } : { name: DISHES[c.dish].name, special: c.special } })),
          book: s.menu.map((d) => ({ name: DISHES[d].name, station: DISHES[d].station, ings: DISHES[d].ings, until: STAGES[DISHES[d].until] })), pass: s.pass.map((p) => ({ id: p.id, name: p.dish ? DISHES[p.dish].name : "Mystery Mush", ings: p.ings, burnt: p.stage === 4 })),
          coins: s.coins, served: s.served, goal: s.goal, happy: s.happy, stock: s.stock, atTable: (ctx.cfg.tables as Spot[]).findIndex((t) => near(ctx, "B", t, 2.6)),
        },
  props: (s, role, ctx, base) =>
    role === "A" ? base : [
      ...base,
      ...(ctx.cfg.tables as Spot[]).map((t, i): Prop => {
        const c = s.customers.find((x) => x.table === i);
        return { id: `table${i}`, kind: "table", x: t[0], z: t[1], label: !c ? `Table ${i + 1}` : c.status === "waiting" ? "Take the order" : c.status === "ordered" ? "Serve this table" : "Enjoying their meal", ...(c?.status === "waiting" ? { act: { type: "greet", customer: c.id } } : { opens: "main" }), look: { guest: c?.who ?? "", id: c?.id ?? 0, status: c?.status ?? "empty", patience: c ? Math.round(c.patience) : 0 } };
      }),
    ],
  solved: (s) => s.served >= s.goal,
};

/* ------------------------------------------------------------------ 3. There Is a Goat */
interface Goat { x: number; z: number; ry: number; phase: "loose" | "herd" | "out"; pin: number; eaten: number; eatAt: number; holding: Role | null; wander: number; speed: number }
/** Physical coordination: corner it from two sides, then one crouches holding the door while the other shoos. */
export const goat: Mechanic<Goat> = {
  kind: "goat",
  tickMs: 250,
  init: (ctx) => ({ x: ctx.cfg.start[0], z: ctx.cfg.start[1], ry: 0, phase: "loose", pin: 0, eaten: 0, eatAt: ctx.gt + 6000, holding: null, wander: ctx.rand() * 6.28, speed: 0 }),
  act: (s, role, a, ctx) => {
    if (a.type === "hold") {
      need(s.phase === "herd", "NOT_NOW", told(ctx, "loose", "The goat still has the menu. Get that back first."));
      if (a.on === true) {
        need(near(ctx, role, ctx.cfg.door, 2.4), "TOO_FAR");
        s.holding = role;
        ctx.fx({ t: "sfx", id: "door" });
      } else if (s.holding === role) s.holding = null;
    } else unknown(a);
  },
  tick: (s, dt, ctx) => {
    if (s.phase === "out") return;
    const { w, d } = ctx.cfg.room as { w: number; d: number };
    const P = (["A", "B"] as Role[]).map((r) => ({ r, x: ctx.pos[r].x, z: ctx.pos[r].z })).map((p) => ({ ...p, dx: s.x - p.x, dz: s.z - p.z, dist: Math.hypot(s.x - p.x, s.z - p.z) }));
    if (s.holding && !near(ctx, s.holding, ctx.cfg.door, 3)) s.holding = null;
    let vx = 0, vz = 0;
    for (const p of P) {
      if (s.holding === p.r || p.dist > 3.6) continue;
      const f = (3.6 - p.dist) / Math.max(0.4, p.dist);
      vx += p.dx * f;
      vz += p.dz * f;
    }
    const scared = Math.hypot(vx, vz) > 0.05;
    if (!scared) {
      if (ctx.rand() < 0.15) s.wander = ctx.rand() * 6.28;
      vx = Math.cos(s.wander) * 0.3;
      vz = Math.sin(s.wander) * 0.3;
    }
    // Slide along walls instead of sticking in corners.
    const wall = (v: number, half: number) => (v > half - 1 ? -(v - half + 1) * 1.6 : v < -half + 1 ? (-half + 1 - v) * 1.6 : 0);
    vx += wall(s.x, w / 2);
    vz += wall(s.z, d / 2);
    const len = Math.hypot(vx, vz) || 1;
    const speed = scared ? ({ casual: 3, adventure: 3.7, challenge: 4.4 }[ctx.difficulty] ?? 3.7) : 0.9;
    s.speed = speed;
    s.x = clamp(s.x + (vx / len) * speed * (dt / 1000), -w / 2 + 0.6, w / 2 - 0.6);
    s.z = clamp(s.z + (vz / len) * speed * (dt / 1000), -d / 2 + 0.6, d / 2 - 0.6);
    s.ry = Math.atan2(vx, vz);
    if (s.phase === "loose") {
      const [a, b] = P;
      const cos = (a.dx * b.dx + a.dz * b.dz) / ((a.dist || 1) * (b.dist || 1));
      // Pinned: both close, and coming from clearly different directions.
      if (a.dist < 2.7 && b.dist < 2.7 && cos < 0.25) s.pin += dt; else s.pin = Math.max(0, s.pin - dt / 2);
      if (s.pin >= 750) {
        s.phase = "herd";
        ctx.contribute("A", "corner");
        ctx.contribute("B", "corner");
        ctx.fx({ t: "sfx", id: ctx.cfg.sound ?? "goat" });
        ctx.fx({ t: "toast", text: told(ctx, "herd", "The goat spits out the menu, deeply offended. Now get it out: one holds the door and keeps low, the other shoos."), tone: "good" });
      }
    } else if (s.holding && Math.hypot(s.x - ctx.cfg.door[0], s.z - ctx.cfg.door[1]) < 1.9) {
      s.phase = "out";
      ctx.fx({ t: "sfx", id: "goat" });
      ctx.fx({ t: "bubble", who: "goat", text: told(ctx, "out", "Mehh. (It is taking a napkin. For the road.)") });
    }
    if (ctx.gt >= s.eatAt && s.phase === "loose") {
      s.eatAt = ctx.gt + 9000 * ctx.ease;
      s.eaten++;
      ctx.fx({ t: "sfx", id: "munch" });
      ctx.fx({ t: "bubble", who: "goat", text: ((ctx.cfg.say?.eats ?? ["*eats the specials board*", "*eats a tablecloth*", "*eats the till receipt while maintaining eye contact*", "*eats someone's hat*"]) as string[])[(s.eaten - 1) % 4] });
    }
  },
  view: (s, role) => ({ goat: { x: s.x, z: s.z, ry: s.ry, speed: s.speed }, phase: s.phase, pin: s.pin / 750, eaten: s.eaten, holding: s.holding === role ? "me" : s.holding ? "partner" : null }),
  props: (s, _r, _c, base) => base.map((p) => (p.id === "door" ? { ...p, disabled: s.phase === "loose", look: { open: s.holding !== null } } : p)),
  solved: (s) => s.phase === "out",
};

/* ------------------------------------------------------------------ 4. The Torn Recipe */
interface Torn { order: number[]; joined: number[]; pick: Partial<Record<Role, number>>; phase: "join" | "word" | "done"; rips: number }
/** Two halves of one page. Neither half makes sense; read them to each other. */
export const torn: Mechanic<Torn> = {
  kind: "torn",
  init: (ctx) => ({ order: ctx.shuffle((ctx.cfg.pairs as unknown[]).map((_, i) => i)), joined: [], pick: {}, phase: "join", rips: 0 }),
  act: (s, role, a, ctx) => {
    if (a.type === "pick") {
      need(s.phase === "join", "NOT_NOW");
      const i = int(a, "index", 0, s.order.length - 1);
      need(!s.joined.includes(role === "A" ? i : s.order[i]), "ALREADY_DONE");
      s.pick[role] = i;
      ctx.fx({ t: "sfx", id: "paper" });
      if (s.pick.A === undefined || s.pick.B === undefined) return;
      const ok = s.order[s.pick.B] === s.pick.A;
      if (ok) {
        s.joined.push(s.pick.A);
        ctx.contribute("A", `join-${s.pick.A}`);
        ctx.contribute("B", `join-${s.pick.A}`);
        ctx.fx({ t: "sfx", id: "unlock" });
        if (s.joined.length === s.order.length) {
          s.phase = "word";
          ctx.fx({ t: "toast", text: "The page is whole. The first letter of every line is drawn larger than the rest…", tone: "good" });
        }
      } else {
        s.rips++;
        ctx.mistake();
        ctx.fx({ t: "sfx", id: "thud" });
        ctx.fx({ t: "toast", text: ctx.pick((ctx.cfg.say?.rips ?? ["That would be soup with a hinge in it.", "Technically a sentence. Not technically a recipe.", "Nobody should ever cook that."]) as string[]), tone: "bad" });
      }
      s.pick = {};
    } else if (a.type === "word") {
      need(s.phase === "word", "NOT_NOW");
      if (str(a, "text").trim().toUpperCase() === ctx.cfg.word) {
        s.phase = "done";
        ctx.fx({ t: "sfx", id: "discover" });
      } else ctx.fx({ t: "toast", text: "Read the first letters, top to bottom, on the left half.", tone: "info" });
    } else unknown(a);
  },
  view: (s, role, ctx) => {
    const pairs = ctx.cfg.pairs as { left: string; right: string }[];
    const mine = s.pick[role] ?? null;
    const theirs = s.pick[role === "A" ? "B" : "A"] !== undefined;
    return role === "A"
      ? { phase: s.phase, lines: pairs.map((p, i) => ({ text: p.left, done: s.joined.includes(i), full: s.joined.includes(i) ? p.right : null })), mine, theirs, letters: ctx.cfg.word.length }
      : { phase: s.phase, lines: s.order.map((i) => ({ text: pairs[i].right, done: s.joined.includes(i), full: null })), mine, theirs, letters: ctx.cfg.word.length };
  },
  solved: (s) => s.phase === "done",
};

/* ------------------------------------------------------------------ 5. Two-Tone Supper */
interface TwoTone { notes: number[]; at: number; slips: number }
/** One pot is low, one is high. Each cook has every other note of the same song. */
export const twotone: Mechanic<TwoTone> = {
  kind: "twotone",
  init: (ctx) => {
    const n = { casual: 8, adventure: 12, challenge: 16 }[ctx.difficulty];
    const notes = Array.from({ length: n }, () => ctx.int(0, 1));
    notes[0] = 0; notes[1] = 1;
    return { notes, at: 0, slips: 0 };
  },
  act: (s, role, a, ctx) => {
    if (a.type !== "tap") unknown(a);
    const note = role === "A" ? 0 : 1;
    ctx.fx({ t: "sfx", id: note ? (ctx.cfg.hi ?? "pot-hi") : (ctx.cfg.lo ?? "pot-lo") });
    if (s.notes[s.at] === note) {
      s.at++;
      ctx.contribute(role, "song");
      if (s.at % 4 === 0) ctx.tuntun("curious", s.at >= 8 ? "tun… TUN! tun… TUN! (it knows this one)" : "tun?");
      if (s.at === s.notes.length) ctx.fx({ t: "burst", kind: "steam" });
    } else {
      s.slips++;
      ctx.mistake();
      s.at = Math.floor(s.at / 4) * 4;
      ctx.fx({ t: "sfx", id: ctx.cfg.slip ?? "splash" });
      ctx.fx({ t: "bubble", who: role, text: ctx.pick((ctx.cfg.say?.slips ?? ["That was my elbow.", "There is dumpling on the ceiling.", "I was SURE that was me."]) as string[]) });
    }
  },
  view: (s, role) => ({ at: s.at, total: s.notes.length, notes: s.notes.map((n, i) => (i < s.at || i % 2 === (role === "A" ? 0 : 1) ? n : null)), slips: s.slips }),
  solved: (s) => s.at >= s.notes.length,
};
