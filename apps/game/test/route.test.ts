import { describe, expect, it } from "vitest";
import { GIRTH, blocked, route } from "../src/world/route";

const along = (from: { x: number; z: number }, way: { x: number; z: number }[], each: (x: number, z: number) => void) => { let at = from; for (const p of way) { for (let i = 0; i <= 40; i++) each(at.x + ((p.x - at.x) * i) / 40, at.z + ((p.z - at.z) * i) / 40); at = p; } };

describe("tap to walk", () => {
  it("goes straight when nothing is in the way", () => {
    expect(route({ x: 0, z: 0 }, { x: 3, z: 1 }, 0.12, [], 12, 10)).toEqual([{ x: 3, z: 1 }]);
  });
  it("walks round a plant against the wall instead of pushing at it", () => {
    const list = [{ x: 8.4, z: -0.8, r: 0.45 }, { x: 5.4, z: 1.7, r: 1.1 }], from = { x: 8.55, z: -2.06 }, to = { x: 8, z: 3.6 }, way = route(from, to, 1.2, list, 18, 11);
    along(from, way, (x, z) => expect(blocked(x, z, list, GIRTH - 0.05)).toBe(false));
    const end = way.at(-1)!; expect(Math.hypot(end.x - to.x, end.z - to.z)).toBeLessThan(1.2);
  });
  it("finds the gap in a wall", () => {
    const list = [{ x: -3, z: 0, w: 8, d: 0.4 }, { x: 5, z: 0, w: 4, d: 0.4 }], from = { x: -4, z: -3 }, way = route(from, { x: -4, z: 3 }, 0.12, list, 14, 10);
    along(from, way, (x, z) => expect(blocked(x, z, list, GIRTH - 0.05)).toBe(false));
    expect(way.at(-1)).toEqual({ x: -4, z: 3 });
  });
  it("gets as close as it can to a place that cannot be reached, and never leaves the room", () => {
    const list = [{ x: 0, z: 2, w: 20, d: 0.5 }], way = route({ x: 0, z: -3 }, { x: 0, z: 9 }, 0.12, list, 12, 10), end = way.at(-1)!;
    expect(end.z).toBeLessThan(1.6); expect(end.z).toBeGreaterThan(0.8);
  });
  it("gets out again when it starts inside something", () => {
    const list = [{ x: 0, z: 0, r: 0.6 }], way = route({ x: 0.2, z: 0 }, { x: 4, z: 0 }, 0.12, list, 12, 10);
    expect(way.at(-1)).toEqual({ x: 4, z: 0 });
  });
});
