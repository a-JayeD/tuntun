import { Reject, type Action } from "./types";

/** mulberry32: small, fast and identical on every platform. */
export function nextRandom(state: number): [value: number, next: number] {
  const next = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(next ^ (next >>> 15), 1 | next);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, next];
}

export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
export const mod = (v: number, n: number) => ((v % n) + n) % n;
/** Shortest signed angular distance from b to a, in degrees. */
export const angleDiff = (a: number, b: number) => mod(a - b + 180, 360) - 180;

export function int(a: Action, key: string, min: number, max: number): number {
  const v = a[key];
  if (typeof v !== "number" || !Number.isInteger(v) || v < min || v > max) throw new Reject("BAD_ACTION", `${key} out of range`);
  return v;
}
export function num(a: Action, key: string, min: number, max: number): number {
  const v = a[key];
  if (typeof v !== "number" || !Number.isFinite(v) || v < min || v > max) throw new Reject("BAD_ACTION", `${key} out of range`);
  return v;
}
export function str(a: Action, key: string, allowed?: readonly string[]): string {
  const v = a[key];
  if (typeof v !== "string" || v.length > 64 || (allowed && !allowed.includes(v))) throw new Reject("BAD_ACTION", `${key} not allowed`);
  return v;
}
export function need(cond: unknown, code: string, message?: string): asserts cond {
  if (!cond) throw new Reject(code, message);
}
export const unknown = (a: Action): never => {
  throw new Reject("UNKNOWN_ACTION", `Unknown action ${String(a.type)}`);
};
