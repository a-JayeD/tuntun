import * as THREE from "three";
import { type Builder, PI, type SceneDef } from "../builder";
import type { Kit } from "../kit";
import { BRASS, COPPER, IRON, PAPER, VERDIGRIS, WOOD, cobbles, dial, flags, house, lampPost, lantern, pipeRun, planks, rug, shelf, stones, table, tree, walls, window_ } from "../set";

const NAVY = "#23304a";
/** A clock face, one metre in radius, showing 8:17 unless told otherwise. */
export function clockFace(b: Builder, a: { x: number; y: number; z: number; ry?: number; s?: number }, o: { run?: () => boolean; lit?: boolean; at?: [number, number] } = {}) {
  const g = b.piece(a, (k) => { k.cyl(1.12, 1.12, 0.1, BRASS, { rx: PI / 2, n: 36 }); k.disc(1, o.lit ? "#ffeec4" : "#efe6d0", { l: o.lit ? "glow" : "solid", rx: PI / 2, z: 0.105, n: 36, j: 0 }); for (let i = 0; i < 12; i++) { const t = (i / 12) * PI * 2; k.box(i % 3 ? 0.03 : 0.06, i % 3 ? 0.12 : 0.2, 0.01, "#2f2a2c", { x: Math.sin(t) * 0.84, y: Math.cos(t) * 0.84 - 0.06, z: 0.11, l: o.lit ? "glow" : "solid" }); } });
  const hand = (len: number, w: number) => b.piece({ z: 0.13 }, (k) => { k.box(w, len, 0.015, "#2f2a2c", { l: o.lit ? "glow" : "solid", y: -0.08 }); k.ball(w * 1.1, "#2f2a2c", { l: o.lit ? "glow" : "solid", sz: 0.3 }); }, g);
  const h = hand(0.58, 0.07), m = hand(0.9, 0.05), [hh, mm] = o.at ?? [8, 17];
  let t0 = 0; b.every(({ dt, t }) => { if (o.run?.()) t0 += dt; const mins = hh * 60 + mm + t0 * 0.8; h.rotation.z = -((mins / 720) * PI * 2); m.rotation.z = -((mins / 60) * PI * 2) + (o.run?.() ? 0 : Math.max(0, Math.sin(t * 2.1) - 0.97) * -1.2); });
  return g;
}
export const gear = (k: Kit, r: number, c: string, o: { t?: number; hub?: string; n?: number } = {}) => { const t = o.t ?? 0.18, n = o.n ?? Math.max(8, Math.round(r * 14)); k.ring(r * 0.86, r * 0.13, c, { n: 34, z: t / 2 }); for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2; k.box((r * 3.4) / n, r * 0.17, t, c, { x: Math.cos(a) * r * 0.95, y: Math.sin(a) * r * 0.95, z: t / 2, rz: a - PI / 2 }); } for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; k.bar([0, 0, t / 2], [Math.cos(a) * r * 0.84, Math.sin(a) * r * 0.84, t / 2], r * 0.055, c); } k.cyl(r * 0.19, r * 0.19, t * 1.5, o.hub ?? BRASS, { rx: PI / 2, n: 16, z: -t * 0.25 }); };

const square: SceneDef = {
  env: { bg: "#1b2438", fog: ["#26324a", 18, 62], hemi: ["#8da2d0", "#332a30", 1.2], key: { c: "#c6d4f5", i: 1.35, at: [-8, 13, 8] }, rim: ["#aab8ec", 0.5], cam: { dist: 10.4, pitch: 0.42 }, exposure: 1.2 },
  build(b) {
    const { k } = b;
    b.sky("#0f1630", "#2c3a62", "#6a6480", { stars: 1, moon: [0.55, 0.45], clouds: 0.5 });
    cobbles(k, 26, 17, "#6a7184"); k.plane(110, 70, "#2c3346", { y: -0.09, z: -12, j: 0 });
    // The clock tower.
    k.at({ x: 0, z: -9.6 }, () => { k.box(4.2, 9.4, 3.6, "#6d6a78", { b: 0.06, g: 0.4 }); for (const s of [-1, 1]) k.box(0.45, 9.4, 0.45, "#847f8c", { x: s * 2.05, z: 1.75 }); k.box(4.8, 0.35, 4.2, "#847f8c", { y: 9.4 }); k.box(3.4, 2.1, 2.8, "#6d6a78", { y: 9.75 }); k.cyl(2.7, 0.05, 3.2, "#3d4a63", { y: 11.8, n: 4, ry: PI / 4, l: "flat" }); k.ball(0.14, BRASS, { y: 15.05 }); k.box(1.3, 2.3, 0.2, "#4a3528", { z: 1.82 }); k.ring(0.72, 0.12, "#847f8c", { y: 2.25, z: 1.85, arc: PI, n: 18 }); for (const y of [3.4, 5]) k.box(0.4, 0.9, 0.1, "#1b2230", { y, z: 1.8 }); });
    let run = false; clockFace(b, { x: 0, y: 7.5, z: -7.75, s: 1.35 }, { lit: true, run: () => run }); b.lamp(0, 7.5, -7, "#ffe6a8", { i: 22, r: 14, glow: 5.5, op: 0.3, flicker: 0 }); b.on("reset", () => { run = false; }); void run;
    const hs = ["#5b6f8f", "#8a6472", "#6f7d6a", "#94785a", "#5f6f7f", "#7f6a86"]; hs.forEach((c, i) => k.at({ x: i < 3 ? -12 + i * 3.7 : 4.7 + (i - 3) * 3.7, z: -9 }, () => house(k, 3.4, 4.4 + (i % 3) * 0.7, c, { roof: "#38405a", lit: 0.5, door: ["#7d3b34", "#3d5a63", "#c9a14a"][i % 3], sign: i === 2 ? "#c9973f" : i === 4 ? "#5d9384" : undefined })));
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.at({ x: s * 14.6, z: -5 + i * 4.4, ry: -s * PI / 2 }, () => house(k, 3.6, 4.6 + (i % 2) * 0.8, hs[(i + (s > 0 ? 2 : 0)) % 6], { roof: "#38405a", lit: 0.4 }));
    for (const [x, z] of [[-7.4, -5.4], [7.4, -5.4], [-7.6, 6], [7.8, 6.2]]) { k.at({ x, z }, () => lampPost(k, 3.2)); b.round(x, z, 0.2); b.lamp(x, 3.1, z, "#ffcf8f", { i: 14, r: 9, glow: 2.2, op: 0.6 }); }
    // The iron grating, and one kettle's worth of steam.
    k.cyl(0.9, 0.9, 0.05, IRON, { x: -1.4, z: -0.6, y: -0.02, n: 24 }); for (let i = 0; i < 7; i++) k.box(0.07, 0.07, 1.7 * Math.sqrt(1 - ((i - 3) / 3.6) ** 2), "#15181f", { x: -1.4 - 0.72 + i * 0.24, z: -0.6, y: 0.0 }); const st = b.lamp(-1.4, 0.4, -0.6, "#7fb8e8", { fake: true, glow: 2.8, op: 0.35, flicker: 0.3 }); void st;
    k.at({ x: 9.6, z: 3.6 }, () => tree(k, 4, { leaf: ["#4a5f5a", "#56705f"] })); b.round(9.6, 3.6, 0.4); k.at({ x: -10.4, z: 5.6 }, () => tree(k, 4.2, { leaf: ["#4a5f5a", "#56705f"] })); b.round(-10.4, 5.6, 0.4);
    // Things people put down on their way to the sea.
    k.at({ x: 3.4, z: 5.6 }, () => { k.ball(0.09, "#d98fa0", { y: 0.05, sz: 1.9, sy: 0.6 }); k.ball(0.09, "#d98fa0", { x: 0.25, y: 0.05, z: 0.4, sz: 1.9, sy: 0.6, ry: 0.4 }); }); k.at({ x: -4.8, z: 5.2, ry: 0.6 }, () => { k.cyl(0.02, 0.02, 0.9, IRON, { rz: PI / 2, x: 0.45, y: 0.05 }); k.cyl(0.4, 0.04, 0.3, "#4b62a0", { rz: PI / 2, x: -0.1, y: 0.22, n: 10 }); }); k.box(0.34, 0.03, 0.24, PAPER, { x: 5.6, z: 2.4, ry: 0.5 });
    b.solid(0, -8, 26, 1.4); b.weather("motes", [25, 4, 16], 0.7);
    b.marks = { A: [-1.3, 3.2, 0.6], B: [0.4, 3.4, -0.4], tuntun: [-0.4, 3.0, 1.3], ilka: [2.0, 2.4, -0.7], orsolo: [3.2, 2.9, -1.0], pell: [-3.0, 2.6, 1.0], magistrate: [1.2, 4.1, -0.4], bastian: [-4.2, 3.2, 1.2] };
  },
};
const archive: SceneDef = {
  env: { bg: "#1c1d24", fog: ["#262730", 14, 44], hemi: ["#a3a8c0", "#33261c", 1.1], key: { c: "#e6dcf0", i: 1.3, at: [5, 11, 7] }, rim: ["#b6b8e0", 0.4], cam: { dist: 9.4, pitch: 0.47 }, exposure: 1.18 },
  build(b) {
    const { k, w, d } = b;
    walls(b, 4.4, "#454a60", { top: "#545a72", trim: "#3a2a20", dado: "#4a3528", dadoH: 1.3 }); planks(k, w, d, ["#6d4a35", "#614230", "#78533b"], { along: "z" });
    // Filing cabinets to the ceiling; one drawer always a little open.
    for (const x of [-6.4, -4.6, 4.6, 6.4]) { k.at({ x, z: -d / 2 + 0.4 }, () => { k.box(1.6, 3.0, 0.7, "#5c4636"); for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) { const o = (r * 3 + c + Math.round(x)) % 9 === 0 ? 0.18 : 0; k.box(0.47, 0.5, 0.06, "#7a5f48", { x: (c - 1) * 0.5, y: 0.12 + r * 0.56, z: 0.35 + o }); k.box(0.2, 0.09, 0.02, PAPER, { x: (c - 1) * 0.5, y: 0.42 + r * 0.56, z: 0.39 + o }); k.ball(0.028, BRASS, { x: (c - 1) * 0.5, y: 0.28 + r * 0.56, z: 0.4 + o, n: 6 }); } }); b.solid(x, -d / 2 + 0.4, 1.7, 0.9); }
    for (const z of [-1.4, 1.6]) { k.at({ x: -w / 2 + 0.26, z, ry: PI / 2 }, () => shelf(k, 2.6, 3.1, { fill: 0.95 })); k.at({ x: w / 2 - 0.26, z, ry: -PI / 2 }, () => shelf(k, 2.6, 3.1, { fill: 0.95 })); }
    k.at({ x: 0, z: -d / 2 }, () => window_(k, 1.4, 0.7, "#3a2a20", "#4a5f9a", { y: 3.0, bars: [4, 1] }));
    rug(k, 5.4, 3.4, "#33425f", "#c9973f", "#e8dfcf");
    for (const x of [-4.4, 4.4]) { k.at({ x, z: 3.3 }, () => { table(k, 2.0, 0.85, 0.78, "#5c3f29"); for (let i = 0; i < 3; i++) k.box(0.34, 0.02, 0.26, PAPER, { x: -0.5 + i * 0.4, y: 0.78 + i * 0.004, ry: i * 0.3 }); k.cyl(0.09, 0.09, 0.02, BRASS, { x: 0.7, y: 0.78 }); k.bar([0.7, 0.8, 0], [0.7, 1.15, 0], 0.014, BRASS); k.cyl(0.08, 0.17, 0.12, "#3f7a5d", { x: 0.7, y: 1.13, n: 14, rx: 0.15 }); }); b.solid(x, 3.3, 2.1, 1); b.lamp(x + 0.7, 1.1, 3.35, "#c9f0b0", { i: 6, r: 5, glow: 1.1 }); }
    for (const x of [-2.6, 2.6]) { k.bar([x, 4.4, -0.6], [x, 3.35, -0.6], 0.012, IRON); k.cyl(0.36, 0.08, 0.2, "#3f7a5d", { x, y: 3.18, z: -0.6, n: 16 }); b.lamp(x, 3.1, -0.6, "#ffdca0", { i: 20, r: 10, glow: 1.8 }); }
    b.weather("dust", [15, 4, 10], 0.9); b.marks = { A: [-1, 2, 0.5], B: [1, 2, -0.5] };
  },
};
const workshop: SceneDef = {
  env: { bg: "#1e1916", fog: ["#2a221d", 12, 40], hemi: ["#b8a890", "#33241a", 1.15], key: { c: "#ffe2b4", i: 1.5, at: [5, 11, 7] }, rim: ["#ffcf94", 0.4], cam: { dist: 8.6, pitch: 0.47 }, exposure: 1.15 },
  build(b) {
    const { k, w, d } = b;
    walls(b, 4, "#5f5548", { top: "#70654f", trim: "#3a2a20", dado: "#4a3528", dadoH: 1.2 }); planks(k, w, d, ["#7a5b42", "#6d5038", "#86664a"], { along: "x" });
    // Every wall ticks, slightly differently.
    const cs: [number, number, number][] = [[-4.6, 2.9, 0.42], [-3.3, 2.3, 0.3], [-2.1, 3.0, 0.36], [-0.7, 2.5, 0.52], [0.9, 3.05, 0.3], [1.9, 2.4, 0.38], [3.2, 2.9, 0.46], [4.6, 2.35, 0.32]]; cs.forEach(([x, y, s], i) => { clockFace(b, { x, y, z: -d / 2 + 0.05, s }, { at: [(i * 5) % 12, (i * 23) % 60], run: () => true }); if (i % 2) { const p = b.piece({ x, y: y - s, z: -d / 2 + 0.12 }, (kk) => { kk.bar([0, 0, 0], [0, -0.45, 0], 0.012, BRASS); kk.cyl(0.09, 0.09, 0.03, BRASS, { y: -0.5, rx: PI / 2 }); }); b.every(({ t }) => { p.rotation.z = Math.sin(t * 3.4 + i) * 0.3; }); } });
    k.at({ x: 0, z: -3.75 }, () => { table(k, 5.2, 0.9, 0.86, "#5c3f29"); for (let i = 0; i < 9; i++) k.at({ x: -2.2 + i * 0.52, y: 0.88, z: -0.1 + (i % 3) * 0.13, rx: -PI / 2 }, () => gear(k, 0.08 + (i % 3) * 0.05, [BRASS, COPPER, IRON][i % 3], { t: 0.03, n: 9 })); k.bar([1.2, 0.9, 0.2], [1.6, 0.92, 0.1], 0.012, IRON); k.cyl(0.14, 0.1, 0.16, "#b9653f", { x: 2.2, y: 0.86 }); for (let i = 0; i < 5; i++) k.bar([2.2 + Math.cos(i) * 0.05, 1.0, Math.sin(i) * 0.05], [2.2 + Math.cos(i) * 0.12, 1.3, Math.sin(i) * 0.1], 0.008, i % 2 ? IRON : "#8a6844"); }); b.solid(0, -3.8, 5.4, 1);
    k.at({ x: -5.55, z: -1.4, ry: PI / 2 }, () => shelf(k, 2, 2.6, { jars: true })); b.solid(-5.6, -1.4, 0.6, 2.1); k.at({ x: 5.55, z: 0.6, ry: -PI / 2 }, () => shelf(k, 2, 2.8, { fill: 0.7 })); b.solid(5.6, 0.6, 0.6, 2.1);
    k.at({ x: 0.0, z: 3.2 }, () => rug(k, 3, 1.8, "#6b3a31", "#c9973f", "#e8dfcf"));
    k.at({ x: -3.6, z: 3.5, ry: 0.6 }, () => { k.box(0.8, 0.42, 0.75, "#7a3b34", { y: 0.12, b: 0.06 }); k.box(0.85, 0.75, 0.2, "#7a3b34", { y: 0.4, z: -0.35, b: 0.06 }); for (const s of [-1, 1]) k.box(0.18, 0.5, 0.75, "#6b322c", { x: s * 0.44, y: 0.2, b: 0.05 }); }); b.round(-3.6, 3.5, 0.55);
    for (const x of [-2.4, 2.4]) { k.bar([x, 4, 0.4], [x, 3.1, 0.4], 0.012, IRON); k.at({ x, y: 2.75, z: 0.4 }, () => lantern(k)); b.lamp(x, 2.85, 0.4, "#ffc27a", { i: 18, r: 9, glow: 1.6 }); }
    b.weather("dust", [11, 3.6, 8], 0.8); b.marks = { A: [-1.4, 1.8, 0.7], B: [0.2, 2.0, -0.2], pell: [2.0, 1.6, -0.8], tuntun: [-0.5, 1.2, 1.1] };
  },
};
const under: SceneDef = {
  env: { bg: "#11161f", fog: ["#18202c", 14, 46], hemi: ["#7f96b8", "#2c2018", 1.0], key: { c: "#ffd79a", i: 1.4, at: [6, 13, 8] }, rim: ["#8fb8e8", 0.45], cam: { dist: 10.2, pitch: 0.42 }, exposure: 1.2 },
  build(b) {
    const { k, w, d } = b;
    walls(b, 6.4, "#39424f", { top: "#4a5564" }); k.at({ z: -d / 2 }, () => stones(k, w, 6.2, "#515c6a", 0.55)); flags(k, w, d, "#4b5461", { size: 1.4 });
    // The clock beneath the clock.
    const specs: [number, number, number, number, string, number][] = [[0, 3.3, -5.3, 1.9, BRASS, 1], [-2.75, 4.5, -5.45, 1.15, COPPER, -1.65], [2.7, 4.4, -5.45, 1.1, COPPER, -1.73], [-3.0, 1.9, -5.5, 1.25, IRON, -1.52], [3.05, 1.85, -5.5, 1.3, IRON, -1.46], [-5.3, 3.2, -5.6, 1.6, "#8a6a3a", 1.1], [5.4, 3.3, -5.6, 1.6, "#8a6a3a", 1.1], [-7.4, 4.6, -5.5, 0.95, BRASS, -1.8], [7.4, 4.5, -5.5, 0.95, BRASS, -1.8]];
    const gs = specs.map(([x, y, z, r, c, v]) => ({ g: b.piece({ x, y, z }, (kk) => gear(kk, r, c, { t: 0.22 })), v }));
    let pace = 0.06; b.every(({ dt, view, kind, cue, calm }) => { const want = kind === "clockwork" ? (view.phase === "hold" ? 0.5 : 0.12) : cue ? 0.3 : 0.22; pace += (want - pace) * dt; gs.forEach((g) => { g.g.rotation.z += g.v * pace * dt * (calm ? 0.4 : 1); }); pend.rotation.z = Math.sin(performance.now() / 1000 * 1.35) * 0.22; });
    const pend = b.piece({ x: 0, y: 6.2, z: -4.7 }, (kk) => { kk.bar([0, 0, 0], [0, -3.9, 0], 0.045, BRASS); kk.cyl(0.62, 0.62, 0.14, BRASS, { y: -4.3, rx: PI / 2, n: 28 }); kk.ring(0.45, 0.03, "#f2cf7c", { y: -4.3, z: 0.15 }); kk.ball(0.16, "#8fd6ff", { l: "glow", y: -4.3, z: 0.16, sz: 0.5 }); });
    b.lamp(0, 2.0, -4.0, "#8fc8ff", { i: 14, r: 9, glow: 2.4, op: 0.4 });
    // The great spool that knows every name.
    for (const s of [-1, 1]) { const r = b.piece({ x: s * 7.2, y: 1.6, z: -2.6, ry: -s * 0.8 }, (kk) => { kk.cyl(0.95, 0.95, 0.06, "#c9ced1", { rx: PI / 2, n: 30 }); for (let i = 0; i < 3; i++) kk.cyl(0.24, 0.24, 0.08, "#1b2230", { x: Math.cos(i * 2.094) * 0.55, y: Math.sin(i * 2.094) * 0.55, rx: PI / 2 }); kk.cyl(0.7, 0.7, 0.16, "#4a2f22", { rx: PI / 2, z: -0.16, n: 26 }); kk.cyl(0.12, 0.12, 0.2, BRASS, { rx: PI / 2 }); }); b.every(({ dt }) => { r.children.forEach((c) => (c.rotation.z += dt * 0.7 * s)); }); k.box(0.5, 1.4, 0.5, IRON, { x: s * 7.3, z: -2.9 }); b.round(s * 7.2, -2.7, 0.8); }
    pipeRun(k, [[-9, 5.4, -5.8], [-8.4, 5.4, -5.8], [-8.4, 0.3, -5.8]], 0.1, VERDIGRIS); pipeRun(k, [[9, 5.4, -5.8], [8.4, 5.4, -5.8], [8.4, 0.3, -5.8]], 0.1, VERDIGRIS);
    k.ring(2.2, 0.04, BRASS, { y: 0.01, z: 0.8, rx: PI / 2, n: 48 }); for (let i = 0; i < 18; i++) { const a = (i / 18) * PI * 2; k.disc(0.11, i % 18 < 4 ? "#ffcf5e" : "#8a7a5e", { l: i < 4 ? "glow" : "solid", x: Math.sin(a) * 1.95, z: 0.8 + Math.cos(a) * 1.95, y: 0.015, n: 12 }); }
    k.at({ x: -6.6, z: 3.8 }, () => { table(k, 1.5, 0.8, 0.78); k.cyl(0.2, 0.16, 0.22, COPPER, { y: 0.78, x: -0.2 }); k.cyl(0.1, 0.07, 0.07, "#f4efe4", { y: 0.78, x: 0.3 }); }); b.solid(-6.6, 3.8, 1.6, 0.9);
    for (const x of [-5.6, 5.6]) { k.bar([x, 6.4, 0], [x, 3.4, 0], 0.012, IRON); k.at({ x, y: 3.05, z: 0 }, () => lantern(k)); b.lamp(x, 3.2, 0, "#ffc27a", { i: 20, r: 11, glow: 1.7 }); }
    b.weather("motes", [17, 5, 11], 0.9); b.marks = { A: [-1.3, 2.2, 0.6], B: [0.1, 2.4, -0.2], finch: [1.7, 1.9, -0.8], tuntun: [-0.6, 1.8, 1.2], ilka: [3.0, 2.4, -1], pell: [-3, 2.2, 1] };
  },
};
export const ct: Record<string, SceneDef> = { ct_square: square, ct_archive: archive, ct_workshop: workshop, ct_under: under };
void NAVY; void WOOD; void dial; void THREE;
