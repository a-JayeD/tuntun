import type { Builder } from "./builder";
import { type Kit, detail } from "./kit";
import { mix } from "./actors/person";

/** Set-dressing shared by many rooms. Everything stands on y = 0 at its own origin unless it says otherwise. */
export const WOOD = ["#7a5536", "#6d4a2f", "#85603d", "#735033"];
export const BRASS = "#c9973f", IRON = "#3b4148", COPPER = "#b06a3f", VERDIGRIS = "#5d9384", PAPER = "#e9dcbd";

/** Four walls that only show from inside. `open` leaves a side out. */
export function walls(b: Builder, h: number, color: string, o: { top?: string; open?: ("n" | "s" | "e" | "w")[]; trim?: string; t?: number; dado?: string; dadoH?: number } = {}) {
  const { k, w, d } = b, open = o.open ?? [];
  const side = (id: "n" | "s" | "e" | "w", len: number, x: number, z: number, ry: number) => {
    if (open.includes(id)) return;
    k.at({ x, z, ry }, () => {
      k.card(len, h, color, { l: "wall", top: o.top, g: 0.35 });
      if (o.dado) k.card(len, o.dadoH ?? 1.1, o.dado, { l: "wall", z: 0.02, g: 0.3 });
      // Only the far wall gets solid trim: the near ones must stay see-through.
      if (id === "n" && o.trim) { k.box(len, 0.16, 0.08, o.trim, { z: 0.04 }); if (o.dado) k.box(len, 0.07, 0.07, o.trim, { z: 0.05, y: o.dadoH ?? 1.1 }); k.box(len, 0.14, 0.12, o.trim, { z: 0.06, y: h - 0.14 }); }
    });
  };
  side("n", w, 0, -d / 2, 0); side("s", w, 0, d / 2, Math.PI); side("w", d, -w / 2, 0, Math.PI / 2); side("e", d, w / 2, 0, -Math.PI / 2);
}
export function planks(k: Kit, w: number, d: number, colors = WOOD, o: { y?: number; size?: number; gap?: string; along?: "x" | "z" } = {}) {
  const s = o.size ?? 0.34, n = Math.ceil((o.along === "x" ? d : w) / s), len = o.along === "x" ? w : d;
  k.plane(w, d, o.gap ?? "#231913", { y: (o.y ?? 0) - 0.03 });
  for (let i = 0; i < n; i++) {
    let p = -len / 2;
    while (p < len / 2 - 0.05) {
      const l = Math.min(len / 2 - p, k.range(1.6, 3.4)), c = -((o.along === "x" ? d : w) / 2) + (i + 0.5) * s;
      if (o.along === "x") k.box(l - 0.02, 0.05, s - 0.02, k.pick(colors), { x: p + l / 2, y: (o.y ?? 0) - 0.05 + k.range(0, 0.008), z: c, b: 0.008, j: 0.12, g: 0 });
      else k.box(s - 0.02, 0.05, l - 0.02, k.pick(colors), { x: c, y: (o.y ?? 0) - 0.05 + k.range(0, 0.008), z: p + l / 2, b: 0.008, j: 0.12, g: 0 });
      p += l;
    }
  }
}
export function flags(k: Kit, w: number, d: number, color: string, o: { size?: number; y?: number; gap?: string; j?: number } = {}) {
  const s = o.size ?? 1.05, y = o.y ?? 0;
  k.plane(w, d, o.gap ?? "#1b2126", { y: y - 0.03 });
  for (let z = -d / 2, r = 0; z < d / 2 - 0.01; z += s, r++) for (let x = -w / 2 - (r % 2) * s * 0.5; x < w / 2; x += s) {
    const x0 = Math.max(x, -w / 2), x1 = Math.min(x + s, w / 2), z1 = Math.min(z + s, d / 2);
    if (x1 - x0 > 0.12) k.box(x1 - x0 - 0.035, 0.06, z1 - z - 0.035, color, { x: (x0 + x1) / 2, y: y - 0.06 + k.range(0, 0.012), z: (z + z1) / 2, b: 0.014, j: o.j ?? 0.13, g: 0 });
  }
}
export function cobbles(k: Kit, w: number, d: number, color: string, x = 0, z = 0) {
  k.plane(w, d, mix(color, "#1a1f2a", 0.55), { x, z, y: -0.02 });
  const s = 0.62;
  for (let i = 0; i * s < d; i++) for (let j = 0; j * s < w; j++) k.box(s * k.range(0.78, 0.94), 0.07, s * k.range(0.74, 0.92), color, { x: x - w / 2 + (j + 0.5 + (i % 2) * 0.5) * s, z: z - d / 2 + (i + 0.5) * s, y: -0.055 + k.range(0, 0.02), ry: k.range(-0.06, 0.06), b: detail.value < 0.9 ? 0 : 0.03, j: 0.16, g: 0 });
}
export function shelf(k: Kit, w = 1.8, h = 2.6, o: { wood?: string; fill?: number; deep?: number; jars?: boolean } = {}) {
  const wood = o.wood ?? "#5c3f29", dp = o.deep ?? 0.36, rows = Math.round(h / 0.44);
  for (const s of [-1, 1]) k.box(0.07, h, dp, wood, { x: s * (w / 2 - 0.035) });
  k.box(w, h, 0.03, "#3a281b", { z: -dp / 2 + 0.015 });
  k.box(w + 0.1, 0.09, dp + 0.08, wood, { y: h });
  for (let r = 0; r <= rows; r++) {
    const y = (r * (h - 0.06)) / rows;
    k.box(w - 0.1, 0.045, dp, wood, { y });
    if (r === rows) continue;
    let x = -w / 2 + 0.12;
    while (x < w / 2 - 0.16) {
      if (k.rand() > (o.fill ?? 0.88)) { x += k.range(0.1, 0.35); continue; }
      if (o.jars) { const r0 = k.range(0.05, 0.085); k.cyl(r0, r0, k.range(0.14, 0.24), k.pick(["#8a4a2f", "#c9a14a", "#5c6b5a", "#b98a4e", "#7a3b44"]), { x: x + r0, y: y + 0.045, n: 9 }); k.cyl(r0 * 0.9, r0 * 0.9, 0.03, PAPER, { x: x + r0, y: y + 0.2, n: 9 }); x += r0 * 2 + 0.03; continue; }
      const t = k.range(0.035, 0.075), bh = k.range(0.22, 0.33), lean = k.rand() > 0.92 ? 0.2 : 0;
      k.box(t, bh, k.range(0.18, 0.25), k.pick(["#7d3b34", "#3e5a63", "#8a6b3a", "#4d5a3d", "#5d3f5c", "#a07a4a", "#2f4150", "#94503a"]), { x: x + t / 2, y: y + 0.045, rz: -lean, b: 0.006, j: 0.14 });
      x += t + 0.006 + lean * 0.2;
    }
  }
}
export function crate(k: Kit, s = 0.7, c = "#8a6844") { k.box(s, s, s, "#5f4630", { b: 0.01 }); for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) k.at({ ry: a }, () => { for (const y of [0.03, s - 0.13]) k.box(s + 0.04, 0.1, 0.04, c, { y, z: s / 2 }); for (const x of [-1, 1]) k.box(0.1, s, 0.045, c, { x: x * (s / 2 - 0.05), z: s / 2 }); }); k.box(s, 0.03, s, c, { y: s - 0.01 }); }
export function barrel(k: Kit, h = 0.9, c = "#7a5536") { k.turn([[0.24, 0], [0.31, h * 0.3], [0.33, h * 0.5], [0.31, h * 0.7], [0.24, h], [0.001, h - 0.03]], c, { n: 14, j: 0.1 }); for (const y of [0.14, 0.36, 0.64, 0.86]) k.ring(y > 0.3 && y < 0.7 ? 0.325 : 0.285, 0.014, IRON, { y: h * y, rx: Math.PI / 2, n: 16 }); }
export function lantern(k: Kit, c = IRON) { k.cyl(0.1, 0.1, 0.03, c, { n: 8 }); k.cyl(0.055, 0.065, 0.16, "#ffcf87", { l: "glow", y: 0.04, n: 8 }); for (let i = 0; i < 4; i++) k.bar([Math.cos(i * 1.571) * 0.085, 0.02, Math.sin(i * 1.571) * 0.085], [Math.cos(i * 1.571) * 0.075, 0.24, Math.sin(i * 1.571) * 0.075], 0.007, c); k.cyl(0.095, 0.03, 0.08, c, { y: 0.23, n: 8 }); k.ring(0.05, 0.007, c, { y: 0.35, n: 12 }); }
export function table(k: Kit, w = 1.4, d = 0.8, h = 0.76, c = "#74502f") { k.box(w, 0.06, d, c, { y: h - 0.06 }); k.box(w - 0.16, 0.09, d - 0.16, c, { y: h - 0.15 }); for (const x of [-1, 1]) for (const z of [-1, 1]) k.turn([[0.035, 0], [0.045, 0.05], [0.03, 0.12], [0.045, h * 0.5], [0.04, h - 0.1]], c, { x: x * (w / 2 - 0.1), z: z * (d / 2 - 0.1), n: 8 }); }
export function roundTable(k: Kit, r = 0.62, h = 0.74, cloth?: string) { k.cyl(0.06, 0.05, h, "#5c3f29", { n: 10 }); k.cyl(0.3, 0.1, 0.08, "#5c3f29", { n: 12 }); k.cyl(r, r, 0.05, "#74502f", { y: h - 0.05, n: 24 }); if (cloth) { k.turn([[r + 0.06, h - 0.24], [r + 0.03, h - 0.02], [r, h + 0.012], [0.001, h + 0.014]], cloth, { n: 24 }); } }
export function chair(k: Kit, c = "#6d4a2f") { for (const x of [-1, 1]) { k.box(0.045, 0.44, 0.045, c, { x: x * 0.18, z: 0.17 }); k.box(0.045, 0.95, 0.045, c, { x: x * 0.18, z: -0.18, rx: -0.06 }); } k.box(0.44, 0.045, 0.42, c, { y: 0.43 }); for (const y of [0.62, 0.8]) k.box(0.36, 0.07, 0.03, c, { y, z: -0.21, rx: -0.06 }); }
export function rug(k: Kit, w: number, d: number, a: string, b2: string, c: string) { k.plane(w, d, a, { y: 0.012, j: 0 }); k.plane(w - 0.3, d - 0.3, b2, { y: 0.017, j: 0 }); k.plane(w - 0.5, d - 0.5, a, { y: 0.022, j: 0 }); for (let i = -2; i <= 2; i++) k.disc(0.16, c, { x: (i * (w - 1)) / 5, y: 0.027, n: 4, j: 0 }); for (let i = 0; i < d / 0.12; i++) for (const s of [-1, 1]) k.box(0.1, 0.01, 0.03, c, { x: s * (w / 2 + 0.05), z: -d / 2 + 0.06 + i * 0.12, y: 0.005 }); }
/** A tall window with glazing bars; `lit` is what shows through it. */
export function window_(k: Kit, w: number, h: number, frame: string, lit: string, o: { arch?: boolean; y?: number; bars?: [number, number] } = {}) {
  const y = o.y ?? 1, [bx, by] = o.bars ?? [2, 3];
  k.card(w, h, lit, { l: "glow", y, z: 0.012, j: 0 });
  if (o.arch) k.disc(w / 2, lit, { l: "glow", y: y + h, z: 0.012, rx: Math.PI / 2, n: 24, j: 0 });
  for (const s of [-1, 1]) k.box(0.1, h, 0.12, frame, { x: s * (w / 2 + 0.03), y, z: 0.05 });
  k.box(w + 0.34, 0.1, 0.24, frame, { y: y - 0.1, z: 0.1 });
  if (o.arch) k.ring(w / 2 + 0.03, 0.055, frame, { y: y + h, z: 0.05, arc: Math.PI, n: 18 }); else k.box(w + 0.26, 0.13, 0.16, frame, { y: y + h, z: 0.06 });
  for (let i = 1; i < bx; i++) k.box(0.04, h + (o.arch ? w / 2 : 0), 0.05, frame, { x: -w / 2 + (i * w) / bx, y, z: 0.03 });
  for (let i = 1; i < by + (o.arch ? 1 : 0); i++) k.box(w, 0.04, 0.05, frame, { y: y + (i * h) / by, z: 0.03 });
}
export function stones(k: Kit, w: number, h: number, c: string, density = 0.4) { for (let y = 0, r = 0; y < h - 0.2; y += 0.42, r++) for (let x = -w / 2 + (r % 2) * 0.4; x < w / 2 - 0.3; x += 0.8) if (k.rand() < density) k.box(0.76, 0.38, 0.06, c, { x: x + 0.4, y: y + 0.02, z: 0.02, b: 0.025, j: 0.12 }); }
export function pipeRun(k: Kit, pts: [number, number, number][], r = 0.06, c = COPPER) { k.pipe(pts, r, c, { n: 9 }); for (const p of pts.slice(1, -1)) k.ball(r * 1.5, BRASS, { x: p[0], y: p[1], z: p[2], n: 9 }); }
export function speakingTube(k: Kit) { k.pipe([[0, 3.6, 0], [0, 1.9, 0], [0.04, 1.5, 0.1], [0.1, 1.38, 0.32]], 0.055, VERDIGRIS, { n: 10 }); k.turn([[0.055, 0], [0.07, 0.05], [0.13, 0.13], [0.17, 0.16], [0.16, 0.165], [0.06, 0.06]], BRASS, { x: 0.1, y: 1.36, z: 0.3, rx: 1.15, n: 18 }); for (const y of [1.8, 2.7]) k.ring(0.075, 0.02, BRASS, { y, rx: Math.PI / 2, n: 12 }); }
export function tree(k: Kit, h: number, o: { trunk?: string; leaf?: string[]; kind?: "round" | "pine" | "palm"; lean?: number } = {}) {
  const trunk = o.trunk ?? "#5a4634", leaf = o.leaf ?? ["#3f6b4a", "#4d7d52", "#35593f"], a = k.range(0, 6.28), ln = o.lean ?? 0.1;
  if (o.kind === "palm") {
    const top: [number, number, number] = [Math.cos(a) * ln * h, h, Math.sin(a) * ln * h];
    k.pipe([[0, 0, 0], [top[0] * 0.3, h * 0.45, top[2] * 0.3], top], 0.11, trunk, { n: 8 });
    for (let i = 1; i < 7; i++) k.ring(0.12, 0.018, "#6f5a42", { x: top[0] * (i / 7) ** 1.7, y: (h * i) / 7, z: top[2] * (i / 7) ** 1.7, rx: Math.PI / 2, n: 10 });
    for (let i = 0; i < 9; i++) { const r = i * 0.698 + a; k.at({ x: top[0], y: top[1], z: top[2], ry: r }, () => { k.pipe([[0, 0, 0], [0.6, 0.28, 0], [1.25, 0.05, 0], [1.7, -0.5, 0]], 0.025, "#5e7d3f", { n: 5 }); for (let j = 1; j < 9; j++) { const u = j / 9, x = 1.7 * u, y = 0.9 * u - 1.3 * u * u + 0.02; for (const s of [-1, 1]) k.box(0.075, 0.012, 0.42 * (1 - u * 0.5), k.pick(leaf), { x, y: y - 0.05, z: s * 0.2 * (1 - u * 0.4), rx: s * 0.55, ry: s * -0.4, b: 0.002 }); } }); }
    return;
  }
  k.bar([0, -0.1, 0], [Math.cos(a) * ln, h * 0.62, Math.sin(a) * ln], h * 0.036, trunk, { n: 8 });
  if (o.kind === "pine") for (let i = 0; i < 5; i++) k.cyl(h * (0.27 - i * 0.045), 0.02, h * 0.3, k.pick(leaf), { y: h * (0.22 + i * 0.155), n: 9, ry: i, l: "flat", x: Math.cos(a) * ln * (0.3 + i * 0.2), z: Math.sin(a) * ln * (0.3 + i * 0.2) });
  else for (let i = 0; i < 7; i++) k.rock(h * k.range(0.15, 0.22), k.pick(leaf), { x: Math.cos(i * 2.4) * h * 0.17 * (i ? 1 : 0) + Math.cos(a) * ln, y: h * k.range(0.62, 0.92), z: Math.sin(i * 2.4) * h * 0.17 * (i ? 1 : 0) + Math.sin(a) * ln, ry: i });
}
export function fern(k: Kit, s = 1, c = ["#4d7d52", "#5e9160", "#3f6b4a"]) { for (let i = 0; i < 9; i++) { const a = i * 2.4; k.at({ ry: a, s }, () => { for (let j = 0; j < 5; j++) k.box(0.05 + 0.07 * Math.sin((j + 1) * 0.6), 0.01, 0.14, k.pick(c), { x: 0, z: 0.08 + j * 0.115, y: 0.14 + Math.sin(j * 0.62) * 0.24, rx: -0.75 + j * 0.42, b: 0.002 }); }); } }
export function grass(k: Kit, n: number, w: number, d: number, c = ["#6f8f4f", "#5b7d48", "#87a05a"], keep: (x: number, z: number) => boolean = () => true) { for (let i = 0; i < n; i++) { const x = k.range(-w / 2, w / 2), z = k.range(-d / 2, d / 2); if (!keep(x, z)) continue; for (let j = 0; j < 3; j++) k.cut([[-0.025, 0], [0.025, 0], [k.range(-0.06, 0.06), k.range(0.16, 0.36)]], 0.006, k.pick(c), { x: x + k.range(-0.08, 0.08), z: z + k.range(-0.08, 0.08), ry: k.range(0, 3.14), rx: k.range(-0.2, 0.2) }); } }
export function rocks(k: Kit, n: number, x: number, z: number, spread: number, c: string, s: [number, number] = [0.2, 0.7]) { for (let i = 0; i < n; i++) { const r = k.range(...s); k.rock(r, c, { x: x + k.range(-spread, spread), y: r * 0.25, z: z + k.range(-spread, spread), ry: k.range(0, 6), sy: k.range(0.55, 0.9), j: 0.12 }); } }
/** A narrow painted house front, boarded or lit. */
export function house(k: Kit, w: number, h: number, wall: string, o: { roof?: string; door?: string; lit?: number; boards?: boolean; deep?: number; sign?: string } = {}) {
  const dp = o.deep ?? 2.4;
  k.box(w, h, dp, wall, { b: 0.03, g: 0.4 });
  k.cut([[-w / 2 - 0.18, 0], [w / 2 + 0.18, 0], [0, w * 0.52]], dp + 0.3, o.roof ?? "#4c4550", { y: h, j: 0.08 });
  k.box(0.34, 0.9, 0.34, "#6f4a3f", { x: w * 0.28, y: h + w * 0.14, z: -dp * 0.2 });
  k.at({ z: dp / 2 }, () => {
    k.box(0.86, 1.76, 0.07, "#e7dcc3", { x: -w * 0.24 }); k.box(0.7, 1.66, 0.1, o.door ?? "#3d5a63", { x: -w * 0.24 }); k.ball(0.035, BRASS, { x: -w * 0.24 + 0.24, y: 0.82, z: 0.07, n: 8 });
    const win = (x: number, y: number) => { const lit = k.rand() < (o.lit ?? 0); k.box(0.74, 0.94, 0.06, "#e7dcc3", { x, y }); k.box(0.6, 0.8, 0.075, lit ? "#ffc873" : "#2b3a46", { x, y: y + 0.07, l: lit ? "glow" : "solid", j: 0 }); k.box(0.03, 0.8, 0.09, "#e7dcc3", { x, y: y + 0.07 }); k.box(0.6, 0.03, 0.09, "#e7dcc3", { x, y: y + 0.46 }); k.box(0.84, 0.06, 0.16, "#e7dcc3", { x, y: y - 0.05 }); if (o.boards && !lit) for (let i = 0; i < 3; i++) k.box(0.92, 0.12, 0.05, k.pick(WOOD), { x, y: y + 0.12 + i * 0.26, z: 0.07, rz: k.range(-0.16, 0.16) }); };
    win(w * 0.22, 0.75);
    for (let y = 2.25; y < h - 0.8; y += 1.5) for (const x of w > 2.6 ? [-w * 0.24, w * 0.22] : [0]) win(x, y);
    if (o.sign) { k.box(w * 0.8, 0.34, 0.08, "#2f2a2c", { y: 1.92 }); k.box(w * 0.74, 0.26, 0.09, o.sign, { y: 1.96 }); }
  });
}
export function lampPost(k: Kit, h = 3, c = "#2b3036") { k.turn([[0.16, 0], [0.13, 0.12], [0.07, 0.3], [0.045, 0.5], [0.04, h - 0.4], [0.06, h - 0.34], [0.03, h - 0.3]], c, { n: 10 }); k.at({ y: h - 0.34, s: 1.5 }, () => lantern(k, c)); }
export function boat(k: Kit, l = 3, c = "#3f6f7a", trim = "#e7dcc3") {
  const n = 9, hull = (y: number, f: number): [number, number, number][] => Array.from({ length: n }, (_, i) => { const u = i / (n - 1); return [Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.14)) * l * 0.17 * f, y + (u - 0.45) ** 2 * 0.5, (u - 0.5) * l * (0.86 + f * 0.14)]; });
  const rows = [hull(0.02, 0.35), hull(0.22, 0.8), hull(0.46, 1)];
  for (const s of [-1, 1]) for (let r = 0; r < 2; r++) for (let i = 0; i < n - 1; i++) { const a = rows[r][i], b2 = rows[r][i + 1], e = rows[r + 1][i], f = rows[r + 1][i + 1]; const m: [number, number, number] = [(a[0] + e[0] + b2[0] + f[0]) / 4 * s, (a[1] + e[1] + b2[1] + f[1]) / 4, (a[2] + b2[2] + e[2] + f[2]) / 4]; k.box(0.05, 0.27, Math.hypot(b2[2] - a[2], b2[0] - a[0]) + 0.05, r ? c : "#7b3a31", { x: m[0], y: m[1] - 0.13, z: m[2], ry: Math.atan2((b2[0] - a[0]) * s, b2[2] - a[2]), rz: -s * (r ? 0.3 : 0.95), b: 0.01 }); }
  for (const s of [-1, 1]) k.pipe(rows[2].map(([x, y, z]) => [x * s, y + 0.03, z]), 0.03, trim, { n: 6 });
  k.box(l * 0.2, 0.05, l * 0.5, "#6d4a2f", { y: 0.1 }); for (const z of [-0.22, 0.12]) k.box(l * 0.32, 0.05, 0.22, "#8a6844", { y: 0.34, z: z * l });
}
/** Brass gauge face, facing +z. `needle` 0..1. */
export function dial(k: Kit, r: number, needle: number, face = "#f2e8cf") { k.cyl(r * 1.14, r * 1.14, 0.06, BRASS, { rx: Math.PI / 2, n: 20 }); k.disc(r, face, { rx: Math.PI / 2, z: 0.064, n: 20, j: 0 }); for (let i = 0; i <= 8; i++) { const a = 2.36 - (i / 8) * 4.71 + Math.PI / 2; k.box(0.008, r * 0.16, 0.004, i > 5 ? "#b9412f" : "#2f2a2c", { x: Math.cos(a) * r * 0.82, y: Math.sin(a) * r * 0.82, z: 0.07, rz: a - Math.PI / 2 }); } if (needle >= 0) k.box(0.012, r * 0.8, 0.006, "#b9412f", { z: 0.075, rz: 2.36 - needle * 4.71 }); k.ball(r * 0.1, IRON, { z: 0.08, n: 8 }); }
