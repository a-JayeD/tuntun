import { CHAPTERS } from "@tuntun/content";
import { ALPHABET, MARKET_NOTES, STAGES, WOOD, bellCount, runs, type Action, type ClientView, type Role, type StageBeat } from "@tuntun/engine";

/**
 * A pair of bots that play the way two people on a call would: every decision uses only what the two
 * *projected* views contain. (For reading comprehension - which record contradicts which statement -
 * they look the answer up in the chapter script, because bots cannot read.)
 */
export type Step =
  | { role: Role; kind: "act"; action: Action }
  | { role: Role; kind: "move"; x: number; z: number }
  | { role: Role; kind: "travel"; prop: string }
  | { kind: "wait"; ms: number };
export type Memory = Record<string, any>;

const act = (role: Role, type: string, extra: Record<string, unknown> = {}): Step => ({ role, kind: "act", action: { type, ...extra } });
const wait = (ms = 500): Step => ({ kind: "wait", ms });
const posOf = (v: ClientView) => v.pos[v.seat];
const far = (v: ClientView, at: readonly [number, number], reach = 1.9) => Math.hypot(posOf(v).x - at[0], posOf(v).z - at[1]) > reach;
const go = (role: Role, at: readonly [number, number]): Step => ({ role, kind: "move", x: at[0], z: at[1] });

function cfgOf(v: ClientView): any {
  const ch = CHAPTERS.find((c) => c.number === v.chapter)!;
  return (ch.beats[v.beat] as StageBeat).cfg ?? {};
}
function* permutations<T>(xs: T[]): Generator<T[]> {
  if (xs.length <= 1) { yield xs; return; }
  for (let i = 0; i < xs.length; i++) for (const rest of permutations([...xs.slice(0, i), ...xs.slice(i + 1)])) yield [xs[i], ...rest];
}

type Solver = (a: any, b: any, m: Memory, va: ClientView, vb: ClientView, cfg: any) => Step;
const solvers: Record<string, Solver> = {
  chime: (a, b) => (a.phase === "chime" ? act("B", "ring", { note: a.pattern[b.played] }) : a.wound < b.gauge ? act("A", "crank") : act("A", "release")),

  flood: (a, b, m, va, vb, cfg) => {
    if (b.level > 58) m.pumping = true;
    if (b.level < 25 && !b.allClosed) m.pumping = false;
    if (m.pumping || b.allClosed) return far(va, cfg.pump) ? go("A", cfg.pump) : act("A", "pump");
    if (!a.gauges) return go("A", cfg.gauges);
    const safe = a.gauges.filter((g: any) => !g.closed && !g.high);
    if (!safe.length) return wait();
    const v = cfg.valves[safe[0].id];
    return far(vb, v) ? go("B", v) : act("B", "turn", { valve: safe[0].id });
  },

  fuses: (a, b, m) => {
    if (!m.plan) {
      outer: for (const p of permutations<number>([0, 1, 2, 3, 4, 5])) {
        const sums = [0, 1, 2].map((l) => b.fuses[p[l * 2]] + b.fuses[p[l * 2 + 1]]);
        const taps = sums.map((s, l) => a.targets[l] / s);
        if (taps.every((t) => t === 1 || t === 2 || t === 3)) { m.plan = { p, taps }; break outer; }
      }
    }
    const { p, taps } = m.plan;
    const t = taps.findIndex((x: number, i: number) => a.taps[i] !== x);
    if (t >= 0) return act("A", "tap", { line: t, value: taps[t] });
    const f = p.findIndex((x: number, i: number) => b.slots[i] !== x);
    if (f >= 0) return act("B", "place", { fuse: p[f], slot: f });
    return a.main ? act("B", "breaker") : act("A", "main");
  },

  glyphs: (a, b) => {
    if (a.phase === "press") {
      const col = b.columns.find((c: number[]) => a.engraved.every((g: number) => c.includes(g)));
      return act("A", "press", { glyph: col.filter((g: number) => a.engraved.includes(g))[a.pressed.length] });
    }
    const w = b.wheels.findIndex((x: number, i: number) => x !== a.signs[i]);
    return w >= 0 ? act("B", "wheel", { wheel: w, dir: 1 }) : act("B", "open");
  },

  lens: (a, b, m) => {
    const bearing = (b.table[b.tides.indexOf(a.tide)][b.winds.indexOf(a.wind)] + (a.barometer < b.baroRule.below ? b.baroRule.add : 0)) % 360;
    const elevation = b.elev[b.moons.indexOf(a.moon)] + (a.moon === b.moonRule.moon ? b.moonRule.add : 0);
    if (!a.locked) return a.bearing === bearing && a.elevation === elevation ? act("A", "lock") : act("A", "aim", { bearing, elevation });
    const load = b.weights.reduce((n: number, w: number, i: number) => n + (b.on[i] ? w : 0), 0);
    if (a.tilt === 0) return act("B", "clamp");
    const goal = Math.abs(a.tilt) < 8 ? load - a.tilt : a.tilt < 0 ? 8 : 0;
    m.goal = goal;
    const i = b.weights.findIndex((w: number, k: number) => ((goal & w) !== 0) !== b.on[k]);
    return act("B", "weight", { index: i });
  },

  beacon: (a, b) => {
    if (a.phase === "levers") return a.pulled ? act("B", "lever") : act("A", "lever");
    if (a.strobe === "slow") return act("B", "stoke");
    if (a.strobe === "fast") return act("B", "vent");
    void b;
    const near = a.isles.some((i: any) => !i.lit && Math.abs(((a.angle - i.bearing + 540) % 360) - 180) < 20);
    return near ? act("A", "flash") : wait(250);
  },

  camp: (a, b, m, va, vb, cfg) => {
    const inv = va.inv;
    const have = (k: string) => (inv[k] ?? 0) + a.carry.filter((c: string) => c === k).length;
    const has = (r: Record<string, number>) => Object.entries(r).every(([k, n]) => (inv[k] ?? 0) >= n);
    if (!a.fire && has(a.recipes.fire)) return act("B", "craft", { what: "fire" });
    if (!a.still && has(a.recipes.still)) return act("B", "craft", { what: "still" });
    if (!a.shelter && has(a.recipes.shelter)) return act("B", "raise", { holes: [a.lean, (a.lean + 1) % 6, (a.lean + 3) % 6] });
    const scene = posOf(va).scene;
    const travel = (to: string): Step => {
      const direct = va.stage!.props.find((p) => p.goto?.scene === to) ?? va.stage!.props.find((p) => p.goto?.scene === cfg.camp)!;
      return far(va, [direct.x, direct.z]) ? go("A", [direct.x, direct.z]) : { role: "A", kind: "travel", prop: direct.id };
    };
    if (a.fire && inv.food >= 1 && inv.water >= 1) {
      if (!b.ate.B) return act("B", "eat");
      if (!a.ate.A && scene === cfg.camp) return act("A", "eat");
    }
    if (a.crab === "stolen") {
      if (scene !== cfg.burrows.scene) return travel(cfg.burrows.scene);
      const at = cfg.burrows.at[b.burrow];
      return far(va, at) ? go("A", at) : act("A", "burrow", { n: b.burrow });
    }
    const need: Record<string, number> = { food: 0, water: 0 };
    const add = (r: Record<string, number>) => Object.entries(r).forEach(([k, n]) => (need[k] = (need[k] ?? 0) + n));
    if (!a.fire) add(a.recipes.fire);
    if (!a.still) add(a.recipes.still);
    if (!a.shelter) add(a.recipes.shelter);
    need.food += (a.ate.A ? 0 : 1) + (a.ate.B ? 0 : 1);
    need.water += (a.ate.A ? 0 : 1) + (a.ate.B ? 0 : 1);
    const missing = Object.keys(need).filter((k) => need[k] > have(k));
    if (a.carry.length && (a.carry.length >= a.max || !missing.length)) {
      if (scene !== cfg.camp) return travel(cfg.camp);
      return far(va, cfg.stash) ? go("A", cfg.stash) : act("A", "drop");
    }
    if (!missing.length) return scene === cfg.camp ? wait() : travel(cfg.camp);
    if (a.stamina < 12) return wait(1000);
    const bad = /Do not|humming|regret/;
    const good = va.stage!.props.filter((p) => p.act?.type === "gather" && !p.disabled).find((p) => {
      const item = p.kind.replace("node-", "");
      const gives = item === "berry" || item === "mushroom" ? "food" : item === "spring" ? "water" : item;
      if (!missing.includes(gives)) return false;
      if (!["berry", "mushroom", "spring"].includes(item)) return true;
      const entry = b.guide.find((g: any) => g.kind === item && g.look.colour === p.look!.colour && g.look.leaf === p.look!.leaf && g.look.mark === p.look!.mark);
      return entry && !bad.test(entry.note);
    });
    if (good) return far(va, [good.x, good.z]) ? go("A", [good.x, good.z]) : { role: "A", kind: "act", action: good.act! };
    // Nothing useful here: look in the other place.
    m.next = scene === "isl_forest" ? "isl_beach" : scene === "isl_beach" ? "isl_forest" : (m.next ?? "isl_beach");
    return travel(m.next);
  },

  ravine: (a, b) => {
    const C = a.crossing ? a : b, X: Role = a.crossing ? "A" : "B", H = a.crossing ? b : a, Y: Role = a.crossing ? "B" : "A";
    if (H.dangling) return act(Y, "haul");
    if (H.gust) return C.bracing ? wait() : act(X, "brace", { on: true });
    if (C.bracing) return act(X, "brace", { on: false });
    if (H.tension < 50) return act(Y, "tension", { dir: 1 });
    if (H.tension > 82) return act(Y, "tension", { dir: -1 });
    const next = C.step + 1;
    if (C.rotten.includes(next) && !C.boards.includes(next)) return act(Y, "board", { plank: next });
    return act(X, "step");
  },

  cave: (a, b, m) => {
    // The navigator keeps a finger on the map; a painting or the exit corrects it after a fall.
    m.block ??= {};
    if (m.step && a.moves > m.moves) m.at += m.step * (a.moves - m.moves); // counted from what happened, not from what was asked for
    m.moves = a.moves; m.step = 0;
    if (a.moves === 0) m.at = b.start;
    if (m.dunks !== undefined && a.dunks > m.dunks) m.at = a.home ? b.start : Number(Object.entries(b.paint).find(([, p]) => p === a.here)![0]);
    m.dunks = a.dunks;
    const D: Record<string, number> = { n: -b.w, s: b.w, w: -1, e: 1 };
    const goals = b.parts.filter((p: any) => !p.got).map((p: any) => p.cell);
    if (!goals.length) goals.push(b.start);
    for (const e of a.exits) if (!e.open) m.block[`${m.at}${e.dir}`] = true;
    const edge = (c: number, dir: string) => {
      const t = c + D[dir];
      if (t < 0 || t >= b.w * b.h || ((dir === "w" || dir === "e") && Math.floor(t / b.w) !== Math.floor(c / b.w))) return -1;
      const lo = Math.min(c, t);
      const open = dir === "w" || dir === "e" ? b.right[lo] : b.down[lo];
      return open === false || m.block[`${c}${dir}`] || b.pits.includes(t) ? -1 : t;
    };
    const prev: Record<number, [number, string]> = {};
    const seen = new Set([m.at]);
    const q = [m.at];
    let hit = -1;
    while (q.length && hit < 0) {
      const c = q.shift()!;
      if (goals.includes(c) && c !== m.at) { hit = c; break; }
      for (const dir of ["n", "s", "e", "w"]) { const t = edge(c, dir); if (t >= 0 && !seen.has(t)) { seen.add(t); prev[t] = [c, dir]; q.push(t); } }
    }
    if (hit < 0) throw new Error("cave: no route on the map");
    let dir = "";
    for (let c = hit; c !== m.at; c = prev[c][0]) dir = prev[c][1];
    const exit = a.exits.find((e: any) => e.dir === dir);
    if (!exit.open) { m.block[`${m.at}${dir}`] = true; return wait(100); }
    if (exit.gate && !exit.gateOpen) return act("B", "gate", { sym: exit.gate });
    m.step = D[dir];
    return act("A", "move", { dir });
  },

  radio: (a, b) => {
    const w = a.wires as { colour: string; stripe: boolean; thick: boolean }[];
    const n = (f: (x: any) => boolean) => w.filter(f).length;
    const tests: [RegExp, () => boolean][] = [
      [/more copper/, () => n((x) => x.colour === "copper") > n((x) => x.colour === "blue")], [/no red/, () => n((x) => x.colour === "red") === 0], [/last wire is striped/, () => w[5].stripe],
      [/two or more wires are striped/, () => n((x) => x.stripe) >= 2], [/first wire is thick/, () => w[0].thick], [/exactly one white/, () => n((x) => x.colour === "white") === 1],
    ];
    const picks: [RegExp, () => number][] = [
      [/first striped/, () => w.findIndex((x) => x.stripe)], [/last wire without/, () => w.map((x) => !x.stripe).lastIndexOf(true)], [/first thick/, () => w.findIndex((x) => x.thick)], [/last thin/, () => w.map((x) => !x.thick).lastIndexOf(true)],
      [/first wire/, () => 0], [/last wire/, () => 5], [/second/, () => 1], [/third/, () => 2],
    ];
    for (const [i, r] of b.rules.entries()) {
      const text = tests.find(([re]) => re.test(r.first))![1]() ? r.pick : r.otherwise;
      const wire = picks.find(([re]) => re.test(text))![1]();
      if (a.set[i] !== wire) return act("A", "connect", { terminal: i, wire });
    }
    return a.needle === 0 ? act("B", "power") : act("B", "volt", { value: b.volt - a.needle });
  },

  tower: (a, b) => {
    if (a.strikeIn !== null && b.breaker) return act("B", "breaker");
    if (a.strikeIn === null && !b.breaker) return act("B", "breaker");
    if (Math.abs(b.needle) > 5) return act("A", "turn", { by: Math.max(-30, Math.min(30, Math.round(-b.needle))) });
    if (Math.abs(a.hum) > 3) return act("B", "power", { value: Math.max(0, Math.min(100, Math.round(b.power - a.hum))) });
    return wait();
  },

  market: (a, b, _m, va, vb, cfg) => {
    const ing = Object.keys(b.list).find((k) => b.have[k] < b.list[k]); if (!ing) return wait(); // everything is bought; the last receipt is on its way
    const st = cfg.stalls.find((s: any) => s.ing === ing);
    const front = [st.at[0], st.at[1] + 1.3] as const;
    if (far(va, front, 0.7)) return go("A", front);
    if (far(vb, front, 0.7)) return go("B", front);
    const ok = a.units.map((u: any, i: number) => ({ i, sold: u.sold, bad: MARKET_NOTES.bad.includes(u.note), price: b.prices[i].price })).filter((u: any) => !u.sold && !u.bad).sort((x: any, y: any) => x.price - y.price);
    return a.point?.ing === ing && a.point.unit === ok[0].i ? act("B", "buy") : act("A", "point", { stall: a.at, unit: ok[0].i });
  },

  service: (a, b, _m, va, vb, cfg) => {
    const waiting = b.customers.find((c: any) => c.status === "waiting");
    if (waiting) return far(vb, cfg.tables[waiting.table]) ? go("B", cfg.tables[waiting.table]) : act("B", "greet", { customer: waiting.id });
    const wants = (c: any) => {
      if (c.order.name.includes("dry")) return { ings: ["bread", "butter"].every((i) => i in b.stock) ? ["bread", "butter"] : b.book[0].ings, entry: b.book.find((x: any) => x.name === "Storm Toast") ?? b.book[0] };
      const entry = b.book.find((x: any) => x.name === c.order.name);
      const sp = c.order.special;
      return { entry, ings: sp?.kind === "no" ? entry.ings.filter((i: string) => i !== sp.ing) : sp?.kind === "extra" ? [...entry.ings, sp.ing] : entry.ings };
    };
    const eq = (x: string[], y: string[]) => [...x].sort().join() === [...y].sort().join();
    const orders = b.customers.filter((c: any) => c.status === "ordered").map((c: any) => ({ c, ...wants(c) }));
    for (const o of orders) {
      const p = b.pass.find((x: any) => !x.burnt && eq(x.ings, o.ings));
      if (p) return far(vb, cfg.tables[o.c.table]) ? go("B", cfg.tables[o.c.table]) : act("B", "serve", { customer: o.c.id, plate: p.id });
    }
    const stale = b.pass.find((x: any) => x.burnt || !orders.some((o: any) => eq(o.ings, x.ings)));
    if (stale) return act("B", "bin", { plate: stale.id });
    for (const [i, st] of a.stations.entries()) {
      if (!st.ings) continue;
      const o = orders.find((x: any) => eq(x.ings, st.ings));
      const until = o ? STAGES.indexOf(o.entry.until) : 1;
      if (st.stage >= until) return act("A", "plate", { station: i });
    }
    const idx = { pot: 0, pan: 1, oven: 2 } as Record<string, number>;
    const todo = orders.find((o: any) => !a.stations.some((s: any) => s.ings && eq(s.ings, o.ings)) && !a.stations[idx[o.entry.station]].ings);
    if (!todo) return wait(1000);
    const extra = a.board.find((i: string) => !todo.ings.includes(i));
    if (extra) return act("A", "clear");
    const next = todo.ings.find((i: string) => !a.board.includes(i));
    if (!next) return act("A", "cook", { station: idx[todo.entry.station] });
    return a.stock[next] > 0 ? act("A", "add", { ing: next }) : b.coins >= 2 ? act("B", "restock", { ing: next }) : wait(1000);
  },

  goat: (a, _b, m, va, vb, cfg) => {
    const g = a.goat, w = cfg.room.w / 2 - 0.4, d = cfg.room.d / 2 - 0.4;
    const cl = (x: number, z: number): [number, number] => [Math.max(-w, Math.min(w, x)), Math.max(-d, Math.min(d, z))];
    m.turn = !m.turn;
    if (a.phase === "loose") {
      // Come from opposite sides of the goat, along its line to the nearest wall.
      const side = m.turn ? 1 : -1;
      return go(m.turn ? "A" : "B", cl(g.x + side * 1.5, g.z + side * 0.4));
    }
    if (a.holding !== "me") return far(va, cfg.door) ? go("A", cfg.door) : act("A", "hold", { on: true });
    const vx = g.x - cfg.door[0], vz = g.z - cfg.door[1], l = Math.hypot(vx, vz) || 1;
    const behind = cl(g.x + (vx / l) * 1.7, g.z + (vz / l) * 1.7);
    const p = posOf(vb);
    // Walk round it, not through it.
    const ahead = (p.x - g.x) * vx + (p.z - g.z) * vz < 0;
    if (ahead && Math.hypot(p.x - g.x, p.z - g.z) < 5) return m.turn ? go("B", cl(g.x - (vz / l) * 3.9, g.z + (vx / l) * 3.9)) : wait(250);
    return m.turn ? go("B", behind) : wait(250);
  },

  torn: (a, b, _m, _va, _vb, cfg) => {
    if (a.phase === "word") return act("A", "word", { text: a.lines.map((l: any) => l.text[0]).join("") });
    const i = a.lines.findIndex((l: any) => !l.done);
    if (a.mine === null) return act("A", "pick", { index: i });
    return act("B", "pick", { index: b.lines.findIndex((l: any) => l.text === cfg.pairs[a.mine].right) });
  },

  twotone: (a, b) => ((a.notes[a.at] ?? b.notes[b.at]) === 0 ? act("A", "tap") : act("B", "tap")),

  evidence: (a, b, _m, va, _vb, cfg) => {
    for (const o of a.objects) {
      const c = cfg.objects.find((x: any) => x.id === o.id);
      if (!o.seen) return far(va, c.at) ? go("A", c.at) : act("A", "inspect", { object: o.id });
      if (!o.photo) return act("A", "photo", { object: o.id });
      if (b.photos.find((p: any) => p.id === o.id).card !== c.card) return act("B", "file", { photo: o.id, card: c.card });
    }
    return a.sealed.A ? act("B", "seal") : act("A", "seal");
  },

  contradict: (a, b, _m, va, _vb, cfg) => {
    const shut = b.drawers.find((d: any) => !d.open);
    if (shut) return act("B", "drawer", { name: shut.name });
    for (const w of cfg.witnesses) for (const q of w.questions) if (!a.notes.some((n: any) => n.id === q.id)) return far(va, w.at) ? go("A", w.at) : act("A", "ask", { witness: w.id, question: q.id });
    const p = cfg.pairs.find((x: any) => !a.notes.find((n: any) => n.id === x.statement).used);
    return a.mine ? act("B", "present", { id: p.record }) : act("A", "present", { id: p.statement });
  },

  timeline: (a, b, _m, _va, _vb, cfg) => {
    for (const [role, v] of [["A", a], ["B", b]] as const) for (const c of v.mine) if (c.slot !== cfg.order.indexOf(c.id)) return act(role, "place", { card: c.id, slot: cfg.order.indexOf(c.id) });
    return a.ready ? act("B", "ready") : act("A", "ready");
  },

  reel: (a, b) => (a.wheel !== b.note.a - b.note.b ? act("A", "wheel", { value: b.note.a - b.note.b }) : act("B", "word", { text: b.groups.map((g: string) => a.table.find((t: any) => t.code === g).letter).join("") })),

  theory: (a, b, _m, _va, _vb, cfg) => {
    for (const [role, v] of [["A", a], ["B", b]] as const) for (const q of v.questions) { const ans = cfg.questions.find((x: any) => x.id === q.id).answer; if (q.mine !== ans) return act(role, "think", { question: q.id, option: ans }); }
    return a.locked ? act("B", "lock") : act("A", "lock");
  },

  clockwork: (a, b, m) => {
    if (a.phase === "hold") return !a.held ? act("A", "key", { on: true }) : !b.held ? act("B", "key", { on: true }) : wait();
    // Worked out afresh from the dials each time, so a pull that did not register is simply made again.
    const dials = [a.dials[0], a.dials[1], b.dials[2]], target = [b.target[0], b.target[1], a.target[2]], plates = [b.plates[0], b.plates[1], a.plates[2], a.plates[3]], key = dials.join();
    if (m.key !== key) {
      let best: number[] | null = null; const size = (n: number[]) => n.reduce((s, x) => s + Math.abs(x), 0);
      for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) for (let k = -6; k <= 6; k++) for (let l = -6; l <= 6; l++) {
        const n = [i, j, k, l];
        if ((!best || size(n) < size(best)) && target.every((t, d) => (((dials[d] + n.reduce((s, c, p) => s + c * plates[p][d], 0) - t) % 12) + 12) % 12 === 0)) best = n;
      }
      if (!best) throw new Error("clockwork: unsolvable");
      m.key = key; m.plan = best;
    }
    const l = m.plan.findIndex((x: number) => x !== 0);
    return act(l < 2 ? "A" : "B", "pull", { lever: l, dir: Math.sign(m.plan[l]) });
  },

  checkin: (a, b, _m, _va, _vb, cfg) => {
    if (a.phase === "form") return act("A", "write", { option: cfg.fields.find((f: any) => f.echo === b.echo).answer });
    const n = bellCount({ hour: ["morning", "afternoon", "evening"].indexOf(b.bell.hour), guests: b.bell.guests, lift: b.bell.lift });
    return b.rung < n ? act("B", "ring") : act("B", "wait");
  },

  thennow: (a, b) => {
    const now = a.present ? a : b, past = a.present ? b : a, N: Role = a.present ? "A" : "B", P: Role = a.present ? "B" : "A";
    const ids = [...now.shelf, ...now.tray].filter(Boolean).map((c: any) => c.id);
    const ghost = past.shelf.findIndex((c: any) => c && !ids.includes(c.id));
    if (ghost >= 0) return act(P, "call", { slot: ghost });
    const home = (id: number) => past.shelf.findIndex((c: any) => c?.id === id);
    for (let i = 0; i < 9; i++) if (now.shelf[i] && home(now.shelf[i].id) !== i) return act(N, "swap", { from: i, to: home(now.shelf[i].id) });
    if (now.tray.length) return act(N, "put", { tray: 0, slot: home(now.tray[0].id) });
    return now.ready ? act(P, "remember") : act(N, "remember");
  },

  lift: (a, b, m, _va, _vb, cfg) => {
    const want = cfg.rooms.find((r: any) => r.memory === b.memory);
    if (a.room && a.room[0] === want.now[0]) return act("B", "release");
    m.n = ((m.n ?? -1) + 1) % a.floors;
    return act("A", "press", { button: m.n });
  },

  waltz: (a, b) => {
    const M = ["left", "right", "turn", "bow"];
    return a.chosen === null ? act("A", "step", { move: M.indexOf(b.partnerMoves[0]) }) : act("B", "step", { move: M.indexOf(a.partnerMoves[0]) });
  },

  letters: (a, b, _m, va, vb, cfg) => {
    const L = cfg.letters[a.idx];
    const obj = cfg.objects.find((o: any) => o.id === L.object), gh = cfg.ghosts.find((g: any) => g.id === L.ghost);
    if (a.carrying !== obj.label) return far(va, obj.at) ? go("A", obj.at) : act("A", "take", { object: obj.id });
    if (!a.offered) return far(va, cfg.desk) ? go("A", cfg.desk) : act("A", "offer");
    void b;
    return far(vb, gh.at) ? go("B", gh.at) : act("B", "call", { ghost: gh.id });
  },

  heart: (a, b, m) => {
    if (a.phase === "pulse") return a.lastByMe ? act("B", "beat") : act("A", "beat");
    const cols = a.cols * 2;
    if (!m.plan) {
      const bits: number[] = [];
      for (const t of [...a.tiles, ...b.tiles]) bits[t.id] = t.bits;
      const turn = (x: number, n: number) => { for (let i = 0; i < n; i++) x = ((x << 1) | (x >> 3)) & 15; return x; };
      const dirs = [[1, 4, 0, -1], [2, 8, 1, 0], [4, 1, 0, 1], [8, 2, -1, 0]];
      const out = b.edge * cols + cols - 1;
      const walk = (i: number, from: number, used: Map<number, number>): Map<number, number> | null => {
        for (let n = 0; n < 4; n++) {
          const x = turn(bits[i], n);
          if (!(x & from)) continue;
          if (i === out && x & 2) return new Map(used).set(i, n);
          for (const [bit, back, dc, dr] of dirs) {
            const c = (i % cols) + dc, r = Math.floor(i / cols) + dr, j = r * cols + c;
            if (bit === from || !(x & bit) || c < 0 || c >= cols || r < 0 || r >= a.rows || used.has(j)) continue;
            const res = walk(j, back, new Map(used).set(i, n));
            if (res) return res;
          }
        }
        return null;
      };
      const plan = walk(a.edge * cols, 8, new Map());
      if (!plan) throw new Error("heart: unsolvable");
      m.plan = [...plan.entries()].map(([i, n]) => [i, turn(bits[i], n)]);
    }
    const now = (i: number) => [...a.tiles, ...b.tiles].find((t: any) => t.id === i).bits, left = m.plan.find(([i, want]: [number, number]) => now(i) !== want);
    if (!left) return wait(200);
    const tile = left[0];
    return act(tile % cols < a.cols ? "A" : "B", "rotate", { tile });
  },

  launch: (a, b) => {
    if (a.phase === "go") return a.pressed ? act("B", "go") : act("A", "go");
    const next = b.pages.find((p: any) => p.plate === a.plate).steps[a.at];
    return act("A", "flip", { switch: a.switches.findIndex((x: any) => x.shape === next.shape && x.tint === next.tint) });
  },
  pilot: (a, b) => {
    if (!a.ready) return act("A", "go");
    if (!b.ready) return act("B", "go");
    const next = b.ahead[0] as boolean[] | null; if (!next) return wait(250);
    const end = (l: number) => Math.max(0, Math.min(a.lanes - 1, l + a.drift)), good = [0, 1, 2, 3, 4].filter((l) => !next[end(l)]).sort((x, y) => Math.abs(x - a.lane) - Math.abs(y - a.lane));
    if (!good.length) return b.charge >= 1 ? act("B", "clear", { ahead: 1, lane: next.indexOf(true) }) : wait(250);
    if (good[0] !== a.lane) return act("A", "steer", { dir: Math.sign(good[0] - a.lane) });
    const wall = b.ahead.findIndex((r: boolean[] | null) => r?.every(Boolean)); return wall > 0 && b.charge >= 2 ? act("B", "clear", { ahead: wall + 1, lane: a.lane }) : wait(250);
  },
  juggle: (a, b, m) => {
    if (!a.ready) return act("A", "go");
    if (!b.ready) return act("B", "go");
    const all = [...a.theirs.map((x: any) => ({ ...x, r: "B" })), ...b.theirs.map((x: any) => ({ ...x, r: "A" }))].filter((x) => x.level < 72).sort((x, y) => x.level - (x.surge ? 15 : 0) - y.level + (y.surge ? 15 : 0));
    const t = all.find((x) => m.last !== x.r) ?? all[0]; m.last = undefined; if (!t || t.level > 72) return wait(250);
    m.last = t.r; m.idle = !m.idle; return m.idle ? act(t.r as Role, "tend", { which: t.id }) : wait(400);
  },
  signal: (a, b) => {
    for (const k of ["tall", "wide", "shift"] as const) if (a.now[k] !== b.goal[k]) return act(k === "wide" ? "B" : "A", "knob", { which: k, dir: k === "shift" ? 1 : Math.sign(b.goal[k] - a.now[k]) });
    return act("B", "lock");
  },
  stack: (a, b, m) => {
    const free = b.blocks.filter((x: any) => !b.gaps.some((g: any) => g.done && g.pile.includes(x.id))), open = a.gaps.map((g: any, i: number) => ({ ...g, i })).filter((g: any) => !g.done), key = JSON.stringify([open.map((g: any) => g.i), b.blocks.length]);
    if (m.key !== key) {
      const solve = (left: any[], gs: any[]): any[] | null => { if (!gs.length) return []; for (let mask = 1; mask < 1 << left.length; mask++) { const p = left.filter((_, i) => mask & (1 << i)); if (p.length > 4 || p.reduce((n, x) => n + x.h, 0) !== gs[0].need || !p.some((x) => x.flat)) continue; const rest = solve(left.filter((x) => !p.includes(x)), gs.slice(1)); if (rest) return [{ gap: gs[0].i, ids: [...p].sort((x, y) => Number(y.flat) - Number(x.flat)).map((x) => x.id) }, ...rest]; } return null; };
      m.plan = solve(free, open); m.key = key; if (!m.plan) throw new Error("stack: unsolvable");
    }
    const { gap, ids } = m.plan[0], pile = b.gaps[gap].pile as number[];
    if (pile.some((x, i) => ids[i] !== x)) return act("B", "take", { gap });
    return pile.length < ids.length ? act("B", "put", { block: ids[pile.length], gap }) : act("A", "climb", { gap });
  },
  sneak: (a, b) => {
    if (a.mood !== "calm") return a.ready <= 0 ? act("A", "distract") : wait(250);
    if (a.left < 900) return wait(250);
    return act("B", b.squeaks.includes(b.at + 1) ? "hop" : "step");
  },
  bloom: (a, b, m) => {
    // Try things and remember what each note did, exactly as two people would.
    for (const [r, me, them] of [["A", a, b], ["B", b, a]] as const) {
      if (them.mine) continue; const seen = them.open as boolean[], M = (m[r] ??= { masks: {}, last: null });
      if (M.last) { const mask = seen.reduce((x: number, v: boolean, i: number) => (v !== M.last.was[i] ? x | (1 << i) : x), 0); if (mask) { M.masks[M.last.note] = mask; M.last = null; } else if ((M.idle = (M.idle ?? 0) + 1) % 6) return wait(150); else return act(r, "sing", { note: M.last.note }); } // nothing happened: whoever it was had not reached the switches yet
      const unknownNote = Array.from({ length: me.notes }, (_, i) => i).find((i) => M.masks[i] === undefined), shut = seen.reduce((x: number, v: boolean, i: number) => (v ? x : x | (1 << i)), 0); let note = unknownNote;
      if (note === undefined) for (let p = 1; p < 1 << me.notes; p++) { let x = 0; for (let i = 0; i < me.notes; i++) if (p & (1 << i)) x ^= M.masks[i]; if (x === shut) { note = Array.from({ length: me.notes }, (_, i) => i).find((i) => p & (1 << i)); break; } }
      if (note === undefined) throw new Error("bloom: unsolvable"); M.last = { note, was: [...seen] }; return act(r, "sing", { note });
    }
    return wait(100);
  },
  blueprint: (a, b) => { const i = a.goal.findIndex((g: any, k: number) => b.slots[k]?.part !== g.part || b.slots[k]?.rot !== g.rot); return i < 0 ? act("A", "test") : act("B", "fit", { slot: i, part: a.goal[i].part, rot: a.goal[i].rot }); },
  echo: (a, b) => (!a.heard ? act("A", "listen") : act("B", "key", { key: b.chart.indexOf(a.chart[a.seq[b.at]]) })),

  rails: (a, b) => {
    const want = a.signs.indexOf(b.parcel) + 7; if (runs(a.points, b.rusty) + 7 === want) return act("B", "send");
    const path: [number, number][] = []; for (let n = want; n > 0; n = Math.floor((n - 1) / 2)) path.unshift([Math.floor((n - 1) / 2), n % 2 ? 0 : 1]);
    return act("A", "throw", { point: path.find(([p, side]) => (a.points[p] ^ (b.rusty.includes(p) ? 1 : 0)) !== side)![0] });
  },
  match: (a, b, _m, _va, _vb, cfg) => { const t = cfg.things.find((x: any) => !a.cards.find((c: any) => c.id === x.id).done); void b; return a.mine === t.id ? act("B", "offer", { id: cfg.pairs[t.id] }) : act("A", "offer", { id: t.id }); },
  mosaic: (_a, b) => { const i = b.tiles.findIndex((t: any, k: number) => t.piece !== k); if (i >= 0) return act("B", "trade", { from: i, to: b.tiles[i].piece }); const r = b.tiles.findIndex((t: any) => t.rot); return r >= 0 ? act("B", "spin", { tile: r }) : act("A", "agree"); },
  untangle: (a, b, m) => { if (m.breath) { m.breath--; return wait(500); } if (b.calm < 62) { m.breath = 2; return act("A", "hum"); } const top = a.ropes.find((r: any) => !r.cut && !a.over.some(([, y]: [number, number]) => y === r.tint)); return act("B", "cut", { tag: top.tag }); },
  brew: (a, b) => {
    if (a.put) { const n = b.stirred[a.way]; return n < a.stirs ? act("B", "stir", { way: a.way }) : act("A", "taste"); }
    if (b.heat !== a.heat) return act("A", "fire", { dir: Math.sign(a.heat - b.heat) });
    return act("B", "add", { bottle: b.bottles.findIndex((x: any) => x.tint === a.look.tint && x.shape === a.look.shape && x.does === a.look.does) });
  },
  level: (a, b) => { const off = [b.lift + a.lean + b.tip + a.twist, b.lift - a.lean + b.tip - a.twist, b.lift + a.lean - b.tip - a.twist, b.lift - a.lean - b.tip + a.twist].map((x) => x / 4), i = off.findIndex((x) => x !== 0); return act(i === 0 || i === 3 ? "A" : "B", "jack", { corner: i, dir: -Math.sign(off[i]) }); },
  forks: (a, b) => { const d = (((a.sun - b.tilt) % 8) + 8) % 8; return d ? act("B", "tilt", { dir: d > 4 ? -1 : 1 }) : act("A", "take", { road: a.roads.findIndex((r: any) => r.id === b.shows.id) }); },
  labyrinth: (a, b, m) => {
    const D: Record<string, number> = { n: -WOOD, s: WOOD, w: -1, e: 1 }, back: Record<string, string> = { n: "s", s: "n", w: "e", e: "w" };
    if (a.moves === 0) m.at = b.start; if (m.want !== undefined && a.moves > m.moves) m.at = m.want; m.moves = a.moves; m.want = undefined; (m.maps ??= {})[+b.night] = { right: b.right, down: b.down };
    if (!m.maps[1 - +b.night]) return act("B", "light");
    const pass = (k: number, c: number, dir: string) => { const t = c + D[dir]; if (t < 0 || t >= WOOD * WOOD || ((dir === "e" || dir === "w") && Math.floor(t / WOOD) !== Math.floor(c / WOOD))) return -1; const lo = Math.min(c, t); return (dir === "e" || dir === "w" ? m.maps[k].right[lo] : m.maps[k].down[lo]) ? t : -1; };
    const from = `${m.at},${+b.night}`, prev: Record<string, [string, string]> = {}, seen = new Set([from]), q = [from]; let hit = "";
    while (q.length && !hit) { const x = q.shift()!, [c, k] = x.split(",").map(Number); if (c === b.goal) { hit = x; break; } const go = (y: string, how: string) => { if (!seen.has(y)) { seen.add(y); prev[y] = [x, how]; q.push(y); } }; for (const dir of ["n", "e", "s", "w"]) { const t = pass(k, c, dir); if (t >= 0) go(`${t},${k}`, dir); } go(`${c},${1 - k}`, "light"); }
    if (!hit) throw new Error("labyrinth: unsolvable"); let how = ""; for (let x = hit; x !== from; x = prev[x][0]) how = prev[x][1];
    if (how === "light") return act("B", "light"); m.want = m.at + D[how]; return act("A", "walk", { dir: a.dizzy ? back[how] : how });
  },
  defend: (a, b) => {
    const need = a.hits.map((h: number, i: number) => h - b.parts[i]), worst = need.indexOf(Math.max(...need));
    if (need[worst] > 0 && b.crews > 0 && (need[worst] > 10 || a.helped)) return act("B", "mend", { part: worst });
    if (!a.helped) return act("A", "call", { part: worst });
    if (b.crews > 0) return act("B", "mend", { part: b.parts.indexOf(Math.min(...b.parts)) });
    return act("A", "brace");
  },
  photo: (a, b, m) => {
    const w = a.beasts.find((x: any) => x.id === a.want.id); m.cam ??= { x: 3, y: 1 };
    // The one with the camera says where it points by what stands around it; the edges settle the rest.
    const mark = b.seen.find((o: any) => o.kind === "mark"); if (mark) { const at = a.marks.find((k: any) => k.id === mark.id); m.cam = { x: at.x - mark.x, y: at.y - mark.y }; }
    const dx = Math.sign(w.x - m.cam.x), dy = Math.sign(w.y - m.cam.y);
    if (dx || dy) { m.cam = { x: m.cam.x + dx, y: m.cam.y + dy }; return act("B", "aim", { dx, dy }); }
    if (a.still < 1200) return a.ready <= 0 ? act("A", "whistle") : wait(300);
    return act("B", "snap");
  },
  recall: (a, b, _m, _va, _vb, cfg) => { const f = a.finder ? a : b, clue = a.finder ? b.clue : a.clue, id = cfg.memories.find((x: any) => x.clue === clue).id; void f; return act(a.finder ? "A" : "B", "light", { id }); },
};
void ALPHABET;

/** Decide the next thing the pair would do, given both players' views. */
export function decide(v1: ClientView, v2: ClientView, memory: Memory): Step {
  const va = v1.role === "A" ? v1 : v2, vb = v1.role === "A" ? v2 : v1;
  if (v1.cutscene) {
    if (v1.cutscene.choice) {
      const id = v1.cutscene.choice.options[0].id;
      return act(v1.cutscene.choice.mine ? v2.role : v1.role, "choose", { option: id });
    }
    return memory.waited === `${v1.cutscene.id}${v1.cutscene.index}` ? act(v1.role, "next", { line: v1.cutscene.index }) : ((memory.waited = `${v1.cutscene.id}${v1.cutscene.index}`), wait(400));
  }
  const st = v1.stage!;
  if (st.solved) return act("A", "continue");
  if (memory.stage !== `${v1.beat}`) { for (const k of Object.keys(memory)) delete memory[k]; memory.stage = `${v1.beat}`; }
  // Take the optional keepsake first; the clue is on the partner's side.
  const chapter = CHAPTERS.find((c) => c.number === v1.chapter)!;
  const keep = (chapter.beats[v1.beat] as StageBeat).keepsake;
  if (keep && !v1.keepsakes.includes(keep.id) && !memory.skipKeepsake) {
    const mine = keep.finder === "A" ? va : vb;
    const spot = keep.spots.find((s) => s.id === keep.answer)!;
    if (mine.stage!.props.some((p) => p.id === `spot-${spot.id}`) && posOf(mine).scene === chapter.beats[v1.beat].scene[keep.finder as never]) return far(mine, [spot.x, spot.z]) ? go(keep.finder, [spot.x, spot.z]) : act(keep.finder, "dig", { spot: spot.id });
  }
  return solvers[st.kind](va.stage!.view, vb.stage!.view, memory, va, vb, cfgOf(v1));
}
