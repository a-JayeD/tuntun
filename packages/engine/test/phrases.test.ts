import { CHAPTERS, bangla, banglaShape } from "@tuntun/content";
import { describe, expect, it } from "vitest";
import { MECHANICS, createEngine } from "../src";
import { playChapter } from "@tuntun/testkit/simulate";

/** Two torn pages and the reel are puzzles about English letters. */
const ON_PURPOSE = /^(3:torn|13:page|4:reel)\b/;
const engine = createEngine({ chapters: CHAPTERS, mechanics: MECHANICS });
const known = (s: string) => bangla(s) !== s || !/[a-z]{2}/.test(banglaShape(s) ?? s);

describe("everything the puzzles hand to the screens", () => {
  it.each(CHAPTERS.map((c) => c.number))("has Bangla in chapter %i", (chapter) => {
    const left = new Set<string>();
    const walk = (x: unknown, path: string) => {
      // Words without a space are mostly names for the program's own use; the browser runs read those off the screen.
      if (typeof x === "string") { if (/[a-z]{2}/.test(x) && x.includes(" ") && !ON_PURPOSE.test(path) && !known(x)) left.add(`${path}: ${x}`); }
      else if (Array.isArray(x)) for (const y of x) walk(y, path);
      else if (x && typeof x === "object") for (const [k, y] of Object.entries(x)) walk(y, `${path}.${k}`);
    };
    for (const seed of [11, 12]) { let n = 0; playChapter(chapter, seed, "adventure", (s) => { if (s.stage && n++ % 5 === 0) for (const seat of ["p1", "p2"] as const) { const v = engine.project(s, seat); walk(v.stage?.view, `${chapter}:${v.stage?.id}`); } return false; }); }
    expect([...left]).toEqual([]);
  });
  it("puts short things together, and leaves sentences it does not know alone", () => {
    expect(banglaShape("3 driftwood, 1 flint")).toBe("3 ভেসে আসা কাঠ, 1 চকমকি");
    expect(banglaShape("Blue, spiky leaves, dotted")).toBe("নীল, কাঁটাওয়ালা পাতা, ফোঁটাওয়ালা");
    expect(banglaShape("bread 1")).toBe("রুটি 1");
    expect(banglaShape("1 plate")).toBe("1টা প্লেট");
    expect(banglaShape("cracked blue boat")).toBe("ফাটা নীল নৌকা");
    expect(banglaShape("Hello, water")).toBeNull();
    expect(banglaShape("I was here, same as ever, until nine.")).toBeNull();
  });
});
