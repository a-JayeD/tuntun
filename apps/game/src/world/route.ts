import type { Collider } from "./builder";

export interface Spot { x: number; z: number }
/** How wide a person is, measured from the middle. */
export const GIRTH = 0.32;
const CELL = 0.3, SLACK = 0.06;

export function blocked(x: number, z: number, list: Collider[], grow = GIRTH) {
  for (const c of list) {
    if (c.r !== undefined) { if (c.r && Math.hypot(x - c.x, z - c.z) < c.r + grow) return true; }
    else if (Math.abs(x - c.x) < c.w! / 2 + grow && Math.abs(z - c.z) < c.d! / 2 + grow) return true;
  }
  return false;
}
function clear(a: Spot, b: Spot, list: Collider[]) {
  const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 0.12);
  for (let i = 1; i <= n; i++) if (blocked(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, list)) return false;
  return true;
}
/**
 * The corners to walk through to get within `near` metres of a place, going round whatever is in the way.
 * If there is no way there, it leads to the closest spot that can be reached.
 */
export function route(from: Spot, to: Spot, near: number, list: Collider[], w: number, d: number): Spot[] {
  const solid = list.filter((c) => c.r !== 0), hx = w / 2 - 0.45, hz = d / 2 - 0.45;
  const goal = { x: Math.max(-hx, Math.min(hx, to.x)), z: Math.max(-hz, Math.min(hz, to.z)) };
  if (near < 0.2 && clear(from, goal, solid)) return [goal];
  const W = Math.floor((hx * 2) / CELL) + 1, H = Math.floor((hz * 2) / CELL) + 1, X = (i: number) => -hx + (i % W) * CELL, Z = (i: number) => -hz + Math.floor(i / W) * CELL;
  const cell = (p: Spot) => Math.max(0, Math.min(H - 1, Math.round((p.z + hz) / CELL))) * W + Math.max(0, Math.min(W - 1, Math.round((p.x + hx) / CELL)));
  const wall = new Int8Array(W * H).fill(-1), shut = (i: number) => (wall[i] < 0 ? (wall[i] = blocked(X(i), Z(i), solid, GIRTH + SLACK) ? 1 : 0) : wall[i]) === 1;
  const far = (i: number) => Math.hypot(X(i) - goal.x, Z(i) - goal.z), cost = new Float32Array(W * H).fill(Infinity), prev = new Int32Array(W * H).fill(-1), done = new Uint8Array(W * H);
  const start = cell(from), open: [number, number][] = [[far(start), start]]; cost[start] = 0; let best = start;
  // A binary heap would be quicker, but rooms are small and this runs once per tap.
  while (open.length) {
    let k = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[k][0]) k = i;
    const [, i] = open[k]; open[k] = open[open.length - 1]; open.pop();
    if (done[i]) continue; done[i] = 1;
    if (far(i) < far(best)) best = i;
    if (far(i) <= Math.max(near - 0.1, CELL * 0.75)) { best = i; break; }
    const cx = i % W, cz = Math.floor(i / W);
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if ((!dx && !dz) || cx + dx < 0 || cx + dx >= W || cz + dz < 0 || cz + dz >= H) continue;
      const j = i + dz * W + dx;
      if (done[j] || (!shut(i) && (shut(j) || (dx && dz && (shut(i + dx) || shut(i + dz * W)))))) continue; // from inside something, any way out will do
      const c = cost[i] + (dx && dz ? 1.414 : 1) * CELL; if (c < cost[j]) { cost[j] = c; prev[j] = i; open.push([c + far(j), j]); }
    }
  }
  const steps: Spot[] = []; for (let i = best; i !== start && i >= 0; i = prev[i]) steps.unshift({ x: X(i), z: Z(i) });
  if (near < 0.2 && far(best) < CELL && !blocked(goal.x, goal.z, solid)) steps.push(goal);
  // Pull the string tight: keep only the corners.
  const out: Spot[] = []; let at: Spot = from;
  for (let i = 0; i < steps.length;) { let j = i; while (j + 1 < steps.length && clear(at, steps[j + 1], solid)) j++; out.push(steps[j]); at = steps[j]; i = j + 1; }
  return out;
}
