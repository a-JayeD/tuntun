import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { BANGLA, CHAPTERS, QUICK_PHRASES, bangla, cut, isBangla } from "@tuntun/content";
import type { StageBeat } from "../src/index";

const strings = (x: unknown): string[] => (typeof x === "string" ? [x] : x && typeof x === "object" ? Object.values(x).flatMap(strings) : []);
const read = (dir: string): string => readdirSync(fileURLToPath(new URL(dir, import.meta.url)), { recursive: true, withFileTypes: true }).filter((f) => /\.tsx?$/.test(f.name)).map((f) => readFileSync(`${f.parentPath}/${f.name}`, "utf8")).join("\n");
const written = new Set(strings([CHAPTERS, QUICK_PHRASES])), code = read("../src") + read("../../../apps/game/src");
const stages = CHAPTERS.flatMap((c) => c.beats.filter((b): b is StageBeat => b.type === "stage"));

describe("the Bangla parts of the story", () => {
  it("belong to a line that is really in the game", () => {
    expect(Object.keys(BANGLA).filter((k) => !written.has(k) && !code.includes(k))).toEqual([]);
  });
  it("keep the players' names, and are really in Bangla", () => {
    const marks = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
    for (const [en, bn] of Object.entries(BANGLA)) { expect(marks(bn), en).toBe(marks(en)); expect(isBangla(bn), en).toBe(true); }
  });
  it("cover every instruction and every hint", () => {
    const told = stages.flatMap((s) => [...Object.values(s.objective), ...Object.values(s.hints).flat()]);
    expect([...new Set(told)].filter((t) => bangla(t) === t)).toEqual([]);
  });
  it("cover what every puzzle panel tells you to do", () => {
    const panels = [...read("../../../apps/game/src/game/panels").matchAll(/<Say[^>]*>(.*?)<\/Say>/gs)].flatMap(([, x]) => (x.startsWith("{") ? [...x.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1].replaceAll('\\"', '"')) : [x]));
    expect(panels.length).toBeGreaterThan(60);
    expect([...new Set(panels)].filter((t) => t.includes(" ") && bangla(t) === t)).toEqual([]);
  });
  it("cover every choice and every line the two characters say", () => {
    const said = CHAPTERS.flatMap((c) => c.beats).flatMap((b) => (b.type === "cutscene" ? [...b.lines.filter((l) => l.who === "A" || l.who === "B").map((l) => l.text), ...(b.choice ? [b.choice.prompt, ...b.choice.options.map((o) => o.label)] : [])] : []));
    expect([...new Set(said)].filter((t) => bangla(t) === t)).toEqual([]);
  });
  it("leave alone what a puzzle needs word for word", () => {
    // What the players read to each other: puzzle settings, labels on things, keepsake clues.
    const exact = stages.flatMap((s) => [...strings(s.cfg), ...strings(s.keepsake?.clue), ...Object.values(s.props).flat().map((p) => p.label)]);
    expect([...new Set(exact)].filter((t) => bangla(t) !== t)).toEqual([]);
  });
  it("are typed out without breaking a letter", () => {
    const s = "স্ট্রবেরি কী?";
    const starts = new Set(Array.from({ length: s.length + 1 }, (_, n) => s.slice(0, cut(s, n))));
    for (const x of starts) { expect(x.endsWith("্"), x).toBe(false); const next = s[x.length]; if (next) expect(/\p{M}/u.test(next), x).toBe(false); }
    expect(cut("plain", 3)).toBe(3);
  });
});
