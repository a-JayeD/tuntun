import { describe, expect, it } from "vitest";
import { CHAPTERS } from "@tuntun/content";
import { MECHANICS, Reject, createEngine, type Difficulty, type GameState, type Seat } from "../src/index";
import { decide, type Memory } from "@tuntun/testkit";

const engine = createEngine({ chapters: CHAPTERS, mechanics: MECHANICS });
export function playChapter(chapter: number, seed: number, difficulty: Difficulty) {
  let s: GameState = engine.create({ chapter, seed, difficulty });
  const memory: Memory = {};
  const log: string[] = [];
  let rejects = 0;
  const pass = (ms: number) => { for (let t = 0; t < ms; t += 250) { const r = engine.tick(s, 250); s = r.state; } };
  for (let i = 0; i < 12_000 && s.status === "playing"; i++) {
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
      if (++rejects > 400) throw new Error(`Stuck in ${s.stage?.id} (${e.code}: ${e.message}) ${JSON.stringify(step)}`);
      pass(500);
    }
  }
  return { s, log, rejects };
}

describe.each([1, 2, 3, 4, 5])("chapter %i", (chapter) => {
  const seeds = Number(process.env.SEEDS ?? 6);
  it.each(["casual", "adventure", "challenge"] as const)("can be finished by two players sharing only what they each see (%s)", (difficulty) => {
    for (let seed = 1; seed <= seeds; seed++) {
      const { s, log } = playChapter(chapter, seed * 7919 + chapter, difficulty);
      if (s.status !== "complete") throw new Error(`seed ${seed}: stopped in ${s.stage?.id ?? s.cutscene?.id} after ${log.join(" ")}: ${JSON.stringify(s.stage?.s).slice(0, 600)}`);
      const total = s.tally.p1.contributions + s.tally.p2.contributions;
      expect(s.tally.p1.contributions / total).toBeGreaterThan(0.2);
      expect(s.tally.p2.contributions / total).toBeGreaterThan(0.2);
    }
  });
});
