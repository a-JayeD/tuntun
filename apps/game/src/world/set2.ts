import type { Builder } from "./builder";
import type { Kit } from "./kit";
import { BRASS, IRON, PAPER, WOOD, crate, lantern, tree } from "./set";

const PI = Math.PI;
type P3 = [number, number, number];
/** A patch of land: broad soft blots of colour, and more of the same out to the horizon. */
export function ground(k: Kit, w: number, d: number, c: string, o: { patches?: string[]; n?: number; edge?: string; far?: number } = {}) {
  k.plane(w * (o.far ?? 3), d * (o.far ?? 3), o.edge ?? c, { y: -0.03, j: 0 }); k.plane(w, d, c, { y: -0.015, j: 0 });
  for (let i = 0; i < (o.n ?? 26); i++) k.disc(k.range(0.6, 2.4), k.pick(o.patches ?? [c]), { x: k.range(-w / 2, w / 2), z: k.range(-d / 2, d / 2), y: -0.012 + i * 0.0004, sz: k.range(0.4, 0.8), ry: k.range(0, 3), n: 14 });
}
/** A trodden path of overlapping patches through some points. */
export function path(k: Kit, pts: [number, number][], r: number, c: string, y = 0.004) {
  let n = 0; for (let i = 1; i < pts.length; i++) { const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], m = Math.max(2, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / (r * 0.75))); for (let j = 0; j < m; j++) { const u = j / m; k.disc(r * k.range(0.9, 1.12), c, { x: x0 + (x1 - x0) * u, z: z0 + (z1 - z0) * u, y: y + n++ * 0.00025, sz: 0.86, ry: k.range(0, 3), n: 12, j: 0.05 }); } }
}
export function flower(k: Kit, x: number, z: number, c: string, s = 1) { k.at({ x, z, s }, () => { k.bar([0, 0, 0], [0, 0.22, 0], 0.01, "#5b7d48", { n: 4 }); for (let i = 0; i < 5; i++) k.ball(0.035, c, { x: Math.cos(i * 1.257) * 0.045, y: 0.23, z: Math.sin(i * 1.257) * 0.045, sy: 0.4, n: 6 }); k.ball(0.022, "#f6df93", { y: 0.245, n: 6 }); }); }
/** Trees that sway a little. Returns them so that a scene can do more. */
export function grove(b: Builder, spots: [number, number, number, ("round" | "pine" | "palm")?][], leaf: string[], o: { trunk?: string; sway?: number; solid?: boolean } = {}) {
  const gs = spots.map(([x, z, h, kind]) => { if (o.solid !== false) b.round(x, z, 0.35); return b.piece({ x, z }, (k) => tree(k, h, { kind: kind ?? "round", leaf, trunk: o.trunk, lean: 0.1 })); });
  b.every(({ t, calm }) => { const s = (calm ? 0.003 : 0.012) * (o.sway ?? 1); gs.forEach((g, i) => { g.rotation.z = Math.sin(t * 0.8 + i * 1.7) * s; g.rotation.x = Math.sin(t * 0.63 + i) * s * 0.7; }); }); return gs;
}
/** Mountains far away, with snow on the ones that are tall enough. */
export function peaks(k: Kit, list: [number, number, number, number][], c: string[], o: { snow?: string; y?: number } = {}) {
  for (const [x, z, r, h] of list) { const col = k.pick(c); k.cyl(r, 0.01, h, col, { x, z, y: o.y ?? -1, n: 7, l: "flat", ry: k.range(0, 6), g: 0.35 }); if (o.snow && h > 9) k.cyl(r * 0.36, 0.01, h * 0.36, o.snow, { x, z, y: (o.y ?? -1) + h * 0.645, n: 7, l: "flat", ry: k.range(0, 6) }); for (let i = 0; i < 3; i++) k.rock(r * k.range(0.3, 0.55), k.pick(c), { x: x + k.range(-r, r) * 0.8, z: z + r * 0.4, y: o.y ?? -1, sy: 0.9 }); }
}
export function hills(k: Kit, n: number, w: number, z: number, r: [number, number], c: string[], sy = 0.45) { for (let i = 0; i < n; i++) k.ball(k.range(...r), k.pick(c), { x: -w / 2 + (w * (i + 0.5)) / n + k.range(-1, 1), y: -0.6, z: z - k.range(0, 5), sy, n: 14, g: 0.3 }); }
export function gear(k: Kit, r: number, t: number, c: string, o: { teeth?: number; spokes?: number; hub?: string } = {}) {
  const n = o.teeth ?? Math.max(8, Math.round(r * 9)); k.ring(r * 0.82, r * 0.12, c, { n: Math.max(18, n), sz: t / (r * 0.24) }); for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2; k.box(r * 0.17, r * 0.2, t, c, { x: Math.cos(a) * r * 0.96, y: Math.sin(a) * r * 0.96, rz: a - PI / 2, b: 0.01 }); k.box(0.001, 0.001, 0.001, c); }
  for (let i = 0; i < (o.spokes ?? 5); i++) { const a = (i / (o.spokes ?? 5)) * PI * 2; k.bar([Math.cos(a) * r * 0.12, Math.sin(a) * r * 0.12, 0], [Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8, 0], r * 0.055, c); } k.cyl(r * 0.2, r * 0.2, t * 1.4, o.hub ?? BRASS, { rx: PI / 2, z: -t * 0.7, n: 14 });
}
/** A bank of switches and screens, facing +z. */
export function deskOf(k: Kit, w: number, o: { body?: string; top?: string; lights?: string[]; screens?: number; screen?: string; h?: number } = {}) {
  const body = o.body ?? "#3d4b55", h = o.h ?? 0.95; k.box(w, h * 0.8, 0.7, body, { z: -0.1 }); k.box(w + 0.08, 0.06, 0.82, o.top ?? "#55656f", { y: h * 0.8, z: -0.06 }); k.box(w - 0.1, 0.5, 0.12, body, { y: h * 0.84, z: -0.32, rx: -0.32 });
  const n = o.screens ?? 0; for (let i = 0; i < n; i++) { const x = -w / 2 + (w * (i + 0.5)) / n; k.box((w / n) * 0.78, 0.34, 0.03, "#0b1a22", { x, y: h * 0.92, z: -0.26, rx: -0.32 }); k.box((w / n) * 0.68, 0.27, 0.035, o.screen ?? "#3fb7a8", { x, y: h * 0.95, z: -0.255, rx: -0.32, l: "glow", j: 0.2 }); }
  for (let i = 0; i < w * 9; i++) { const x = -w / 2 + 0.1 + (i % Math.ceil(w * 4.5)) * 0.22, z = 0.1 + Math.floor(i / Math.ceil(w * 4.5)) * 0.14; if (x > w / 2 - 0.06) continue; k.cyl(0.028, 0.024, 0.035, k.pick(o.lights ?? ["#e2604c", "#e6b83f", "#6fb27a", "#cfd8dc"]), { x, y: h * 0.8 + 0.06, z, n: 7, l: k.rand() > 0.6 ? "glow" : "solid" }); }
}
export function column(k: Kit, h: number, r: number, c: string, o: { broken?: boolean; base?: string } = {}) { k.box(r * 2.7, 0.2, r * 2.7, o.base ?? c); k.cyl(r * 1.15, r, 0.18, c, { y: 0.2, n: 14 }); k.cyl(r, r * 0.86, h - 0.6, c, { y: 0.36, n: 14, g: 0.3 }); if (o.broken) k.rock(r * 0.8, c, { y: h - 0.2 }); else { k.cyl(r * 0.86, r * 1.25, 0.16, c, { y: h - 0.26, n: 14 }); k.box(r * 2.6, 0.14, r * 2.6, c, { y: h - 0.12 }); } }
export function fence(k: Kit, a: [number, number], b: [number, number], c = "#8a6844", h = 0.85) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 1.1)); k.at({ x: a[0], z: a[1], ry: -Math.atan2(b[1] - a[1], b[0] - a[0]) }, () => { for (let i = 0; i <= n; i++) k.box(0.1, h * k.range(0.94, 1.06), 0.1, c, { x: (i * L) / n, rz: k.range(-0.04, 0.04) }); for (const y of [0.36, 0.7]) k.box(L, 0.08, 0.05, c, { x: L / 2, y: h * y, rz: k.range(-0.01, 0.01) }); }); }
export function bunting(k: Kit, a: P3, b: P3, colours: string[], n = 9, sag = 0.5) { const at = (u: number): P3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - sag * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u]; k.pipe([0, 0.25, 0.5, 0.75, 1].map(at), 0.012, "#e8dfcf", { n: 5 }); for (let i = 0; i < n; i++) { const [x, y, z] = at((i + 0.5) / n); k.cut([[-0.13, 0], [0.13, 0], [0, -0.28]], 0.012, colours[i % colours.length], { x, y, z, ry: -Math.atan2(b[2] - a[2], b[0] - a[0]) }); } }
export function scaffold(k: Kit, w: number, h: number, c = "#8a6844") { for (const x of [-w / 2, 0, w / 2]) for (const z of [-0.4, 0.4]) k.bar([x, 0, z], [x, h, z], 0.05, c, { n: 6 }); for (let y = 1.5; y < h; y += 1.6) { k.box(w + 0.3, 0.06, 0.95, "#a98455", { y, j: 0.12 }); k.bar([-w / 2, y - 1.4, 0.42], [w / 2, y, 0.42], 0.035, c, { n: 5 }); k.bar([-w / 2, y + 0.7, 0.42], [w / 2, y + 0.7, 0.42], 0.03, c, { n: 5 }); } }
/** The yellow car: round where it can be, dented where it had to be, luggage on the roof. */
export function car(k: Kit, c = "#e3ac34", o: { luggage?: boolean; open?: boolean } = {}) {
  const dark = "#22282e", glass = "#bfe0ea";
  k.box(1.62, 0.4, 3.5, c, { y: 0.34, b: 0.13 }); k.box(1.5, 0.2, 3.7, c, { y: 0.42, b: 0.09 }); k.box(1.66, 0.08, 3.3, "#b98a26", { y: 0.33, b: 0.03 });
  k.cut([[-1.25, 0], [1.2, 0], [0.72, 0.52], [-0.72, 0.52]], 1.34, o.open ? "#e8d9b0" : c, { y: 0.72, ry: PI / 2, z: -0.18 });
  for (const s of [-1, 1]) { k.cut([[-1.0, 0.06], [0.98, 0.06], [0.64, 0.44], [-0.62, 0.44]], 0.02, "#33505f", { y: 0.72, x: s * 0.685, z: -0.18, ry: PI / 2 }); k.box(0.03, 0.4, 0.06, c, { x: s * 0.69, y: 0.76, z: -0.2 }); for (const z of [-1.12, 1.16]) { k.cyl(0.33, 0.33, 0.2, dark, { x: s * 0.86, y: 0.33, z, rz: s * -PI / 2, n: 18, }); k.cyl(0.17, 0.15, 0.03, "#cfd6d8", { x: s * 1.05, y: 0.33, z, rz: s * -PI / 2, n: 12 }); k.ring(0.38, 0.05, c, { x: s * 0.82, y: 0.34, z, ry: PI / 2, arc: PI, n: 14 }); } k.ball(0.13, "#fff3c4", { l: "glow", x: s * 0.56, y: 0.56, z: 1.83, sz: 0.4, n: 12 }); k.box(0.2, 0.08, 0.03, "#d8402f", { x: s * 0.55, y: 0.56, z: -1.86, l: "glow" }); k.ball(0.07, "#cfd6d8", { x: s * 0.86, y: 0.86, z: 0.72, sx: 0.6, n: 8 }); }
  k.box(1.16, 0.42, 0.02, glass, { l: "glass", y: 0.76, z: 0.76, rx: -0.82 }); k.box(1.1, 0.1, 0.04, dark, { y: 0.36, z: 1.86 }); k.box(1.5, 0.07, 0.08, "#cfd6d8", { y: 0.3, z: 1.86 }); k.box(1.5, 0.07, 0.08, "#cfd6d8", { y: 0.3, z: -1.86 }); k.box(0.36, 0.12, 0.02, PAPER, { y: 0.4, z: -1.9 }); k.box(1.2, 0.06, 0.32, "#b98a26", { y: 0.66, z: -1.72, rx: 0.12 });
  if (o.luggage !== false) { for (const z of [-0.6, 0.2]) k.bar([-0.62, 1.29, z], [0.62, 1.29, z], 0.025, IRON); k.box(0.72, 0.24, 0.5, "#8a4a35", { x: -0.2, y: 1.3, z: -0.24, ry: 0.06 }); k.box(0.42, 0.2, 0.36, "#4f6f66", { x: 0.36, y: 1.3, z: -0.04, ry: -0.1 }); k.box(0.5, 0.18, 0.34, "#d9c08a", { x: -0.16, y: 1.54, z: -0.24, ry: -0.15 }); k.cyl(0.09, 0.09, 1.0, "#6f8f5a", { x: 0.5, y: 1.38, z: -0.75, rx: PI / 2, n: 10 }); for (const x of [-0.3, 0.1]) k.pipe([[x, 1.3, 0.16], [x, 1.74, -0.1], [x, 1.74, -0.4], [x, 1.3, -0.62]], 0.012, "#e8dfcf", { n: 4 }); }
}
export function wheel(k: Kit, r: number, c = "#c8553d", t = 0.12) { k.ring(r, t * 0.6, "#2b3036", { n: 22 }); k.ring(r * 0.9, t * 0.3, c, { n: 20 }); for (let i = 0; i < 6; i++) k.bar([0, 0, 0], [Math.cos(i * 1.047) * r * 0.9, Math.sin(i * 1.047) * r * 0.9, 0], r * 0.055, c); k.ball(r * 0.17, BRASS, { n: 10, sz: 0.7 }); }
/** One carriage of the red and yellow train, standing along x, about nine metres long. */
export function carriage(k: Kit, L = 9, o: { engine?: boolean; lit?: boolean } = {}) {
  const red = "#b03a2c", yel = "#e6b04a", dark = "#3a3230"; k.box(L, 0.3, 2.1, dark, { y: 0.7 }); k.box(L, 0.95, 2.2, red, { y: 0.98, b: 0.06 }); k.box(L + 0.02, 0.16, 2.24, yel, { y: 1.62 }); k.box(L, 1.0, 2.14, red, { y: 1.9, b: 0.04 }); k.box(L + 0.2, 0.18, 2.4, dark, { y: 2.9, b: 0.06 }); k.box(L - 0.5, 0.2, 1.7, "#4a403c", { y: 3.05, b: 0.08 });
  const n = Math.round(L / 1.25); for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const x = -L / 2 + (L * (i + 0.5)) / n; k.box(0.86, 0.72, 0.04, yel, { x, y: 1.98, z: s * 1.075 }); k.box(0.74, 0.6, 0.05, o.lit === false ? "#22313a" : "#ffd98a", { x, y: 2.04, z: s * 1.08, l: o.lit === false ? "solid" : "glow", j: 0.1 }); }
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) k.at({ x: (i < 2 ? -1 : 1) * (L / 2 - 1.1) + (i % 2 ? 0.55 : -0.55), y: 0.42, z: s * 0.98 }, () => wheel(k, 0.36, "#8a2f25", 0.1));
  if (o.engine) { k.at({ x: L / 2 + 0.02, ry: PI / 2 }, () => { for (const s of [-1, 1]) { k.cyl(0.24, 0.24, 0.1, dark, { x: s * 0.62, y: 1.3, rx: PI / 2, n: 16 }); k.ball(0.19, "#fff1b8", { l: "glow", x: s * 0.62, y: 1.3, z: 0.1, sz: 0.45, n: 14 }); } k.box(1.7, 0.62, 0.05, "#ffe3a0", { y: 2.0, z: 0.01, l: "glow" }); k.box(0.05, 0.62, 0.08, yel, { y: 2.0, z: 0.02 }); k.box(2.2, 0.26, 0.2, dark, { y: 0.66, z: 0.1 }); }); k.cyl(0.2, 0.28, 0.6, dark, { x: L / 2 - 1.4, y: 3.2, n: 12 }); k.cyl(0.09, 0.07, 0.4, BRASS, { x: L / 2 - 2.4, y: 3.2, n: 10 }); }
}
export function track(k: Kit, x0: number, x1: number, z: number, y = 0) { for (let x = x0; x < x1; x += 0.62) k.box(0.26, 0.1, 2.3, k.pick(["#5c4634", "#6b523c", "#4f3c2d"]), { x, y: y - 0.02, z, ry: k.range(-0.03, 0.03) }); for (const s of [-1, 1]) k.box(x1 - x0, 0.12, 0.09, "#8d959a", { x: (x0 + x1) / 2, y: y + 0.07, z: z + s * 0.72, b: 0.02 }); }
/** Cables, seaweed or roots hanging and lying about. */
export function strands(k: Kit, n: number, box: [number, number, number, number], h: [number, number], c: string[], r = 0.03) { for (let i = 0; i < n; i++) { const x = k.range(box[0], box[1]), z = k.range(box[2], box[3]), H = k.range(...h), a = k.range(0, 6); k.pipe([[x, 0, z], [x + Math.cos(a) * H * 0.12, H * 0.35, z], [x - Math.cos(a) * H * 0.1, H * 0.7, z + 0.05], [x + Math.cos(a) * H * 0.16, H, z]], k.range(r * 0.6, r * 1.3), k.pick(c), { n: 5 }); } }
export function pile(k: Kit, n: number, r: number) { for (let i = 0; i < n; i++) k.at({ x: k.range(-r, r), z: k.range(-r, r) * 0.7, ry: k.range(0, 3), y: i > n * 0.6 ? 0.44 : 0 }, () => crate(k, k.range(0.36, 0.55), k.pick(WOOD))); }
export function hanging(k: Kit, x: number, y: number, z: number, top: number) { k.bar([x, y + 0.35, z], [x, top, z], 0.01, IRON, { n: 4 }); k.at({ x, y, z }, () => lantern(k)); }
/** A tall tower with lit windows, for skylines. */
export function spire(k: Kit, x: number, z: number, w: number, h: number, c: string, o: { lit?: string; cap?: string; dome?: boolean; round?: boolean; y?: number } = {}) {
  const y = o.y ?? 0; if (o.round) k.cyl(w * 0.5, w * 0.42, h, c, { x, z, y, n: 10, g: 0.4 }); else k.box(w, h, w * 0.9, c, { x, z, y, b: 0.05, g: 0.4 });
  if (o.dome) { k.ball(w * 0.5, o.cap ?? c, { x, z, y: y + h, sy: 1.15, n: 12 }); k.cyl(0.04, 0.01, w * 0.6, o.cap ?? c, { x, z, y: y + h + w * 0.5, n: 5 }); } else k.cyl(w * 0.62, 0.02, w * 1.3, o.cap ?? c, { x, z, y: y + h, n: o.round ? 10 : 4, ry: PI / 4, l: "flat" });
  if (o.lit) for (let i = 0; i < h * w * 0.9; i++) k.box(0.1, 0.18, 0.04, o.lit, { x: x + k.range(-w * 0.4, w * 0.4) * (o.round ? 0.6 : 1), y: y + k.range(0.5, h - 0.3), z: z + w * (o.round ? 0.44 : 0.46), l: "glow", j: 0.2, b: 0 });
}
