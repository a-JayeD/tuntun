import * as THREE from "three";
import { type Builder, PI, type SceneDef } from "../builder";
import type { Kit } from "../kit";
import { goat, gull } from "../actors/creatures";
import { BRASS, COPPER, IRON, PAPER, WOOD, barrel, boat, chair, cobbles, crate, flags, house, lampPost, lantern, planks, roundTable, rug, shelf, stones, table, tree, walls, window_ } from "../set";

const COLORS = ["#d9694a", "#e6b34a", "#4f9a94", "#d98fa0", "#6d86b8", "#8fae5c", "#e8dcc0"];
const bunting = (k: Kit, x0: number, z0: number, x1: number, z1: number, y: number, n = 16) => { const pts: [number, number, number][] = []; for (let i = 0; i <= n; i++) { const u = i / n; pts.push([x0 + (x1 - x0) * u, y - Math.sin(u * PI) * 0.7, z0 + (z1 - z0) * u]); } k.pipe(pts, 0.012, "#e8dfcf", { n: 4, seg: n }); const a = Math.atan2(-(z1 - z0), x1 - x0); pts.slice(0, -1).forEach((p, i) => k.cut([[-0.14, 0], [0.14, 0], [0, -0.32]], 0.01, COLORS[i % COLORS.length], { x: p[0], y: p[1], z: p[2], ry: a })); };
const plantPot = (k: Kit, c = "#b06a45") => { k.cyl(0.2, 0.26, 0.36, c, { n: 12 }); for (let i = 0; i < 9; i++) k.rock(0.13, ["#5f9c62", "#4f8a5b"][i % 2], { x: Math.cos(i * 2.4) * 0.15, y: 0.46 + (i % 3) * 0.08, z: Math.sin(i * 2.4) * 0.15 }); for (let i = 0; i < 6; i++) k.ball(0.05, COLORS[(i * 2) % 5], { x: Math.cos(i * 1.1) * 0.22, y: 0.56 + (i % 2) * 0.1, z: Math.sin(i * 1.1) * 0.22, n: 7 }); };

const market: SceneDef = {
  env: { bg: "#bfe0e4", fog: ["#cfe4dc", 26, 80], hemi: ["#dcefff", "#a58f70", 1.7], key: { c: "#fff0cc", i: 2.3, at: [8, 14, 9] }, rim: ["#fff6dc", 0.35], cam: { dist: 10.4, pitch: 0.44 }, exposure: 1.0 },
  build(b) {
    const { k } = b;
    b.sky("#5fa6c8", "#a9d8de", "#fbe6bd", { clouds: 0.8 });
    cobbles(k, 24, 14, "#b0a591"); k.plane(110, 60, "#8f9a78", { y: -0.09, z: -10, j: 0 });
    const hs: [string, number, number, string][] = [["#e6b34a", 3.2, 4.4, "#8a4a3a"], ["#4f9a94", 3.6, 5.2, "#4c4550"], ["#e8dcc0", 3, 4, "#a9604a"], ["#d9694a", 3.8, 5.4, "#4c4550"], ["#6d86b8", 3.1, 4.6, "#8a4a3a"], ["#d98fa0", 3.4, 5, "#4f5a63"], ["#8fae5c", 3, 4.2, "#8a4a3a"]];
    hs.forEach(([c, w, h, r], i) => k.at({ x: -11.4 + i * 3.8, z: -7.7 + Math.sin(i * 2) * 0.3 }, () => house(k, w, h, c, { roof: r, lit: 0.15, door: COLORS[(i + 2) % 6], sign: i === 2 ? "#e6b34a" : i === 5 ? "#4f9a94" : undefined, boards: i === 4 })));
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.at({ x: s * 13.6, z: -4 + i * 4.2, ry: -s * PI / 2 }, () => house(k, 3.4, 4 + (i % 2), COLORS[(i * 2 + (s > 0 ? 1 : 3)) % 7], { roof: ["#8a4a3a", "#4c4550"][i % 2], lit: 0.1, door: COLORS[i] }));
    // The bakery has no roof.
    for (let i = 0; i < 4; i++) k.bar([-4.6 + i * 0.6, 4, -7.6], [-3.6, 5.3 - i * 0.2, -7.4], 0.06, WOOD[i]);
    bunting(k, -12, -5.2, 0, -5.6, 4.0); bunting(k, 0, -5.6, 12, -5.2, 4.0); bunting(k, -11, 1.5, 0, 0.4, 4.2, 14); bunting(k, 0, 0.4, 11, 1.5, 4.2, 14); k.cyl(0.07, 0.06, 4.2, "#6d4a2f", { x: 0, z: 0.4 });
    for (const [x, z] of [[-11, 5.6], [-5, 6.2], [5.4, 6.2], [11, 5.2], [-11.4, -0.6], [11.2, -0.4]]) { k.at({ x, z }, () => plantPot(k)); b.round(x, z, 0.35); }
    for (const [x, z] of [[-6.6, 5.2], [6.8, 5.0]]) { k.at({ x, z }, () => tree(k, 3.6, { leaf: ["#6fa860", "#83b56a", "#5f9c62"] })); k.ring(0.6, 0.12, "#a08f78", { x, z, y: 0.05, rx: PI / 2, n: 14 }); b.round(x, z, 0.55); }
    for (const x of [-3.2, 3.2]) { k.at({ x, z: 5.8 }, () => lampPost(k, 3)); b.round(x, 5.8, 0.2); }
    for (const [x, z, s] of [[-9.9, -4.6, 0.6], [-9.2, -4.9, 0.5], [9.6, -4.7, 0.6]]) k.at({ x, z, ry: x }, () => crate(k, s)); k.at({ x: 10.4, z: -4.3 }, () => barrel(k)); k.at({ x: -11, z: 2.8, ry: 0.5, s: 0.8 }, () => boat(k, 2.6, "#d9694a"));
    for (let i = 0; i < 3; i++) { const g = gull(b.q); b.add(g.object); b.every(({ t, dt }) => { const a = t * 0.32 + i * 2; g.object.position.set(Math.cos(a) * (6 + i), 6 + i * 0.5, Math.sin(a) * 5 - 3); g.object.rotation.y = -a; g.update(dt); }); }
    b.solid(0, -6.6, 24, 1);
    b.marks = { A: [-1.0, 2.6, 0.7], B: [0.6, 2.9, -0.2], orsolo: [2.3, 2.1, -0.8], wren: [-2.6, 2.4, 0.9], tuntun: [-1.0, 2.6, 1.82] };
  },
};
const TABLES: [number, number][] = [[-5.4, -1.2], [-1.9, 1.7], [1.9, -1.2], [5.4, 1.7]];
const dining: SceneDef = {
  env: { bg: "#2c1f1c", fog: ["#3a2822", 16, 50], hemi: ["#e0c3a0", "#40281e", 1.2], key: { c: "#ffe0b0", i: 1.6, at: [5, 12, 8] }, rim: ["#ffcf94", 0.35], cam: { dist: 9.8, pitch: 0.47 }, exposure: 1.1 },
  build(b) {
    const { k, w, d } = b;
    walls(b, 4.4, "#a8553f", { top: "#c06c4c", trim: "#5c3a28", dado: "#4f6f66", dadoH: 1.25 }); planks(k, w, d, ["#9a6a42", "#8c5f3b", "#a87549", "#935f39"], { along: "x" });
    // The hatch, with the kitchen's light behind it.
    k.box(3.4, 1.5, 0.12, "#5c3a28", { y: 1.05, z: -5.95 }); k.box(3.0, 1.2, 0.14, "#ffdf9e", { l: "glow", y: 1.2, z: -5.94 }); for (let i = 0; i < 6; i++) { k.bar([-1.25 + i * 0.5, 2.4, -5.8], [-1.25 + i * 0.5, 2.15, -5.8], 0.01, IRON); k.cyl(0.14, 0.12, 0.14, COPPER, { x: -1.25 + i * 0.5, y: 2.0, z: -5.8, n: 12 }); } k.box(3.6, 0.2, 0.2, "#6d4a2f", { y: 2.6, z: -5.85 }); b.lamp(0, 1.9, -5.3, "#ffd08a", { i: 10, r: 8, glow: 2, op: 0.3 });
    for (const x of [-5.4, 5.2]) { k.at({ x, z: -d / 2 }, () => window_(k, 1.5, 1.7, "#5c3a28", "#3f6f8f", { y: 1.35, bars: [2, 3] })); for (const s of [-1, 1]) k.box(0.34, 2.0, 0.12, "#d9a04a", { x: x + s * 0.98, y: 1.25, z: -5.86 }); k.box(2.5, 0.12, 0.16, BRASS, { x, y: 3.25, z: -5.85 }); }
    for (const [x, y, c, ww] of [[-3.1, 2.4, "#4f9a94", 0.7], [2.9, 2.3, "#e6b34a", 0.8], [-8.0, 2.4, "#d98fa0", 0.7]] as const) { k.box(ww, 0.9, 0.05, BRASS, { x, y, z: -5.93 }); k.box(ww - 0.14, 0.76, 0.06, PAPER, { x, y: y + 0.07, z: -5.92 }); k.ball(0.17, c, { x, y: y + 0.42, z: -5.88, sz: 0.2 }); k.box(ww - 0.3, 0.14, 0.02, "#4f6f66", { x, y: y + 0.12, z: -5.87 }); }
    rug(k, 6.4, 3.2, "#7a2f35", "#d9a04a", "#e8dcc0"); 
    const lamps: { set(p: number): void }[] = []; for (const [i, [x, z]] of TABLES.entries()) { k.bar([x, 4.4, z - 0.6], [x, 3.5, z - 0.6], 0.012, IRON); k.at({ x, y: 3.12, z: z - 0.6 }, () => lantern(k)); lamps.push(b.lamp(x, 3.2, z - 0.6, "#ffc27a", { i: 16, r: 7, glow: 1.6, fake: i > 2 })); }
    // Tables stand here even when nobody is serving.
    const set = b.piece({}, (kk) => { TABLES.forEach(([x, z], i) => kk.at({ x, z }, () => { roundTable(kk, 0.66, 0.75, ["#e8dcc0", "#d9694a", "#4f9a94", "#e6b34a"][i]); kk.cyl(0.05, 0.035, 0.12, "#f4efe4", { y: 0.77 }); kk.ball(0.04, "#d98fa0", { y: 0.93, n: 7 }); for (const s of [-1, 1]) kk.at({ x: s * 1.0, ry: -s * PI / 2 }, () => chair(kk)); })); });
    b.every(({ kind }) => { set.visible = kind !== "service"; });
    k.at({ x: -8.3, z: 0.4, ry: PI / 2 }, () => { shelf(k, 2.0, 2.3, { jars: true, wood: "#5c3a28" }); }); k.at({ x: -8.4, z: 5.0 }, () => plantPot(k)); k.at({ x: 8.3, z: -1.4 }, () => plantPot(k, "#4f6f66")); b.round(8.3, -1.4, 0.4); b.solid(-8.4, 0.4, 0.6, 2.2);
    const g = goat(b.q); b.add(g.object); b.actors.set("goat", g); g.object.visible = false; b.every(({ kind, view, dt }) => { const on = kind === "goat" && !!view.goat; if (on && !g.object.visible) g.object.position.set(view.goat.x, 0, view.goat.z); g.object.visible = on && view.phase !== "out"; if (!on) return; const p = g.object.position, e = 1 - Math.exp(-dt * 8); p.x += (view.goat.x - p.x) * e; p.z += (view.goat.z - p.z) * e; const a = view.goat.ry - g.object.rotation.y; g.object.rotation.y += Math.atan2(Math.sin(a), Math.cos(a)) * e; g.update(dt); });
    b.weather("dust", [17, 3.8, 11], 0.8);
    b.marks = { A: [-1.0, 3.2, 0.6], B: [0.9, 3.2, -0.6], tuntun: [0, 3.0, 1.2], pell: [-3.2, 2.6, 1.0], goat: [3.0, 2.4, -0.9], ilka: [3.1, 2.9, -0.9], bastian: [-3.0, 3.6, 1.2], orsolo: [2.7, 2.7, -0.8], wren: [-2.4, 3.8, 1.4], sailor: [4.2, 3.2, -1.2], baker: [-4.2, 3.2, 1.2] };
  },
};
const kitchen: SceneDef = {
  env: { bg: "#2a211c", fog: ["#3a2d25", 14, 44], hemi: ["#ecd3ae", "#46301f", 1.25], key: { c: "#fff0cf", i: 1.7, at: [-5, 11, 7] }, rim: ["#ffd9a0", 0.35], cam: { dist: 8.8, pitch: 0.5 }, exposure: 1.08 },
  build(b) {
    const { k, w, d } = b;
    walls(b, 3.9, "#d9c9a0", { top: "#e6d8b2", trim: "#4f6f66", dado: "#4f8a86", dadoH: 1.35 });
    k.at({ z: -d / 2 + 0.03 }, () => { for (let y = 0; y < 3; y++) for (let i = 0; i < 26; i++) k.box(0.42, 0.4, 0.03, (i + y) % 2 ? "#5b9a94" : "#e8dcc0", { x: -w / 2 + 0.25 + i * 0.46, y: 0.06 + y * 0.44, j: 0.05 }); });
    for (let i = 0; i < 12; i++) for (let j = 0; j < 9; j++) k.box(0.97, 0.05, 0.97, (i + j) % 2 ? "#c9b48a" : "#8a5a42", { x: -5.5 + i, z: -4 + j, y: -0.05, g: 0, j: 0.06 });
    // The other side of the hatch.
    k.box(3.0, 1.3, 0.12, "#4f6f66", { x: -1.0, y: 1.5, z: -4.44 }); k.box(2.6, 1.0, 0.14, "#ffcf8a", { l: "glow", x: -1.0, y: 1.65, z: -4.43 }); k.box(3.1, 0.1, 0.5, "#6d4a2f", { x: -1.0, y: 1.42, z: -4.25 }); 
    k.bar([-2.8, 2.95, -4.1], [5.4, 2.95, -4.1], 0.025, IRON); for (let i = 0; i < 9; i++) { const x = -2.4 + i * 0.93; k.bar([x, 2.95, -4.1], [x, 2.72, -4.1], 0.01, IRON); if (i % 3 === 2) { k.box(0.05, 0.36, 0.02, IRON, { x, y: 2.36, z: -4.1 }); k.dome(0.09, IRON, { x, y: 2.34, z: -4.1, rx: PI, n: 10 }); } else { k.cyl(0.15 + (i % 2) * 0.05, 0.13 + (i % 2) * 0.05, 0.18, COPPER, { x, y: 2.5, z: -4.1, n: 14, rx: 0.2 }); k.bar([x, 2.6, -4.0], [x + 0.32, 2.62, -3.9], 0.014, IRON); } }
    k.at({ x: -5.55, z: 0.7, ry: PI / 2 }, () => shelf(k, 2.6, 2.3, { jars: true, wood: "#6d4a2f" })); b.solid(-5.6, 0.7, 0.6, 2.6);
    k.at({ x: 5.2, z: 0.6 }, () => { k.box(0.85, 0.8, 1.8, "#4f6f66"); k.box(0.95, 0.07, 1.9, "#8a8f8a", { y: 0.8 }); k.box(0.6, 0.02, 0.9, "#3b4148", { y: 0.872 }); k.pipe([[0.35, 0.87, 0], [0.35, 1.35, 0], [0.1, 1.42, 0], [0.02, 1.25, 0]], 0.028, BRASS); for (let i = 0; i < 3; i++) k.cyl(0.16, 0.12, 0.02, "#f4efe4", { x: -0.2, y: 0.88 + i * 0.025, z: 0.68 }); }); b.solid(5.2, 0.6, 1, 1.9);
    k.at({ x: -4.4, z: 3.6 }, () => { k.turn([[0.25, 0], [0.32, 0.2], [0.3, 0.5], [0.16, 0.62], [0.2, 0.68], [0.001, 0.66]], "#e8dcc0", { n: 14 }); k.at({ x: 0.6, z: 0.1 }, () => k.turn([[0.25, 0], [0.32, 0.2], [0.3, 0.5], [0.16, 0.62], [0.2, 0.68], [0.001, 0.66]], "#d9c49a", { n: 14 })); }); b.round(-4.1, 3.6, 0.65);
    for (let i = 0; i < 5; i++) k.at({ x: 3.4 + i * 0.35, y: 2.55, z: -4.2 }, () => { for (let j = 0; j < 4; j++) k.ball(0.055, i % 2 ? "#e8dcc0" : "#c8553d", { y: -j * 0.1, x: (j % 2) * 0.04, n: 7 }); });
    for (const [x, z] of [[-2.6, -1.4], [2.6, -1.2]]) { k.bar([x, 3.9, z], [x, 3.25, z], 0.012, IRON); k.cyl(0.32, 0.06, 0.2, "#4f6f66", { x, y: 3.08, z, n: 16 }); b.lamp(x, 3.0, z, "#ffd9a0", { i: 18, r: 9, glow: 1.8 }); }
    b.weather("dust", [11, 3.5, 8], 0.5);
  },
};
const cellar: SceneDef = {
  env: { bg: "#15110f", fog: ["#1d1815", 10, 32], hemi: ["#a08d78", "#2a1d14", 0.95], key: { c: "#ffd9a0", i: 1.0, at: [3, 10, 6] }, rim: ["#ffc27a", 0.4], cam: { dist: 8.2, pitch: 0.48 }, exposure: 1.2 },
  build(b) {
    const { k, w, d } = b;
    walls(b, 3.4, "#5c5048", { top: "#6a5d53" }); k.at({ z: -d / 2 }, () => stones(k, w, 3.2, "#756a5f", 0.6)); flags(k, w, d, "#5d554d", { size: 1.1 });
    for (const x of [-3.2, 3.2]) k.at({ x, z: -4.1 }, () => { for (let r = 0; r < 2; r++) for (let i = 0; i < 3 - r; i++) { k.cyl(0.36, 0.36, 0.7, "#7a5536", { rx: PI / 2, x: (i - (2 - r) / 2) * 0.76, y: 0.38 + r * 0.66, z: 0, n: 16 }); k.disc(0.33, "#8f6844", { rx: PI / 2, x: (i - (2 - r) / 2) * 0.76, y: 0.38 + r * 0.66, z: 0.705, n: 16 }); k.ring(0.34, 0.02, IRON, { x: (i - (2 - r) / 2) * 0.76, y: 0.38 + r * 0.66, z: 0.68, n: 16 }); } }); b.solid(-3.2, -4, 2.4, 1); b.solid(3.2, -4, 2.4, 1);
    for (let i = 0; i < 8; i++) k.at({ x: -4.6 + (i % 3) * 0.55, y: Math.floor(i / 3) * 0.32, z: 1.6 + (i % 2) * 0.3, ry: i }, () => k.ball(0.34, "#e2d4b0", { y: 0.2, sy: 0.6, n: 10 })); b.round(-4.1, 1.8, 0.8);
    // Marguerite, laughing at whoever holds the camera.
    k.at({ x: 0, y: 1.35, z: -4.42 }, () => { k.box(1.1, 1.3, 0.07, BRASS); k.box(0.94, 1.14, 0.08, "#c9a878", { y: 0.08, z: 0.005 }); k.ball(0.2, "#e0b48c", { y: 0.82, z: 0.05, sz: 0.25 }); k.ball(0.23, "#4a2f22", { y: 0.88, z: 0.035, sz: 0.2 }); k.box(0.5, 0.42, 0.03, "#7a3b44", { y: 0.12, z: 0.05 }); k.box(0.3, 0.34, 0.035, "#f4efe4", { y: 0.12, z: 0.055 }); k.ball(0.075, "#e0b04e", { x: 0.24, y: 0.64, z: 0.07, sz: 0.4 }); k.ball(0.05, "#e0b04e", { x: 0.24, y: 0.75, z: 0.07, sz: 0.4 }); });
    b.lamp(0, 2.9, -3.6, "#ffcf8a", { i: 10, r: 6, glow: 1.0, op: 0.3 });
    k.bar([0, 3.4, 0.4], [0, 2.75, 0.4], 0.01, IRON); k.at({ y: 2.4, z: 0.4 }, () => lantern(k)); b.lamp(0, 2.5, 0.4, "#ffb765", { i: 22, r: 10, glow: 1.6 });
    for (let i = 0; i < 6; i++) k.box(1.3, 0.2, 0.36, "#7a5f44", { x: 4.5, y: i * 0.3, z: 2.6 - i * 0.36 }); b.solid(4.6, 1.8, 1.4, 2.4);
    b.beam("#ffe9b8", 6, 0.35, 1.2, 0.25, { x: 4.4, y: 4.6, z: 0.6, rx: PI, rz: -0.35 }); b.weather("dust", [10, 3.2, 8], 1);
    b.marks = { A: [-1.0, 1.4, 0.7], B: [0.6, 1.5, -0.3], wren: [2.1, 1.0, -0.9], tuntun: [-0.2, 0.6, 1.1] };
  },
};
export const pt: Record<string, SceneDef> = { pt_market: market, pt_dining: dining, pt_kitchen: kitchen, pt_cellar: cellar };
void table; void THREE; type _ = Builder;
