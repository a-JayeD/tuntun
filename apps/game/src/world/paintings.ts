import type { Kit, Layer } from "./kit";

const PI = Math.PI;
/** Cave paintings and gate signs, about one metre across, facing +z. */
export function painting(k: Kit, id: string, c: string, l: Layer = "solid") {
  const o = { l, j: 0.05, g: 0 } as const, d = 0.03;
  const bar = (x0: number, y0: number, x1: number, y1: number, t = 0.05) => { const L = Math.hypot(x1 - x0, y1 - y0); k.box(t, L, d, c, { ...o, x: x0, y: y0, rz: Math.atan2(-(x1 - x0), y1 - y0), b: 0 }); };
  const line = (pts: [number, number][], t = 0.05) => { for (let i = 1; i < pts.length; i++) bar(...pts[i - 1], ...pts[i], t); for (const p of pts) k.ball(t * 0.5, c, { ...o, x: p[0], y: p[1], sz: 0.4, n: 7 }); };
  const arc = (x: number, y: number, r: number, a0: number, a1: number, t = 0.05, n = 14) => line(Array.from({ length: n }, (_, i) => { const a = a0 + ((a1 - a0) * i) / (n - 1); return [x + Math.cos(a) * r, y + Math.sin(a) * r] as [number, number]; }), t);
  switch (id) {
    case "fish": arc(-0.05, -0.19, 0.36, 0.5, 2.62); arc(-0.05, 0.19, 0.36, -2.62, -0.5); line([[0.26, 0], [0.42, 0.15], [0.42, -0.15], [0.26, 0]]); k.ball(0.035, c, { ...o, x: -0.2, y: 0.03 }); break;
    case "sun": arc(0, 0, 0.19, 0, PI * 2, 0.06, 18); for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; bar(Math.cos(a) * 0.28, Math.sin(a) * 0.28, Math.cos(a) * 0.42, Math.sin(a) * 0.42); } break;
    case "hand": k.box(0.26, 0.26, d, c, { ...o, y: -0.32, b: 0.01 }); for (const [x, h] of [[-0.1, 0.26], [-0.035, 0.33], [0.035, 0.32], [0.1, 0.25]]) k.box(0.05, h, d, c, { ...o, x, y: -0.08, b: 0.01 }); bar(0.11, -0.26, 0.27, -0.06, 0.055); break;
    case "spiral": line(Array.from({ length: 30 }, (_, i) => { const a = i * 0.52, r = 0.03 + i * 0.0125; return [Math.cos(a) * r, Math.sin(a) * r] as [number, number]; })); break;
    case "bird": line([[-0.42, 0.1], [-0.24, 0.22], [0, 0], [0.24, 0.22], [0.42, 0.1]], 0.06); line([[0, 0], [0.02, -0.22]], 0.06); line([[-0.08, -0.3], [0.02, -0.2], [0.12, -0.3]], 0.045); break;
    case "boat": line([[-0.38, -0.08], [-0.24, -0.28], [0.24, -0.28], [0.38, -0.08], [-0.38, -0.08]]); bar(0, -0.08, 0, 0.38, 0.04); line([[0.03, 0.34], [0.27, 0], [0.03, 0]], 0.045); break;
    case "moon": arc(0, 0, 0.33, PI * 0.32, PI * 1.68, 0.06, 20); arc(0.16, 0, 0.28, PI * 0.42, PI * 1.58, 0.05, 16); break;
    case "eye": arc(0, -0.24, 0.42, 0.62, PI - 0.62); arc(0, 0.24, 0.42, PI + 0.62, PI * 2 - 0.62); arc(0, 0, 0.1, 0, PI * 2, 0.05, 12); k.ball(0.045, c, { ...o, sz: 0.4 }); break;
    case "shell": for (let i = -2; i <= 2; i++) bar(0, -0.28, i * 0.15, 0.2 - Math.abs(i) * 0.06, 0.045); arc(0, -0.05, 0.34, 0.25, PI - 0.25); line([[-0.33, 0.04], [0, -0.3], [0.33, 0.04]]); break;
    case "wave": for (const y of [-0.2, 0, 0.2]) line(Array.from({ length: 13 }, (_, i) => [-0.38 + i * 0.063, y + Math.sin(i * 1.05) * 0.07] as [number, number]), 0.05); break;
    case "star": line(Array.from({ length: 6 }, (_, i) => { const a = PI / 2 + (i * 2 * 2 * PI) / 5; return [Math.cos(a) * 0.38, Math.sin(a) * 0.38] as [number, number]; }), 0.05); break;
  }
}
