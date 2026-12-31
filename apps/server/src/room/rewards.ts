import { CHAPTERS, CHAPTER_REGISTRY, KEEPSAKES } from "@tuntun/content";
import type { GameState } from "@tuntun/engine";
import { OUTFITS, type ChapterResult } from "@tuntun/protocol";

/** Where the story goes from here: the next chapter if it is open, whether it opened just now or long ago. */
export function onwards(chapter: number, unlocked: number[]): number { const next = CHAPTER_REGISTRY.find((c) => c.number === chapter + 1); return next?.status === "playable" && unlocked.includes(next.number) ? next.number : chapter; }
/** What finishing a chapter earns. Decided here, from the authoritative state, and nowhere else. */
export function resultOf(s: GameState, already: { achievements: string[]; unlocked: number[] }): ChapterResult {
  const def = CHAPTERS.find((c) => c.number === s.chapter)!;
  const all = KEEPSAKES.filter((k) => k.chapter === s.chapter).map((k) => k.id);
  const found = all.filter((k) => s.keepsakes.includes(k));
  const total = s.tally.p1.contributions + s.tally.p2.contributions;
  const share = total ? s.tally.p1.contributions / total : 0;
  const earned = def.achievements.filter((a) => a.when === "complete" || (a.when === "noMistakes" && s.mistakes === 0) || (a.when === "allKeepsakes" && found.length === all.length)).map((a) => a.id);
  if (share >= 0.42 && share <= 0.58) earned.push("equal-weight");
  const achievements = earned.filter((a) => !already.achievements.includes(a));
  const next = CHAPTER_REGISTRY.find((c) => c.number === s.chapter + 1);
  return {
    chapter: s.chapter, ms: Math.round(s.gt), mistakes: s.mistakes, hints: s.tally.p1.hints + s.tally.p2.hints,
    contributions: { p1: s.tally.p1.contributions, p2: s.tally.p2.contributions }, keepsakes: found, achievements,
    unlocked: next?.status === "playable" && !already.unlocked.includes(next.number) ? next.number : null,
    outfits: OUTFITS.filter((o) => o.unlock && achievements.includes(o.unlock)).map((o) => o.id),
  };
}
