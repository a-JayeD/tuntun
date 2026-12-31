import {
  Reject, other, otherSeat,
  type Action, type Beat, type ChapterDef, type ClientView, type Ctx, type CutsceneBeat, type Difficulty, type Fx, type GameState,
  type Mechanic, type Position, type Prop, type Role, type Seat, type StageBeat,
} from "./types";
import { clamp, nextRandom } from "./util";

export const EASE: Record<Difficulty, number> = { casual: 1.6, adventure: 1, challenge: 0.72 };
export const HINT_DELAY: Record<Difficulty, number> = { casual: 25_000, adventure: 60_000, challenge: 150_000 };
const MIN_LINE_MS = 350;
/** Fastest a character may cover ground, in metres per second (a run is 5.2). */
export const MAX_SPEED = 7;
/** How close, in metres, a player must stand to use something. */
export const REACH = 2.2;
const dist = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

export interface EngineOptions { chapters: ChapterDef[]; mechanics: Mechanic[] }
export interface Result { state: GameState; fx: Fx[]; stageCompleted?: string; chapterCompleted?: boolean; beatChanged?: boolean }

export function createEngine({ chapters, mechanics }: EngineOptions) {
  const byNumber = new Map(chapters.map((c) => [c.number, c]));
  const byKind = new Map(mechanics.map((m) => [m.kind, m]));

  const chapterOf = (s: GameState) => {
    const c = byNumber.get(s.chapter);
    if (!c) throw new Reject("NO_CHAPTER");
    return c;
  };
  const beatOf = (s: GameState): Beat => chapterOf(s).beats[s.beat];
  const mechanicOf = (kind: string) => {
    const m = byKind.get(kind);
    if (!m) throw new Error(`No mechanic ${kind}`);
    return m;
  };
  const seatOf = (s: GameState, r: Role): Seat => (s.roles.p1 === r ? "p1" : "p2");

  function ctxFor(s: GameState, beat: StageBeat, fx: Fx[]): Ctx {
    const rand = () => {
      const [v, next] = nextRandom(s.rng);
      s.rng = next;
      return v;
    };
    const ctx: Ctx = {
      cfg: beat.cfg ?? {},
      difficulty: s.difficulty,
      gt: s.gt,
      inv: s.inv,
      flags: s.flags,
      pos: { A: s.pos[seatOf(s, "A")], B: s.pos[seatOf(s, "B")] },
      ease: EASE[s.difficulty],
      rand,
      int: (min, max) => min + Math.floor(rand() * (max - min + 1)),
      pick: (xs) => xs[Math.floor(rand() * xs.length)],
      shuffle: (xs) => {
        const a = [...xs];
        for (let i = a.length - 1; i > 0; i--) {
          const j = Math.floor(rand() * (i + 1));
          [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
      },
      contribute: (role, key) => {
        const list = s.stage!.contrib[role];
        if (!list.includes(key)) {
          list.push(key);
          s.tally[seatOf(s, role)].contributions++;
        }
      },
      mistake: () => {
        s.stage!.mistakes++;
        s.mistakes++;
      },
      fx: (f) => void fx.push(f),
      tuntun: (mood, text, ms = 6000) => {
        s.tuntun = { ...s.tuntun, mood, until: s.gt + ms };
        if (text) fx.push({ t: "bubble", who: "tuntun", text });
      },
      place: (role, x, z, scene) => {
        const p = s.pos[seatOf(s, role)];
        p.x = x;
        p.z = z;
        if (scene) p.scene = scene;
      },
    };
    return ctx;
  }

  function enterBeat(s: GameState, fx: Fx[]) {
    const ch = chapterOf(s);
    for (let b = ch.beats[s.beat]; b?.type === "cutscene" && b.when && s.flags[b.when.flag] !== b.when.is; b = ch.beats[s.beat]) s.beat++;
    if (s.beat >= ch.beats.length) {
      s.status = "complete";
      s.cutscene = null;
      s.stage = null;
      return;
    }
    const beat = ch.beats[s.beat];
    if (beat.type === "cutscene") {
      s.stage = null;
      s.cutscene = { id: beat.id, line: 0, lineAt: s.gt, skip: { p1: false, p2: false }, votes: {} };
      for (const j of beat.journal ?? []) if (!s.journal.includes(j)) s.journal.push(j);
      return;
    }
    s.cutscene = null;
    if (beat.swap) s.roles = { p1: other(s.roles.p1), p2: other(s.roles.p2) };
    for (const role of ["A", "B"] as Role[]) {
      const scene = beat.scene[role];
      if (!ch.scenes[scene]) throw new Error(`Unknown scene ${scene}`);
      const [x, z] = beat.start?.[role] ?? [role === "A" ? -1 : 1, 1.5];
      s.pos[seatOf(s, role)] = { scene, x, z, ry: 0, anim: "idle" };
    }
    if (beat.tuntun) s.tuntun.near = beat.tuntun;
    s.stage = {
      id: beat.id, kind: beat.mechanic, s: null, contrib: { A: [], B: [] }, startedAt: s.gt, mistakes: 0,
      hints: { A: 0, B: 0 }, hintAt: { A: s.gt + HINT_DELAY[s.difficulty], B: s.gt + HINT_DELAY[s.difficulty] },
      keepsake: beat.keepsake && !s.keepsakes.includes(beat.keepsake.id) ? "hidden" : "none", dug: [],
    };
    s.stage.s = mechanicOf(beat.mechanic).init(ctxFor(s, beat, fx));
  }

  function create(o: { chapter: number; seed: number; difficulty: Difficulty; keepsakes?: string[]; journal?: string[]; flags?: Record<string, string>; swapSeats?: boolean }): GameState {
    if (!byNumber.has(o.chapter)) throw new Reject("CHAPTER_NOT_PLAYABLE");
    const pos = (): Position => ({ scene: "", x: 0, z: 0, ry: 0, anim: "idle" });
    const s: GameState = {
      v: 1, chapter: o.chapter, difficulty: o.difficulty, seed: o.seed, rng: o.seed | 0, gt: 0, beat: 0, status: "playing",
      roles: o.swapSeats ? { p1: "B", p2: "A" } : { p1: "A", p2: "B" },
      cutscene: null, stage: null, inv: {}, journal: [...(o.journal ?? [])], keepsakes: [...(o.keepsakes ?? [])], flags: { ...(o.flags ?? {}) },
      pos: { p1: pos(), p2: pos() }, lastSeq: { p1: 0, p2: 0 }, tuntun: { mood: "idle", near: "A", until: 0 }, mistakes: 0,
      tally: { p1: { contributions: 0, actions: 0, hints: 0 }, p2: { contributions: 0, actions: 0, hints: 0 } }, completedStages: [],
    };
    enterBeat(s, []);
    return s;
  }

  /** Move on if the stage is solved *and* the server recorded real work from both roles. */
  function settle(s: GameState, fx: Fx[]): Partial<Result> {
    if (!s.stage || s.stage.solvedAt !== undefined) return {};
    const m = mechanicOf(s.stage.kind);
    if (!m.solved(s.stage.s)) return {};
    if (s.stage.contrib.A.length === 0 || s.stage.contrib.B.length === 0) return {};
    const beat = beatOf(s) as StageBeat;
    s.stage.solvedAt = s.gt;
    s.completedStages.push(s.stage.id);
    for (const j of beat.journal ?? []) if (!s.journal.includes(j)) s.journal.push(j);
    s.tuntun = { ...s.tuntun, mood: "happy", until: s.gt + 6000 };
    fx.push({ t: "sfx", id: "solve" }, { t: "burst", kind: "stars" });
    return { stageCompleted: s.stage.id };
  }

  function advance(s: GameState, fx: Fx[]): Partial<Result> {
    s.beat++;
    enterBeat(s, fx);
    return { beatChanged: true, chapterCompleted: s.status === "complete" };
  }

  function finishCutscene(s: GameState, beat: CutsceneBeat, fx: Fx[]): Partial<Result> {
    if (beat.choice && !s.cutscene!.chosen) {
      s.cutscene!.line = beat.lines.length;
      return {};
    }
    return advance(s, fx);
  }

  function cutsceneAct(s: GameState, seat: Seat, a: Action, fx: Fx[]): Partial<Result> {
    const beat = beatOf(s) as CutsceneBeat;
    const cs = s.cutscene!;
    switch (a.type) {
      case "next": {
        // `line` makes a double tap (or both players tapping at once) advance only once.
        if (a.line !== cs.line || s.gt - cs.lineAt < MIN_LINE_MS) return {};
        cs.line++;
        cs.lineAt = s.gt;
        for (const f of beat.lines[cs.line]?.fx ?? []) fx.push(f);
        return cs.line >= beat.lines.length ? finishCutscene(s, beat, fx) : {};
      }
      case "skip": {
        cs.skip[seat] = true;
        if (cs.skip.p1 && cs.skip.p2) return finishCutscene(s, beat, fx);
        fx.push({ t: "toast", text: "Your partner would like to skip this scene.", tone: "info", to: s.roles[otherSeat(seat)] });
        return {};
      }
      case "choose": {
        if (!beat.choice || cs.line < beat.lines.length) throw new Reject("NOT_NOW");
        const id = String(a.option);
        if (!beat.choice.options.some((o) => o.id === id)) throw new Reject("BAD_ACTION");
        cs.votes[seat] = id;
        if (cs.votes.p1 && cs.votes.p1 === cs.votes.p2) {
          cs.chosen = id;
          s.flags[beat.choice.id] = id;
          fx.push({ t: "sfx", id: "discover" });
          return advance(s, fx);
        }
        if (cs.votes.p1 && cs.votes.p2) fx.push({ t: "toast", text: "You chose differently. Talk it over — this one needs you both.", tone: "info" });
        return {};
      }
      default:
        throw new Reject("UNKNOWN_ACTION");
    }
  }

  function keepsakeAct(s: GameState, role: Role, a: Action, fx: Fx[]) {
    const def = (beatOf(s) as StageBeat).keepsake;
    const st = s.stage!;
    if (!def || st.keepsake !== "hidden" || role !== def.finder) throw new Reject("NOT_NOW");
    const spot = def.spots.find((p) => p.id === a.spot);
    if (!spot || st.dug.includes(spot.id)) throw new Reject("BAD_ACTION");
    if (dist(s.pos[seatOf(s, role)], spot) > REACH * 1.4) throw new Reject("TOO_FAR");
    st.dug.push(spot.id);
    if (spot.id === def.answer) {
      st.keepsake = "found";
      s.keepsakes.push(def.id);
      fx.push({ t: "sfx", id: "keepsake" }, { t: "burst", kind: "stars", x: spot.x, z: spot.z }, { t: "toast", text: "Keepsake found! It is in your shared album.", tone: "good" });
      s.tuntun = { ...s.tuntun, mood: "proud", until: s.gt + 5000 };
    } else {
      fx.push({ t: "sfx", id: "thud" }, { t: "bubble", who: role, text: spot.junk ?? "Nothing here but dust and disappointment." });
    }
  }

  /** Apply one player action. Returns a new state; the input is never modified. */
  function dispatch(prev: GameState, seat: Seat, a: Action): Result {
    const s: GameState = structuredClone(prev);
    const fx: Fx[] = [];
    if (s.status === "complete") throw new Reject("CHAPTER_COMPLETE");
    s.tally[seat].actions++;
    if (s.cutscene) return { state: s, fx, ...cutsceneAct(s, seat, a, fx) };

    const role = s.roles[seat];
    const st = s.stage!;
    const beat = beatOf(s) as StageBeat;
    // Solving a stage does not end the search for its keepsake; moving on does.
    if (a.type === "dig") {
      keepsakeAct(s, role, a, fx);
      return { state: s, fx };
    }
    if (st.solvedAt !== undefined) {
      if (a.type === "continue") return { state: s, fx, ...advance(s, fx) };
      throw new Reject("ALREADY_SOLVED");
    }
    if (a.type === "hint") {
      const pool = beat.hints[role];
      if (st.hints[role] >= pool.length) throw new Reject("NO_MORE_HINTS");
      if (s.gt < st.hintAt[role]) throw new Reject("HINT_NOT_READY");
      st.hints[role]++;
      st.hintAt[role] = s.gt + HINT_DELAY[s.difficulty];
      s.tally[seat].hints++;
      return { state: s, fx };
    }
    const m = mechanicOf(st.kind);
    m.act(st.s, role, a, ctxFor(s, beat, fx));
    return { state: s, fx, ...settle(s, fx) };
  }

  /** Advance game time. Call only while both players are connected. */
  function tick(prev: GameState, dt: number): Result {
    const s: GameState = structuredClone(prev);
    const fx: Fx[] = [];
    s.gt += dt;
    if (s.tuntun.until && s.gt > s.tuntun.until) s.tuntun = { ...s.tuntun, mood: "idle", until: 0 };
    if (s.stage && s.stage.solvedAt === undefined) {
      const m = mechanicOf(s.stage.kind);
      if (m.tick) {
        m.tick(s.stage.s, dt, ctxFor(s, beatOf(s) as StageBeat, fx));
        return { state: s, fx, ...settle(s, fx) };
      }
    }
    return { state: s, fx };
  }

  /** How often this state wants `tick`, or 0 when only the clock matters. */
  const tickMs = (s: GameState) => (s.stage && s.stage.solvedAt === undefined ? (mechanicOf(s.stage.kind).tickMs ?? 0) : 0);

  function propsFor(s: GameState, beat: StageBeat, role: Role): Prop[] {
    const m = mechanicOf(beat.mechanic);
    const st = s.stage!;
    const ctx = ctxFor(s, beat, []);
    const rng = s.rng;
    let list = m.props ? m.props(st.s, role, ctx, beat.props[role]) : beat.props[role];
    s.rng = rng;
    const k = beat.keepsake;
    if (k && role === k.finder && st.keepsake === "hidden") {
      list = [...list, ...k.spots.filter((p) => !st.dug.includes(p.id)).map((p): Prop => ({ id: `spot-${p.id}`, kind: p.kind, x: p.x, z: p.z, label: p.label, act: { type: "dig", spot: p.id } }))];
    }
    return list;
  }

  /** Apply a movement update. Positions are clamped to the scene and to a believable speed. */
  function move(s: GameState, seat: Seat, to: { x: number; z: number; ry: number; anim: string }, dtMs: number): Position {
    const p = s.pos[seat];
    const ch = chapterOf(s);
    const size = ch.scenes[p.scene] ?? { w: 20, d: 12 };
    const max = (MAX_SPEED * Math.min(dtMs, 1500)) / 1000 + 0.1;
    const want = Math.hypot(to.x - p.x, to.z - p.z);
    const k = want > max ? max / want : 1;
    p.x = clamp(p.x + (to.x - p.x) * k, -size.w / 2 + 0.3, size.w / 2 - 0.3);
    p.z = clamp(p.z + (to.z - p.z) * k, -size.d / 2 + 0.3, size.d / 2 - 0.3);
    p.ry = Number.isFinite(to.ry) ? to.ry : p.ry;
    p.anim = String(to.anim).slice(0, 12);
    return p;
  }

  /** Walk through a doorway that exists in this player's current view. */
  function travel(prev: GameState, seat: Seat, propId: string): Result {
    const s: GameState = structuredClone(prev);
    if (!s.stage) throw new Reject("NOT_NOW");
    const beat = beatOf(s) as StageBeat;
    const prop = propsFor(s, beat, s.roles[seat]).find((p) => p.id === propId && p.goto);
    if (!prop?.goto || prop.disabled) throw new Reject("BAD_ACTION");
    const p = s.pos[seat];
    if (dist(p, prop) > REACH * 1.5) throw new Reject("TOO_FAR");
    p.scene = prop.goto.scene;
    p.x = prop.goto.x;
    p.z = prop.goto.z;
    return { state: s, fx: [{ t: "sfx", id: "door", to: s.roles[seat] }] };
  }

  function project(s: GameState, seat: Seat): ClientView {
    const ch = chapterOf(s);
    const role = s.roles[seat];
    const base = {
      chapter: s.chapter, beat: s.beat, beats: ch.beats.length, status: s.status, difficulty: s.difficulty, seat, role, gt: s.gt,
      inv: s.inv, journal: s.journal, keepsakes: s.keepsakes, flags: s.flags, tuntun: { mood: s.tuntun.mood, near: s.tuntun.near },
      pos: s.pos, tally: s.tally, mistakes: s.mistakes,
    };
    if (s.status === "complete") return { ...base, mood: "victory", cutscene: null, stage: null };
    const beat = beatOf(s);
    if (beat.type === "cutscene") {
      const cs = s.cutscene!;
      const line = beat.lines[cs.line] ?? null;
      let mood = beat.mood;
      let scene = beat.scene;
      for (let i = 0; i <= Math.min(cs.line, beat.lines.length - 1); i++) {
        mood = beat.lines[i].mood ?? mood;
        scene = beat.lines[i].scene ?? scene;
      }
      return {
        ...base, mood, stage: null,
        cutscene: {
          id: beat.id, title: beat.title, scene, index: cs.line, total: beat.lines.length, line, skip: cs.skip,
          choice: beat.choice && cs.line >= beat.lines.length
            ? { ...beat.choice, mine: cs.votes[seat], partner: cs.votes[otherSeat(seat)], chosen: cs.chosen }
            : null,
        },
      };
    }
    const st = s.stage!;
    const snapshot = structuredClone(s);
    const ctx = ctxFor(snapshot, beat, []);
    const stages = ch.beats.filter((b) => b.type === "stage");
    const k = beat.keepsake;
    return {
      ...base, mood: st.solvedAt !== undefined ? "victory" : beat.mood, cutscene: null,
      stage: {
        id: st.id, kind: st.kind, title: beat.title, index: stages.indexOf(beat) + 1, total: stages.length,
        scene: s.pos[seat].scene, partnerScene: s.pos[otherSeat(seat)].scene,
        objective: beat.objective[role], partnerObjective: beat.objective[other(role)], terms: beat.terms ?? {}, checkpoint: beat.checkpoint,
        contributed: { A: st.contrib.A.length > 0, B: st.contrib.B.length > 0 },
        view: mechanicOf(st.kind).view(snapshot.stage!.s, role, ctx),
        props: propsFor(snapshot, beat, role),
        hints: beat.hints[role].slice(0, st.hints[role]), hintsLeft: beat.hints[role].length - st.hints[role], hintReadyAt: st.hintAt[role],
        clue: k && st.keepsake === "hidden" && role !== k.finder ? k.clue : undefined,
        solved: st.solvedAt !== undefined,
      },
    };
  }

  /** A checkpoint is the state at the start of the current beat; progress before it is never lost. */
  return { create, dispatch, tick, tickMs, move, travel, project, chapterOf, beatOf, seatOf };
}

export type Engine = ReturnType<typeof createEngine>;
