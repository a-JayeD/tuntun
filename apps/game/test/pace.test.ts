import { describe, expect, it } from "vitest";
import { Pace, Strain } from "../src/world/stage";

const run = (f: (dt: number) => boolean, fps: number, secs: number) => { let hits = 0; for (let t = 0; t < secs; t += 1 / fps) if (f(1 / fps)) hits++; return hits; };
describe("keeping the picture smooth", () => {
  it("lowers sharpness step by step, also on a device that manages one frame a second", () => {
    for (const fps of [1, 12, 30]) { const p = new Pace(1.5); expect(run((d) => p.frame(d), fps, 40), `${fps}`).toBeGreaterThan(0); expect(p.ratio).toBeLessThan(1); }
    const fine = new Pace(1.5); run((d) => fine.frame(d), 60, 20); expect(fine.ratio).toBe(1.5);
  });
  it("is not worried by one long pause", () => { const p = new Pace(1.5); run((d) => p.frame(d), 60, 5); p.frame(30); run((d) => p.frame(d), 60, 5); expect(p.ratio).toBe(1.5); });
  it("starts a phone's drawing again only after it has been slow for a while", () => {
    const slow = new Strain(), first = new Strain(), fine = new Strain(), hiccup = new Strain();
    expect(run((d) => slow.frame(d), 8, 12)).toBeGreaterThan(0);
    expect(run((d) => first.frame(d), 8, 3)).toBe(0);
    expect(run((d) => fine.frame(d), 30, 30)).toBe(0);
    expect(run((d) => hiccup.frame(d), 60, 6) + run((d) => hiccup.frame(d), 8, 1) + run((d) => hiccup.frame(d), 60, 6)).toBe(0);
  });
});
