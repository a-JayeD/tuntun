import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { ACHIEVEMENTS, BANGLA, CHAPTERS, CHAPTER_REGISTRY, JOURNAL, KEEPSAKES, NPCS, bangla, banglaShape, cut, isBangla } from "@tuntun/content";
import { OUTFITS } from "../../protocol/src/look";
import type { StageBeat } from "../src/index";

const read = (dir: string): string => readdirSync(fileURLToPath(new URL(dir, import.meta.url)), { recursive: true, withFileTypes: true }).filter((f) => /\.tsx?$/.test(f.name)).map((f) => readFileSync(`${f.parentPath}/${f.name}`, "utf8")).join("\n");
const stages = CHAPTERS.flatMap((c) => c.beats.filter((b): b is StageBeat => b.type === "stage"));

describe("the Bangla parts of the story", () => {
  it("keep the players' names, and are really in Bangla", () => {
    const marks = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
    for (const [en, bn] of Object.entries(BANGLA)) { expect(marks(bn), en).toBe(marks(en)); if (/[a-z]{2}/.test(en)) expect(isBangla(bn), en).toBe(true); }
  });
  it("have no English left in them, except initials, names of keys and the two puzzles about English letters", () => {
    const fine = /^([A-Z]|Shift|Enter|The Listening Tide|Because one|one|they|them|she|her|he|him)$/;
    const words = (s: string) => s.replace(/\{\w+\}/g, "").match(/The Listening Tide|Because one|[A-Za-z]+/g) ?? [];
    expect(Object.values(BANGLA).filter((bn) => words(bn).some((w) => !fine.test(w)))).toEqual([]);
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
    expect([...new Set(said)].filter((t) => /[a-z]{2}/.test(t) && bangla(t) === t)).toEqual([]);
  });
  it("cover the cards, forms, labels, roles, names and collections, all but the pages with a word hidden in them", () => {
    const skip = new Set(["id", "kind", "scene", "look", "sound", "lo", "hi", "slip", "picture", "skin", "guide", "art"]);
    const text = (x: unknown, at = ""): string[] => (typeof x === "string" ? (/[a-z]{2}/.test(x) && (/\s/.test(x) || /^[A-Z“…]/.test(x)) ? [x] : []) : x && typeof x === "object" ? Object.entries(x).flatMap(([k, v]) => (skip.has(k) || (k === "pairs" && at === "torn") ? [] : text(v, at))) : []);
    const all = [...stages.flatMap((s) => [...text(s.cfg, s.mechanic), ...text(s.terms), ...text(s.checkpoint), ...text(s.keepsake), ...Object.values(s.props).flat().map((p) => p.label)]), ...CHAPTERS.flatMap((c) => text([c.title, c.roles])), ...text([JOURNAL, KEEPSAKES, ACHIEVEMENTS, NPCS, CHAPTER_REGISTRY.map(({ title, premise, connection, category, station }) => [title, premise, connection, category, station]), OUTFITS.map((o) => [o.name, o.blurb])])];
    expect(all.length).toBeGreaterThan(900);
    expect([...new Set(all)].filter((t) => bangla(t) === t && !banglaShape(t))).toEqual([]);
  });
  it("fill in sentences that have a name or a number in the middle", () => {
    const rosa = (s: string) => s === "Star";
    expect(banglaShape("Waiting for Star to agree", rosa)).toBe("Star রাজি হওয়ার অপেক্ষায়");
    expect(banglaShape("3 of 5")).toBe("3 / 5");
    expect(banglaShape("Bread, 4 left")).toBe("রুটি, 4টা বাকি");
    for (const s of ["All of it, please.", "This is home.", "Neither of them looked up."]) expect(banglaShape(s), s).toBe(null);
  });
  it("are typed out without breaking a letter", () => {
    const s = "স্ট্রবেরি কী?";
    const starts = new Set(Array.from({ length: s.length + 1 }, (_, n) => s.slice(0, cut(s, n))));
    for (const x of starts) { expect(x.endsWith("্"), x).toBe(false); const next = s[x.length]; if (next) expect(/\p{M}/u.test(next), x).toBe(false); }
    expect(cut("plain", 3)).toBe(3);
  });
});
