import { describe, expect, it } from "vitest";
import { playChapter } from "@tuntun/testkit/simulate";

describe.each(Array.from({ length: 18 }, (_, i) => i + 1))("chapter %i", (chapter) => {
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
