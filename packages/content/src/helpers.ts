import type { CutsceneBeat, Line, Prop, StageBeat } from "@tuntun/engine";
export const scene = (b: Omit<CutsceneBeat, "type">): CutsceneBeat => ({ type: "cutscene", ...b });
export const stage = (b: Omit<StageBeat, "type">): StageBeat => ({ type: "stage", ...b });
/** say("tuntun", "tun?", { tt: "curious" }) */
export const say = (who: string, text: string, extra: Partial<Line> = {}): Line => ({ who, text, ...extra });
export const sfx = (id: string) => ({ t: "sfx" as const, id });
export const use = (id: string, kind: string, x: number, z: number, label: string, extra: Partial<Prop> = {}): Prop => ({ id, kind, x, z, label, opens: "main", ...extra });
export const door = (id: string, x: number, z: number, label: string, to: string, tx: number, tz: number, extra: Partial<Prop> = {}): Prop => ({ id, kind: "exit", x, z, label, goto: { scene: to, x: tx, z: tz }, ...extra });
