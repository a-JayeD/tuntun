import { CHAPTERS } from "@tuntun/content";
import { MECHANICS, Reject, createEngine, type Difficulty, type GameState, type Seat } from "@tuntun/engine";
import { decide, type Memory } from "./index";

/** Play a chapter in memory with the two bots, to its end or until `stop` says so. */
const engine = createEngine({ chapters: CHAPTERS, mechanics: MECHANICS });
export function playChapter(chapter: number, seed: number, difficulty: Difficulty, stop: (s: GameState) => boolean = () => false) {
  let s: GameState = engine.create({ chapter, seed, difficulty });
  const memory: Memory = {};
  const log: string[] = [];
  let rejects = 0;
  const pass = (ms: number) => { for (let t = 0; t < ms; t += 250) { const r = engine.tick(s, 250); s = r.state; } };
  for (let i = 0; i < 12_000 && s.status === "playing" && !stop(s); i++) {
    const v1 = engine.project(s, "p1"), v2 = engine.project(s, "p2");
    const step = decide(v1, v2, memory);
    if (step.kind === "wait") { pass(step.ms); continue; }
    const seat: Seat = engine.seatOf(s, step.role);
    try {
      if (step.kind === "move") {
        const p = s.pos[seat];
        const far = Math.hypot(step.x - p.x, step.z - p.z);
        engine.move(s, seat, { x: step.x, z: step.z, ry: 0, anim: "run" }, 250);
        pass(Math.min(250, Math.max(50, (far / 5.2) * 1000)));
      } else {
        const r = step.kind === "travel" ? engine.travel(s, seat, step.prop) : engine.dispatch(s, seat, step.action);
        s = r.state;
        if (r.stageCompleted) log.push(`${r.stageCompleted}@${Math.round(s.gt / 1000)}s`);
        pass(250);
      }
    } catch (e) {
      if (!(e instanceof Reject)) throw e;
      if (++rejects > 400) throw new Error(`Stuck in ${s.stage?.id} (${e.code}: ${e.message}) ${JSON.stringify(step)}`, { cause: e });
      pass(500);
    }
  }
  return { s, log, rejects };
}

