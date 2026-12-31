import type { ChoiceDef, CutsceneBeat, KeepsakeDef, Line, Mood, Prop, Role, StageBeat } from "@tuntun/engine";
import { t } from "./bangla/store";
import { HINTS } from "./hints";
export const scene = (b: Omit<CutsceneBeat, "type">): CutsceneBeat => ({ type: "cutscene", ...b });
export const stage = (b: Omit<StageBeat, "type">): StageBeat => ({ type: "stage", ...b });
/** say("tuntun", "tun?", { tt: "curious" }) */
export const say = (who: string, text: string, extra: Partial<Line> = {}): Line => ({ who, text, ...extra });
export const sfx = (id: string) => ({ t: "sfx" as const, id });
export const use = (id: string, kind: string, x: number, z: number, label: string, extra: Partial<Prop> = {}): Prop => ({ id, kind, x, z, label, opens: "main", ...extra });
export const door = (id: string, x: number, z: number, label: string, to: string, tx: number, tz: number, extra: Partial<Prop> = {}): Prop => ({ id, kind: "exit", x, z, label, goto: { scene: to, x: tx, z: tz }, ...extra });
/** The same words in English and in Bangla. */
export type Two = readonly [english: string, bangla: string];
const both = (x: Two) => t(x[0], x[1]);
/** A line spoken by one of the pair, in both languages. */
export const ours = (who: "A" | "B", english: string, bangla: string, extra: Partial<Line> = {}): Line => say(who, t(english, bangla), extra);
export const choose = (id: string, prompt: Two, ...options: [id: string, label: Two][]): ChoiceDef => ({ id, prompt: both(prompt), options: options.map(([o, l]) => ({ id: o, label: both(l) })) });
export interface Part {
  id: string; is: string; title: Two; mood: Mood; at: string | readonly [string, string]; start?: StageBeat["start"]; tuntun?: Role; swap?: boolean; cfg?: Record<string, unknown>; terms?: Record<string, string>;
  /** What each of the pair has to do, told to each of them alone. */
  A: Two; B: Two;
  /** Said when it is done: a title, what A did, what B did, and what only the two of them could do. */
  done: readonly [title: Two, A: Two, B: Two, joint: Two];
  props: Record<Role, Prop[]>; hints?: Partial<Record<Role, string[]>>; keepsake?: KeepsakeDef; journal?: string[];
}
/** A stage of chapters 6 to 18: one of the shared puzzles, dressed for the place it happens in. */
export const part = (p: Part): StageBeat => stage({
  id: p.id, mechanic: p.is, title: both(p.title), mood: p.mood, scene: typeof p.at === "string" ? { A: p.at, B: p.at } : { A: p.at[0], B: p.at[1] }, start: p.start, tuntun: p.tuntun, swap: p.swap, cfg: p.cfg, terms: p.terms,
  objective: { A: both(p.A), B: both(p.B) }, checkpoint: { title: both(p.done[0]), A: both(p.done[1]), B: both(p.done[2]), joint: both(p.done[3]) }, props: p.props,
  hints: { A: [...(p.hints?.A ?? []), ...(HINTS[p.is]?.A ?? [])], B: [...(p.hints?.B ?? []), ...(HINTS[p.is]?.B ?? [])] }, keepsake: p.keepsake, journal: p.journal,
});
type Spots = [id: string, x: number, z: number, kind: string, label: Two, junk?: Two][];
export const hidden = (id: string, finder: Role, answer: string, clue: Two, spots: Spots): KeepsakeDef => ({ id, finder, answer, clue: both(clue), spots: spots.map(([s, x, z, kind, label, junk]) => ({ id: s, x, z, kind, label: both(label), ...(junk ? { junk: both(junk) } : {}) })) });
/** Cards for the matching puzzle: [id, title, text]. */
export const cards = (...x: [id: string, title: Two, text: Two][]) => x.map(([id, title, text]) => ({ id, title: both(title), text: both(text) }));
export const lines = (...x: Two[]) => x.map(both);
