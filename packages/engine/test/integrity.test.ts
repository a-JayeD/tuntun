import { describe, expect, it } from "vitest";
import { ACHIEVEMENTS, CHAPTERS, CHAPTER_REGISTRY, JOURNAL, KEEPSAKES } from "@tuntun/content";
import { decide, type Memory } from "@tuntun/testkit";
import { MECHANICS, Reject, createEngine, type GameState, type Role, type StageBeat } from "../src/index";

const engine = createEngine({ chapters: CHAPTERS, mechanics: MECHANICS });
const attempt = (f: () => void) => { try { f(); return null; } catch (e) { if (e instanceof Reject) return e.code; throw e; } };

/** Play with the bots until `stop` says so. Returns every state visited at a decision point. */
function play(chapter: number, seed: number, stop: (s: GameState) => boolean, only?: Role) {
  let s = engine.create({ chapter, seed, difficulty: "adventure" });
  const memory: Memory = {};
  const seen: GameState[] = [];
  for (let i = 0; i < 9000 && s.status === "playing" && !stop(s); i++) {
    seen.push(s);
    const step = decide(engine.project(s, "p1"), engine.project(s, "p2"), memory);
    const tick = (ms: number) => { for (let t = 0; t < ms; t += 250) s = engine.tick(s, 250).state; };
    if (step.kind === "wait") { tick(step.ms); continue; }
    if (only && s.stage && step.role !== only) { tick(1000); continue; }
    attempt(() => {
      if (step.kind === "move") engine.move(s, engine.seatOf(s, step.role), { x: step.x, z: step.z, ry: 0, anim: "run" }, 1500);
      else s = (step.kind === "travel" ? engine.travel(s, engine.seatOf(s, step.role), step.prop) : engine.dispatch(s, engine.seatOf(s, step.role), step.action)).state;
    });
    tick(250);
  }
  return { s, seen };
}
const stageStart = (chapter: number, id: string, seed = 5) => play(chapter, seed, (s) => s.stage?.id === id && s.stage.solvedAt === undefined).s;

describe("cooperation is not optional", () => {
  const stages = CHAPTERS.flatMap((c) => c.beats.filter((b): b is StageBeat => b.type === "stage").map((b) => [c.number, b.id] as const));
  it.each(stages)("chapter %i / %s: neither player can finish it while the other does nothing", (chapter, id) => {
    for (const only of ["A", "B"] as Role[]) {
      let s = stageStart(chapter, id);
      const memory: Memory = {};
      for (let i = 0; i < 400 && s.stage?.id === id && s.stage.solvedAt === undefined; i++) {
        const step = decide(engine.project(s, "p1"), engine.project(s, "p2"), memory);
        if (step.kind !== "wait" && step.role === only) attempt(() => {
          if (step.kind === "move") engine.move(s, engine.seatOf(s, only), { x: step.x, z: step.z, ry: 0, anim: "run" }, 1500);
          else s = (step.kind === "travel" ? engine.travel(s, engine.seatOf(s, only), step.prop) : engine.dispatch(s, engine.seatOf(s, only), step.action)).state;
        });
        s = engine.tick(s, 500).state;
      }
      expect(s.stage?.id).toBe(id);
      expect(s.stage?.solvedAt).toBeUndefined();
    }
  });

  it("cannot skip a stage by sending `continue`, `next` or `skip`", () => {
    const s = stageStart(1, "chime");
    for (const type of ["continue", "next", "skip", "choose", "solve", "complete", "__proto__"]) expect(attempt(() => void engine.dispatch(s, "p1", { type }))).not.toBeNull();
  });
});

describe("keepsakes", () => {
  it("can still be found after the stage is solved, but nothing else can be done there", () => {
    const early = stageStart(1, "flood");
    const memory: Memory = {};
    // Play on without looking for the keepsake, as a pair in a hurry would.
    let s = early;
    for (let i = 0; i < 4000 && s.stage?.solvedAt === undefined; i++) {
      memory.stage = String(s.beat); memory.skipKeepsake = true;
      const step = decide(engine.project(s, "p1"), engine.project(s, "p2"), memory);
      if (step.kind === "act") attempt(() => { s = engine.dispatch(s, engine.seatOf(s, step.role), step.action).state; });
      if (step.kind === "move") engine.move(s, engine.seatOf(s, step.role), { x: step.x, z: step.z, ry: 0, anim: "run" }, 1500);
      s = engine.tick(s, 250).state;
    }
    expect(s.stage?.solvedAt).toBeDefined();
    const k = (CHAPTERS[0].beats[s.beat] as StageBeat).keepsake!, finder = engine.seatOf(s, k.finder), other = finder === "p1" ? "p2" : "p1", spot = k.spots.find((x) => x.id === k.answer)!;
    expect(attempt(() => void engine.dispatch(s, other, { type: "dig", spot: spot.id }))).not.toBeNull();
    expect(attempt(() => void engine.dispatch(s, finder, { type: "hint" }))).toBe("ALREADY_SOLVED");
    for (let i = 0; i < 20; i++) engine.move(s, finder, { x: spot.x, z: spot.z, ry: 0, anim: "run" }, 1500);
    s = engine.dispatch(s, finder, { type: "dig", spot: spot.id }).state;
    expect(engine.project(s, other).keepsakes).toContain(k.id);
    expect(attempt(() => void engine.dispatch(s, finder, { type: "dig", spot: spot.id }))).not.toBeNull();
    expect(engine.dispatch(s, "p1", { type: "continue" }).state.beat).toBe(s.beat + 1);
  });
});

describe("integrity", () => {
  it("starts every chapter on the map, and refuses any other", () => {
    expect(CHAPTER_REGISTRY).toHaveLength(18);
    for (const c of CHAPTER_REGISTRY) { expect(c.status).toBe("playable"); expect(attempt(() => void engine.create({ chapter: c.number, seed: 1, difficulty: "adventure" }))).toBeNull(); }
    for (const n of [0, 19, -1, 1.5, Number.NaN]) expect(attempt(() => void engine.create({ chapter: n, seed: 1, difficulty: "adventure" }))).toBe("CHAPTER_NOT_PLAYABLE");
  });

  it("every journal page, keepsake and achievement a chapter hands out exists, and every one is handed out", () => {
    const pages = CHAPTERS.flatMap((c) => c.beats.flatMap((b) => b.journal ?? [])), kept = CHAPTERS.flatMap((c) => c.beats.flatMap((b) => (b.type === "stage" && b.keepsake ? [[c.number, b.keepsake.id, b.keepsake.spots.some((s) => s.id === b.keepsake!.answer)] as const] : [])));
    expect([...new Set(pages)].sort()).toEqual(JOURNAL.map((j) => j.id).sort());
    expect(kept.map(([n, id]) => `${n} ${id}`).sort()).toEqual(KEEPSAKES.map((k) => `${k.chapter} ${k.id}`).sort()); expect(kept.every(([, , ok]) => ok)).toBe(true);
    const earned = new Set([...CHAPTERS.flatMap((c) => c.achievements.map((a) => a.id)), "equal-weight"]); expect([...earned].sort()).toEqual(ACHIEVEMENTS.map((a) => a.id).sort());
  });

  it("the last choice leads to exactly one of three endings", () => {
    const { s } = play(18, 4, (x) => x.cutscene?.id === "c18-choice" && x.cutscene.line >= 5), endings: Record<string, string[]> = {};
    for (const id of ["rebuild", "destroy", "leave"]) {
      let e = engine.dispatch(engine.dispatch(s, "p1", { type: "choose", option: id }).state, "p2", { type: "choose", option: id }).state; const seen: string[] = [];
      while (e.status === "playing") { seen.push(e.cutscene!.id); e = engine.tick(e, 500).state; e = engine.dispatch(engine.dispatch(e, "p1", { type: "skip" }).state, "p2", { type: "skip" }).state; } endings[id] = seen;
    }
    expect(endings).toEqual({ rebuild: ["c18-rebuild"], destroy: ["c18-destroy"], leave: ["c18-leave"] });
  });

  it("never mutates the state it is given, and survives being saved as JSON", () => {
    const s = stageStart(2, "camp");
    const before = JSON.stringify(s);
    engine.tick(s, 1000);
    attempt(() => void engine.dispatch(s, "p1", { type: "drop" }));
    engine.project(s, "p1");
    expect(JSON.stringify(s)).toBe(before);
    expect(engine.project(JSON.parse(before), "p2")).toEqual(engine.project(s, "p2"));
  });

  it("is deterministic for a seed and different between seeds", () => {
    const a = stageStart(1, "lens", 11), b = stageStart(1, "lens", 11), c = stageStart(1, "lens", 12);
    expect(a.stage!.s).toEqual(b.stage!.s);
    expect(a.stage!.s).not.toEqual(c.stage!.s);
  });

  it("limits how fast anyone can move, whatever their client claims", () => {
    const s = structuredClone(stageStart(1, "flood"));
    const from = { ...s.pos.p1 };
    engine.move(s, "p1", { x: from.x + 500, z: 500, ry: Number.NaN, anim: "run" }, 100);
    expect(Math.hypot(s.pos.p1.x - from.x, s.pos.p1.z - from.z)).toBeLessThan(1.5);
    expect(Number.isFinite(s.pos.p1.ry)).toBe(true);
  });

  it("rejects malformed values instead of storing them", () => {
    const s = stageStart(1, "lens");
    const junk = [Number.NaN, Infinity, -1, 1e9, "7", null, undefined, {}, [], true];
    const seat = engine.seatOf(s, "A");
    for (const v of junk) expect(attempt(() => void engine.dispatch(s, seat, { type: "aim", bearing: v, elevation: v }))).toBe("BAD_ACTION");
  });
});

describe("each player only ever receives their own half", () => {
  /** Secret fields that would hand a player their partner's half of the puzzle. */
  const secrets: [number, string, Role, string[]][] = [
    [1, "chime", "B", ["pattern"]], [1, "flood", "B", ["gauges"]], [1, "power", "A", ["fuses"]], [1, "power", "B", ["targets"]], [1, "stair", "B", ["signs"]], [1, "lens", "A", ["table", "elev", "weights"]], [1, "lens", "B", ["wind", "moon", "tide", "barometer"]],
    [2, "camp", "A", ["guide", "burrow"]], [2, "cave", "A", ["right", "down", "pits", "start"]], [2, "radio", "A", ["rules"]], [2, "radio", "B", ["wires"]],
    [3, "market", "A", ["prices"]], [3, "shift1", "A", ["book", "customers"]], [4, "reel", "A", ["groups", "note"]], [4, "reel", "B", ["table"]],
    [5, "checkin", "A", ["echo", "bell"]], [5, "lift", "A", ["memory"]],
    [6, "launch", "A", ["pages"]], [6, "launch", "B", ["plate", "switches"]], [6, "ascent", "A", ["ahead"]], [6, "ascent", "B", ["drift"]], [6, "voice", "A", ["goal"]], [6, "voice", "B", ["now"]],
    [7, "climb", "A", ["blocks"]], [7, "cat", "A", ["squeaks"]], [7, "cat", "B", ["mood", "left"]], [7, "machine", "B", ["goal"]], [8, "points", "A", ["rusty", "parcel"]], [8, "points", "B", ["signs", "points"]],
    [9, "shards", "A", ["tiles"]], [9, "free", "A", ["calm"]], [9, "free", "B", ["over", "ropes"]], [10, "practice", "A", ["bottles", "heat_now", "stirred"]], [10, "practice", "B", ["look", "stirs", "way", "name"]],
    [11, "jacks", "A", ["lift", "tip"]], [11, "jacks", "B", ["lean", "twist"]], [12, "forks", "A", ["shows", "tilt"]], [12, "forks", "B", ["roads", "sun"]], [14, "maze", "A", ["right", "down", "puffs"]], [14, "maze", "B", ["dizzy", "ways", "mark"]],
    [16, "storm", "A", ["parts"]], [16, "storm", "B", ["hits"]], [17, "photos", "B", ["beasts", "marks", "want", "still"]],
  ];
  it.each(secrets)("chapter %i / %s: role %s never sees %j", (chapter, id, role, keys) => {
    const s = stageStart(chapter, id);
    const view = engine.project(s, engine.seatOf(s, role)).stage!.view;
    for (const k of keys) expect(view).not.toHaveProperty(k);
  });

  it("never sends the raw state, the seed or the random stream", () => {
    for (const c of CHAPTERS) {
      const { seen } = play(c.number, 3, () => false);
      for (const s of seen.filter((_, i) => i % 25 === 0)) for (const seat of ["p1", "p2"] as const) {
        const v = engine.project(s, seat) as any;
        for (const k of ["seed", "rng", "stageState", "lastSeq"]) expect(v).not.toHaveProperty(k);
        if (v.stage) expect(v.stage).not.toHaveProperty("s");
      }
    }
  });
});

describe("puzzles are fair", () => {
  it("the missing hour has exactly one order that fits what the cards say", () => {
    const beat = CHAPTERS[3].beats.find((b) => b.id === "timeline") as StageBeat;
    const order = beat.cfg!.order as string[];
    // Each rule restates one card's text.
    const rules: ((at: (id: string) => number) => boolean)[] = [
      (at) => at("t-gulls") === 0, (at) => at("t-clock") === 7,
      (at) => at("t-hum") < at("t-radio") && at("t-radio") < at("t-walk"),
      (at) => at("t-walk") < at("t-lever"),
      (at) => at("t-kettle") < at("t-grate") && at("t-grate") < at("t-hum"),
      (at) => at("t-hum") === at("t-grate") + 1,
      (at) => at("t-gulls") < at("t-kettle"),
    ];
    const fits: string[][] = [];
    const go = (left: string[], done: string[]) => {
      if (!left.length) { if (rules.every((r) => r((id) => done.indexOf(id)))) fits.push(done); return; }
      for (const x of left) go(left.filter((y) => y !== x), [...done, x]);
    };
    go(order, []);
    expect(fits).toEqual([order]);
  });

  it("every stage has three hints, a joint checkpoint and an objective for both players", () => {
    for (const c of CHAPTERS) for (const b of c.beats) if (b.type === "stage") {
      expect(b.hints.A.length, b.id).toBeGreaterThanOrEqual(3);
      expect(b.hints.B.length, b.id).toBeGreaterThanOrEqual(3);
      expect(b.objective.A).not.toBe("");
      expect(b.objective.B).not.toBe("");
      expect(b.checkpoint.joint).not.toBe("");
    }
  });

  it("everything a player must reach is inside the room", () => {
    for (const c of CHAPTERS) {
      const { seen } = play(c.number, 9, () => false);
      for (const s of seen) if (s.stage) for (const seat of ["p1", "p2"] as const) {
        const v = engine.project(s, seat);
        const room = c.scenes[v.pos[seat].scene];
        for (const p of v.stage!.props) {
          const px = Math.max(-room.w / 2 + 0.3, Math.min(room.w / 2 - 0.3, p.x)), pz = Math.max(-room.d / 2 + 0.3, Math.min(room.d / 2 - 0.3, p.z));
          expect(Math.hypot(p.x - px, p.z - pz), `${c.number}/${s.stage.id}/${p.id}`).toBeLessThan(2);
        }
      }
    }
  });
});
