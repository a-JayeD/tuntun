import * as THREE from "three";
import { type Builder, PI, type SceneDef } from "../builder";
import type { Kit } from "../kit";
import { Person } from "../actors/person";
import { DEFAULT_LOOK } from "@tuntun/protocol";
import { BRASS, COPPER, IRON, PAPER, fern, flags, planks, rocks, rug, table, tree, walls, window_ } from "../set";
import { gear } from "./ct";

const PLUM = "#4a2f4a", TEAL = "#7fd6cc", CREAM = "#e8dfcf";
const chandelier = (k: Kit, r = 0.8, lit = true) => { k.bar([0, 0, 0], [0, 1.4, 0], 0.02, BRASS); k.turn([[0.03, 0.2], [0.12, 0.1], [0.05, 0], [0.09, -0.12], [0.001, -0.2]], BRASS, { n: 12 }); for (const [rr, y, n] of [[r, 0, 10], [r * 0.6, 0.32, 6]] as const) { k.ring(rr, 0.022, BRASS, { y, rx: PI / 2, n: 30 }); for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2, x = Math.cos(a) * rr, z = Math.sin(a) * rr; k.cyl(0.022, 0.022, 0.12, CREAM, { x, y: y + 0.02, z, n: 6 }); if (lit) k.ball(0.032, "#ffe2a0", { l: "glow", x, y: y + 0.18, z, sy: 1.6, n: 7 }); k.ball(0.026, "#cfeaf0", { l: "glass", x, y: y - 0.08, z, n: 6 }); k.bar([0, y + 0.12, 0], [x, y, z], 0.009, BRASS, { n: 4 }); } } };
const column = (k: Kit, h: number, c = CREAM) => { k.box(0.62, 0.2, 0.62, c); k.turn([[0.27, 0.2], [0.29, 0.28], [0.22, 0.36], [0.2, h * 0.6], [0.18, h - 0.45], [0.27, h - 0.3], [0.3, h - 0.18]], c, { n: 16 }); k.box(0.66, 0.18, 0.66, BRASS, { y: h - 0.18 }); };
const portrait = (k: Kit, w: number, h: number, i: number) => { k.box(w, h, 0.07, BRASS); k.box(w - 0.14, h - 0.14, 0.08, ["#3a4a4a", "#4a3a44", "#3f4a38"][i % 3], { y: 0.07 }); k.ball(w * 0.16, ["#d9b48c", "#b98a64", "#8a5a3f"][i % 3], { y: h * 0.62, z: 0.06, sz: 0.25, sy: 1.15 }); k.ball(w * 0.18, ["#4a3528", "#d9d3cb", "#2a201c"][i % 3], { y: h * 0.7, z: 0.045, sz: 0.2, sy: 0.9 }); k.cut([[-w * 0.3, 0], [w * 0.3, 0], [w * 0.12, h * 0.36], [-w * 0.12, h * 0.36]], 0.02, ["#7a3b44", "#3e5a63", "#5d4a6b"][(i * 2) % 3], { y: 0.09, z: 0.06 }); };
const paper = (b: Builder, h: number, c: string, motif: string) => { const { k, w, d } = b; k.at({ z: -d / 2 + 0.012 }, () => { for (let r = 0; r < Math.floor((h - 1.5) / 0.62); r++) for (let i = 0; i < w / 0.7; i++) k.cut([[0, -0.11], [0.07, 0], [0, 0.11], [-0.07, 0]], 0.006, motif, { x: -w / 2 + 0.35 + i * 0.7 + (r % 2) * 0.35, y: 1.65 + r * 0.62, j: 0 }); }); void c; };
/** Guests who have been waiting for the music since the nineteenth of October. */
function ghosts(b: Builder, spots: [number, number][], when: (kind: string | null) => boolean) {
  const ps = spots.map(([x, z], i) => { const p = new Person({ look: { ...DEFAULT_LOOK, hair: (i * 3) % 8, outfit: "evening", build: i % 3, height: (i + 1) % 3, extra: 0 }, npc: { ghost: true, top: "#7fb7b3", bottom: "#5f9593", trim: "#e8f4ea" } }, b.q === "high" ? "medium" : b.q); b.add(p.object, { x, z }); return { p, x, z, i }; });
  b.every(({ t, dt, kind }) => { const on = when(kind); for (const g of ps) { g.p.object.visible = on; if (!on) continue; const pair = Math.floor(g.i / 2), a = t * 0.5 + pair * 2, side = g.i % 2 ? PI : 0; g.p.object.position.set(g.x + Math.cos(t * 0.21 + pair * 1.7) * 0.9 + Math.cos(a + side) * 0.36, Math.sin(t + g.i) * 0.03, g.z + Math.sin(t * 0.17 + pair) * 0.6 + Math.sin(a + side) * 0.36); g.p.object.rotation.y = -a - side - PI / 2; g.p.anim = "dance"; g.p.update(dt); } });
}

const cliff: SceneDef = {
  env: { bg: "#1a2130", fog: ["#2a3448", 16, 60], hemi: ["#8b9cc4", "#2f2830", 1.15], key: { c: "#c9d2f2", i: 1.35, at: [-7, 13, 9] }, rim: ["#a9b4ea", 0.5], cam: { dist: 11, pitch: 0.32 }, exposure: 1.2 },
  build(b) {
    const { k } = b;
    b.sky("#0e1428", "#33385c", "#80708a", { stars: 1, moon: [-0.45, 0.42], clouds: 0.8 });
    k.plane(50, 24, "#4a5548", { z: -3, y: -0.02, j: 0 }); for (let i = 0; i < 26; i++) k.disc(k.range(0.7, 2.2), k.pick(["#525f4e", "#444f45", "#5a6654"]), { x: k.range(-14, 14), z: k.range(-6, 8), y: -0.015 + i * 0.0005, n: 14, sz: 0.6 });
    for (let i = 0; i < 9; i++) k.box(1.9, 0.05, 0.7, "#7d7f8c", { z: 7 - i * 0.95, x: Math.sin(i * 1.3) * 0.12, y: -0.02, ry: Math.sin(i) * 0.05, b: 0.02 });
    // The Bellwether, which is not lit, and then is.
    k.at({ z: -7.6 }, () => { k.box(17, 7.2, 4, "#6b5a70", { g: 0.45, b: 0.05 }); k.box(17.6, 0.3, 4.6, "#8a7a8c", { y: 7.2 }); k.cut([[-8.9, 0], [8.9, 0], [6.6, 1.9], [-6.6, 1.9]], 4.4, "#3a3f5a", { y: 7.45 }); for (const s of [-1, 1]) { k.cyl(1.7, 1.7, 9.2, "#74627a", { x: s * 8.6, z: 1, n: 16, g: 0.4 }); k.cyl(2.1, 0.05, 3.2, "#3a3f5a", { x: s * 8.6, y: 9.2, z: 1, n: 16 }); k.ball(0.14, BRASS, { x: s * 8.6, y: 12.5, z: 1 }); } k.box(4.2, 0.4, 2.6, "#8a7a8c", { y: 3.1, z: 2.9 }); for (const x of [-1.8, 1.8]) k.at({ x, z: 3.9 }, () => column(k, 3.1, "#a99aa8")); k.box(2.4, 2.6, 0.2, "#3a2a20", { z: 2.02 }); for (const s of [-1, 1]) { k.box(1.05, 2.4, 0.12, "#5c3a38", { x: s * 0.56, z: 2.1 }); k.box(0.7, 1.2, 0.03, "#ffcf8a", { l: "glow", x: s * 0.56, y: 0.95, z: 2.17 }); k.ball(0.05, BRASS, { x: s * 0.12, y: 1.15, z: 2.2 }); } for (let i = 0; i < 4; i++) k.box(5 - i * 0.5, 0.16, 0.45, "#8a7a8c", { y: i * 0.05 - 0.1, z: 5.2 - i * 0.42 }); });
    const wins = Array.from({ length: 24 }, (_, i) => { const r = Math.floor(i / 8), x = -6.6 + (i % 8) * 1.88; k.at({ x, y: 1.6 + r * 1.95 + (r ? 0.3 : 0), z: -5.56 }, () => { if (Math.abs(x) > 2.6 || r) { k.box(0.95, 1.35, 0.08, "#a99aa8"); k.box(0.76, 1.16, 0.1, "#1f2638", { y: 0.09 }); k.box(0.04, 1.16, 0.13, "#a99aa8", { y: 0.09 }); } }); return Math.abs(x) > 2.6 || r ? b.piece({ x, y: 1.69 + r * 1.95 + (r ? 0.3 : 0), z: -5.49 }, (kk) => { kk.box(0.33, 1.14, 0.02, "#8fe0d4", { l: "glow", x: -0.19 }); kk.box(0.33, 1.14, 0.02, "#8fe0d4", { l: "glow", x: 0.19 }); }) : null; });
    b.every(({ t }) => wins.forEach((w, i) => { if (w) w.visible = Math.sin(t * 0.33 + i * 2.9) > 0.35; }));
    k.box(3.0, 0.6, 0.12, "#2f2a2c", { y: 3.55, z: -3.4 }); for (let i = 0; i < 9; i++) k.ball(0.055, "#ffcf70", { l: "glow", x: -1.2 + i * 0.3, y: 3.85, z: -3.32, n: 7 }); b.lamp(0, 2.6, -3.6, "#ffc88a", { i: 22, r: 11, glow: 2.6, op: 0.4 });
    // A small brass bell, ringing politely.
    const bell = b.piece({ x: 0, y: 6.2, z: -5.3 }, (kk) => { kk.turn([[0.04, 0], [0.16, -0.06], [0.22, -0.3], [0.34, -0.5], [0.3, -0.5]], BRASS, { n: 18 }); kk.ball(0.07, IRON, { y: -0.5 }); }); b.every(({ t }) => { bell.rotation.z = Math.sin(t * 2.2) * 0.35; });
    k.at({ x: 9.5, z: 4 }, () => { for (const s of [-0.6, 0.6]) k.bar([s, 0.05, -1], [s + 6, -4, 5], 0.05, IRON); k.box(1.9, 1.7, 2.6, "#a9604a", { y: 0.3, rz: -0.1 }); k.box(2.1, 0.15, 2.8, "#3a3f5a", { y: 2.0, rz: -0.1 }); for (const z of [-0.7, 0.3]) k.box(1.94, 0.7, 0.75, "#ffcf8a", { l: "glow", y: 1.05, z, rz: -0.1 }); }); b.solid(9.6, 4, 2.4, 3); b.lamp(9.4, 1.6, 5.6, "#ffc27a", { i: 9, r: 7, glow: 1.4, op: 0.3 });
    for (const [x, z, h] of [[-11.5, -3, 5], [-12.8, 1.5, 4.4], [12.4, -2.6, 5.2], [-9.4, 5.4, 3.6]]) { k.at({ x, z }, () => { k.bar([0, 0, 0], [0.2, h * 0.6, 0], 0.12, "#4a3f3a"); for (let i = 0; i < 7; i++) k.bar([0.1, h * (0.3 + i * 0.045), 0], [Math.cos(i * 2.4) * 1.3, h * (0.6 + (i % 3) * 0.13), Math.sin(i * 2.4) * 0.9], 0.045, "#4a3f3a"); }); b.round(x, z, 0.3); }
    b.water(150, 80, { deep: "#141d33", shallow: "#3d5270", amp: 0.5, seg: 50 }, { y: -9, z: 40 }); rocks(k, 14, 13, 7.5, 2, "#5c5f6c", [0.3, 1]); rocks(k, 10, -13, 7, 2, "#5c5f6c", [0.3, 1]);
    b.weather("motes", [26, 5, 14], 0.8); b.marks = { A: [-1.2, 2.6, 2.6], B: [0.5, 2.8, -2.7], tuntun: [-0.3, 2.2, 1.3], "eye-lights-on": [0, 9, 2], "at-lights-on": [0, -6, 3.6], "eye-title": [-7, 9, 2.2], "at-title": [1, -7, 4] };
  },
};
const lobby: SceneDef = {
  env: { bg: "#1f1722", fog: ["#2c202e", 16, 50], hemi: ["#b8a2bc", "#33201f", 1.15], key: { c: "#ffe0b8", i: 1.4, at: [6, 13, 8] }, rim: ["#a9e0d8", 0.4], cam: { dist: 9.8, pitch: 0.45 }, exposure: 1.16 },
  build(b) {
    const { k, w, d } = b;
    walls(b, 5.6, "#5c3a50", { top: "#6f4a60", trim: "#3a2520", dado: "#4a2f2a", dadoH: 1.4 }); paper(b, 4.6, PLUM, "#8a5f74");
    for (let i = 0; i < 20; i++) for (let j = 0; j < 13; j++) k.box(0.985, 0.05, 0.985, (i + j) % 2 ? "#cbbfae" : "#4a4148", { x: -9.5 + i, z: -6 + j, y: -0.05, g: 0, j: 0.06 });
    k.plane(2.6, 11, "#8a2f38", { y: 0.012, z: 1.0, j: 0 }); for (const s of [-1, 1]) k.plane(0.12, 11, BRASS, { x: s * 1.15, y: 0.016, z: 1.0, j: 0 });
    // Grand stairs on both sides of the desk.
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { k.box(0.52, 0.26 * (i + 1), 1.8, "#6d4a3a", { x: s * (4.0 + i * 0.5), z: -5.4 }); k.box(0.54, 0.03, 1.1, "#8a2f38", { x: s * (4.0 + i * 0.5), y: 0.26 * (i + 1), z: -5.4 }); k.turn([[0.03, 0], [0.05, 0.2], [0.025, 0.45], [0.045, 0.75]], BRASS, { x: s * (4.0 + i * 0.5), y: 0.26 * (i + 1), z: -4.55, n: 7 }); } for (const s of [-1, 1]) { k.bar([s * 3.8, 1.0, -4.55], [s * 8.2, 3.3, -4.55], 0.06, "#3a2520"); b.solid(s * 6.2, -5.4, 4.9, 2); }
    k.at({ z: -6.3 }, () => { k.box(4.2, 2.6, 0.3, "#4a2f2a", { y: 0.9 }); for (let r = 0; r < 5; r++) for (let i = 0; i < 11; i++) { k.box(0.32, 0.4, 0.05, "#2a1b1c", { x: -1.8 + i * 0.36, y: 1.05 + r * 0.47, z: 0.15 }); if ((i * 7 + r * 3) % 4) k.bar([-1.8 + i * 0.36, 1.35 + r * 0.47, 0.2], [-1.8 + i * 0.36, 1.18 + r * 0.47, 0.2], 0.012, BRASS, { n: 5 }); } });
    for (const x of [-9.0, -3.1, 3.1, 9.0]) k.at({ x, z: -4.0 }, () => column(k, 5.4, "#cbbfae")); for (const x of [-3.1, 3.1]) b.round(x, -4, 0.4);
    b.piece({ y: 4.0, z: -0.6 }, (kk) => chandelier(kk, 1.1), undefined, false); b.lamp(0, 4.1, -0.6, "#ffd9a0", { i: 34, r: 15, glow: 4, op: 0.4 });
    for (const x of [-8.6, 8.6]) { k.at({ x, z: 0.2 }, () => { k.cyl(0.32, 0.4, 0.5, "#8a5f4a", { n: 14 }); k.at({ y: 0.5, s: 1.3 }, () => { for (let i = 0; i < 9; i++) k.at({ ry: i * 0.7 }, () => { k.pipe([[0, 0, 0], [0.18, 0.55, 0], [0.55, 0.85, 0], [0.8, 0.72, 0]], 0.012, "#4f6a4c", { n: 4 }); for (let j = 1; j < 7; j++) k.box(0.02, 0.008, 0.3 * (1 - j / 9), "#5f7d58", { x: 0.12 + j * 0.1, y: 0.4 + Math.sin(j * 0.55) * 0.42, b: 0.001 }); }); }); }); b.round(x, 0.2, 0.5); }
    k.at({ x: 5.2, z: 4.4, ry: -0.6 }, () => { k.box(1.7, 0.4, 0.75, "#3f6f6a", { y: 0.14, b: 0.07 }); k.box(1.7, 0.6, 0.2, "#3f6f6a", { y: 0.4, z: -0.33, b: 0.07 }); for (const s of [-1, 1]) k.cyl(0.13, 0.13, 0.75, "#386360", { rx: PI / 2, x: s * 0.82, y: 0.56, z: -0.37, n: 12 }); }); b.round(5.2, 4.4, 0.85);
    for (const s of [-1, 1]) b.lamp(s * 6, 3.2, -4.2, TEAL, { i: 8, r: 9, glow: 1.2, op: 0.25 });
    b.weather("motes", [19, 5, 12], 1); b.marks = { A: [-1.2, 2.2, 2.4], B: [0.6, 2.4, -2.6], receptionist: [0, -3.4, 0], tuntun: [-0.2, 1.8, 1.2] };
  },
};
/** Two rooms in one place: one player stands in the dust, the other in the evening it remembers. */
const parlour: SceneDef = {
  env: { bg: "#1d1a20", fog: ["#2a2530", 12, 40], hemi: ["#b0a8c0", "#33251f", 1.1], key: { c: "#f0e0d8", i: 1.3, at: [5, 11, 7] }, rim: ["#b8dcd8", 0.4], cam: { dist: 8.6, pitch: 0.46 }, exposure: 1.15 },
  build(b) {
    const { k, w, d } = b;
    walls(b, 4.2, "#4f5a4f", { top: "#5f6b5c", trim: "#3a2520", dado: "#4a2f2a", dadoH: 1.2 }); paper(b, 4, "", "#7a8a6c"); planks(k, w, d, ["#6d4a35", "#7a553d", "#614230"], { along: "x" }); rug(k, 5, 3, "#6b3a4a", "#c9973f", CREAM);
    for (const x of [-3.9, 3.9]) { k.at({ x, z: -d / 2 }, () => window_(k, 1.3, 2.0, "#3a2520", "#4a5a7a", { y: 1.0, arch: true })); for (const s of [-1, 1]) k.box(0.36, 3.1, 0.14, "#7a3b44", { x: x + s * 0.95, y: 0.4, z: -4.35 }); }
    k.at({ x: -5.3, z: 0.4, ry: PI / 2 }, () => { k.box(2.2, 1.5, 0.5, "#8a7f78"); k.box(1.1, 0.9, 0.52, "#15110f"); k.box(2.5, 0.14, 0.75, CREAM, { y: 1.5 }); k.box(1.4, 1.2, 0.06, BRASS, { y: 1.75, z: -0.15 }); k.box(1.2, 1.0, 0.07, "#8fa8b0", { y: 1.85, z: -0.14 }); }); b.solid(-5.4, 0.4, 0.9, 2.4);
    k.at({ x: 3.9, z: 2.6, ry: -0.7 }, () => { k.box(0.85, 0.4, 0.75, "#5f7a6a", { y: 0.14, b: 0.07 }); k.box(0.85, 0.8, 0.2, "#5f7a6a", { y: 0.4, z: -0.35, b: 0.07 }); }); b.round(3.9, 2.6, 0.55); k.at({ x: -3.4, z: 3.0, ry: 0.6 }, () => { k.box(0.85, 0.4, 0.75, "#5f7a6a", { y: 0.14, b: 0.07 }); k.box(0.85, 0.8, 0.2, "#5f7a6a", { y: 0.4, z: -0.35, b: 0.07 }); }); b.round(-3.4, 3, 0.55);
    b.piece({ y: 3.3, z: -0.6 }, (kk) => chandelier(kk, 0.6), undefined, false);
    const dust = b.piece({}, (kk) => { for (let i = 0; i < 5; i++) { const a: [number, number, number] = [-5.8 + i * 2.6, 4.1, -4.4]; for (let j = 0; j < 4; j++) kk.bar(a, [a[0] + (j - 1.5) * 0.35, 3.3 - (j % 2) * 0.3, -4.38], 0.006, "#c9c9d0", { n: 4 }); } kk.cut([[-0.9, 0], [0.9, 0], [0.7, 0.9], [-0.7, 0.9]], 0.5, "#b9b6b0", { x: 3.9, z: 2.6, ry: -0.7, y: 0.1 }); for (let i = 0; i < 9; i++) kk.box(0.3, 0.01, 0.2, PAPER, { x: kk.range(-3, 3), z: kk.range(0.6, 3.6), ry: i }); });
    const gold = b.piece({}, (kk) => { for (let i = 0; i < 5; i++) kk.cyl(0.1 - i * 0.012, 0, 0.42, i % 2 ? "#ffcf5e" : "#ff8a3a", { l: "glow", x: -5.1, z: 0.1 + i * 0.13, y: 0.1, n: 6 }); kk.at({ x: 3.0, z: -3.6 }, () => { kk.cyl(0.14, 0.1, 0.3, "#3f6f8f", { y: 0.75 }); for (let i = 0; i < 7; i++) { kk.bar([0, 1, 0], [Math.cos(i) * 0.2, 1.4, Math.sin(i) * 0.15], 0.008, "#5f9c62"); kk.ball(0.07, ["#d98fa0", "#e6b34a", CREAM][i % 3], { x: Math.cos(i) * 0.2, y: 1.42, z: Math.sin(i) * 0.15, n: 8 }); } }); }); k.at({ x: 3.0, z: -3.6 }, () => table(k, 0.6, 0.6, 0.75));
    const lamp = b.lamp(0, 3.3, -0.6, "#ffd9a0", { i: 26, r: 12, glow: 3, op: 0.4 }), fire = b.lamp(-4.7, 0.6, 0.4, "#ff9a4a", { i: 14, r: 7, glow: 1.8, flicker: 0.3 }), chill = b.lamp(3.6, 2.4, -3.4, "#8fb8e8", { i: 14, r: 9, glow: 0.5, op: 0.1 });
    b.every(({ view, kind }) => { const past = kind === "thennow" && view.present === false; dust.visible = !past; gold.visible = past; lamp.set(past ? 1 : 0.12); fire.set(past ? 1 : 0); chill.set(past ? 0.1 : 1.2); });
    b.weather("dust", [11, 3.8, 8], 1);
  },
};
const lift: SceneDef = {
  env: { bg: "#14121a", fog: ["#1f1a28", 10, 34], hemi: ["#a89ac0", "#2c1f1c", 1.05], key: { c: "#ffe6c0", i: 1.3, at: [4, 11, 6] }, rim: ["#ffd9a0", 0.4], cam: { dist: 7.8, pitch: 0.42 }, exposure: 1.18 },
  build(b) {
    const { k, w, d } = b;
    for (let i = 0; i < 10; i++) for (let j = 0; j < 8; j++) k.box(0.985, 0.05, 0.985, (i + j) % 2 ? "#7a3b44" : "#3a2a33", { x: -4.5 + i, z: -3.5 + j, y: -0.05, g: 0 });
    // A cage of brass, with the hotel sliding past behind it.
    const floors = b.add(new THREE.Group()); const cell = (kk: Kit, i: number) => { kk.card(w + 6, 5, ["#5c3a50", "#3f5a5a", "#5a4a38", "#3f4a6a"][i % 4], { z: -d / 2 - 1.2, l: "wall" }); kk.box(w + 6, 0.4, 0.5, "#2a1f24", { z: -d / 2 - 1.0 }); for (const x of [-3, 0, 3]) { kk.box(1.1, 2.3, 0.1, "#3a2520", { x, y: 0.4, z: -d / 2 - 1.12 }); kk.ball(0.06, BRASS, { x: x + 0.35, y: 1.5, z: -d / 2 - 1.03 }); } for (const x of [-1.5, 1.5]) { kk.box(0.14, 0.3, 0.1, BRASS, { x, y: 2.4, z: -d / 2 - 1.1 }); kk.ball(0.1, "#ffcf8a", { l: "glow", x, y: 2.8, z: -d / 2 - 1.05 }); } };
    const cells = [0, 1, 2, 3].map((i) => b.piece({ y: i * 5 }, (kk) => cell(kk, i), floors)); let y = 0, floor = 1;
    b.every(({ view, dt, kind }) => { const go = kind === "lift" && !view.open; floor += dt * (go ? 1.9 : 0); y = floor % 20; if (!go) y = Math.round(floor / 5) * 5, floor += (y - floor) * Math.min(1, dt * 3), (y = floor); cells.forEach((c, i) => { c.position.y = (((i * 5 - y) % 20) + 20) % 20 - 10; }); });
    for (let i = 0; i <= 20; i++) k.bar([-w / 2 + i * (w / 20), 0, -d / 2], [-w / 2 + i * (w / 20), 4.2, -d / 2], i % 5 ? 0.018 : 0.05, BRASS, { n: 6 }); for (const y0 of [0.04, 1.1, 3.2, 4.2]) k.box(w, 0.07, 0.08, BRASS, { y: y0, z: -d / 2 }); for (let i = 0; i < 10; i++) k.ring(0.36, 0.018, BRASS, { x: -4.5 + i, y: 3.68, z: -d / 2, n: 18 });
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) k.bar([s * w / 2, 0, -d / 2 + i * 0.75], [s * w / 2, 3.2, -d / 2 + i * 0.75], 0.02, BRASS, { n: 6 });
    b.piece({ y: 3.6, z: -0.6 }, (kk) => chandelier(kk, 0.5), undefined, false); b.lamp(0, 3.4, -0.6, "#ffd9a0", { i: 24, r: 10, glow: 2.4, op: 0.4 }); k.at({ x: 0, z: 2.8 }, () => { k.box(1.6, 0.42, 0.5, "#7a3b44", { b: 0.06 }); }); b.solid(0, 2.9, 1.7, 0.6);
    b.weather("motes", [9, 4, 7], 0.6);
  },
};
const ballroom: SceneDef = {
  env: { bg: "#171520", fog: ["#241f30", 18, 60], hemi: ["#a9a2d0", "#33231f", 1.0], key: { c: "#ffe6c4", i: 1.3, at: [7, 14, 9] }, rim: ["#b0e8e0", 0.45], cam: { dist: 10.4, pitch: 0.42 }, exposure: 1.16 },
  build(b) {
    const { k, w, d } = b;
    walls(b, 6.6, "#3f4668", { top: "#525a80", trim: "#c9973f", dado: "#343a58", dadoH: 1.3 });
    // A parquet star under a ceiling of candles.
    for (let i = 0; i < 22; i++) for (let j = 0; j < 15; j++) for (let s = 0; s < 3; s++) k.box((i + j) % 2 ? 0.97 : 0.31, 0.05, (i + j) % 2 ? 0.31 : 0.97, ["#8a5f42", "#9a6c4a", "#7d5439"][(i * 3 + j + s) % 3], { x: -10.5 + i + ((i + j) % 2 ? 0 : (s - 1) * 0.33), z: -7 + j + ((i + j) % 2 ? (s - 1) * 0.33 : 0), y: -0.05, g: 0, b: 0.006 });
    k.disc(2.7, "#3a2a33", { y: 0.004, n: 48 }); k.disc(2.55, "#c9973f", { y: 0.007, n: 48 }); k.disc(2.45, "#5c3a42", { y: 0.01, n: 48 }); for (let i = 0; i < 8; i++) k.cut([[-0.42, 0.5], [0.42, 0.5], [0, 2.3]], 0.004, i % 2 ? CREAM : "#c9973f", { y: 0.013, rx: -PI / 2, rz: (i / 8) * PI * 2 });
    for (const x of [-8, -4.8, -1.6, 1.6, 4.8, 8]) k.at({ x, z: -d / 2 }, () => { window_(k, 1.5, 3, "#c9973f", "#38507f", { arch: true, y: 1.2, bars: [2, 4] }); }); for (let i = 0; i < 7; i++) k.at({ x: -9.6 + i * 3.2, z: -d / 2 + 0.35 }, () => column(k, 6.3, "#cfc6d6"));
    k.at({ x: 8.6, z: -4.4, ry: -0.7 }, () => { k.box(1.6, 1.0, 1.4, "#5c3a2a"); k.cyl(0.6, 0.6, 0.05, "#1b1720", { y: 1.02, n: 28 }); k.disc(0.2, "#a9604a", { y: 1.075 }); k.pipe([[0.4, 1.0, -0.4], [0.5, 1.6, -0.5], [0.2, 2.1, -0.4]], 0.09, BRASS); k.turn([[0.09, 0], [0.14, 0.4], [0.34, 0.9], [0.85, 1.35], [1.3, 1.5], [1.26, 1.52], [0.3, 0.95]], BRASS, { x: 0.2, y: 2.05, z: -0.35, rx: 0.95, n: 24 }); }); b.round(8.6, -4.4, 1.2); const rec = b.piece({ x: 8.6, y: 1.09, z: -4.4 }, (kk) => kk.box(0.4, 0.01, 0.04, CREAM, { x: 0.3 })); b.every(({ dt }) => { rec.rotation.y -= dt * 3; });
    const ch = b.piece({ y: 5.0, z: -1.6 }, (kk) => { chandelier(kk, 1.7); for (const x of [-6.4, 6.4]) kk.at({ x, y: -0.1 }, () => chandelier(kk, 1.0)); }), dark = b.piece({ y: 5.0, z: -1.6 }, (kk) => { chandelier(kk, 1.7, false); for (const x of [-6.4, 6.4]) kk.at({ x, y: -0.1 }, () => chandelier(kk, 1.0, false)); });
    const ls = [b.lamp(0, 5.0, -1.6, "#ffdca6", { i: 46, r: 18, glow: 6, op: 0.45 }), b.lamp(-6.4, 4.8, -1.6, "#ffdca6", { i: 24, r: 12, glow: 3.6, op: 0.4 }), b.lamp(6.4, 4.8, -1.6, "#ffdca6", { i: 24, r: 12, glow: 3.6, op: 0.4 })]; b.lamp(-9, 2, -5, "#7fb0ff", { i: 8, r: 10, glow: 0.2, op: 0 });
    let on = 0, goal = 1; b.on("reset", () => { goal = 0; on = 0; }); b.on("lights-on", () => { goal = 1; }); b.every(({ dt, kind }) => { if (kind) goal = 1; on += (goal - on) * Math.min(1, dt * 2.2); for (const l of ls) l.set(on); ch.visible = on > 0.25; dark.visible = !ch.visible; });
    ghosts(b, [[-6, 1.4], [-6, 1.4], [6, 0.6], [6, 0.6], [-4, -3.4], [-4, -3.4], [4, -3.6], [4, -3.6]], (kind) => kind === "waltz" || (kind === null && goal === 1));
    b.weather("motes", [21, 6, 14], 1); b.marks = { A: [-0.9, 1.4, 0.7], B: [0.7, 1.6, -0.5], receptionist: [2.4, 0.6, -0.9], tuntun: [-0.1, 1.2, 1.2], "eye-lights-on": [0, 6.6, 2.4], "at-lights-on": [0, -3, 3.0] };
  },
};
const gallery: SceneDef = {
  env: { bg: "#1a1720", fog: ["#26202c", 16, 50], hemi: ["#aea4c4", "#33241e", 1.1], key: { c: "#ffe4c0", i: 1.35, at: [6, 12, 8] }, rim: ["#a9e0d8", 0.42], cam: { dist: 9.8, pitch: 0.46 }, exposure: 1.16 },
  build(b) {
    const { k, w, d } = b;
    walls(b, 4.8, "#5a3a40", { top: "#6d4a4c", trim: "#c9973f", dado: "#3a2a2c", dadoH: 1.2 }); planks(k, w, d, ["#6d4a35", "#7a553d", "#614230"], { along: "x" }); k.plane(20, 3, "#33425f", { y: 0.012, z: 0.4, j: 0 }); for (const s of [-1, 1]) k.plane(20, 0.1, BRASS, { y: 0.016, z: 0.4 + s * 1.35, j: 0 });
    for (let i = 0; i < 9; i++) k.at({ x: -9.6 + i * 2.4, y: 1.6 + (i % 2) * 0.12, z: -d / 2 + 0.05 }, () => portrait(k, 1.15 + (i % 3) * 0.2, 1.6 + (i % 2) * 0.25, i));
    for (const x of [-7.2, -2.4, 2.4, 7.2]) { k.box(0.1, 0.24, 0.12, BRASS, { x: x + 0.0, y: 3.62, z: -5.85 }); k.bar([x, 3.75, -5.8], [x, 3.9, -5.4], 0.015, BRASS); k.cyl(0.13, 0.05, 0.14, "#c9973f", { x, y: 3.82, z: -5.4, rx: -0.5 }); b.lamp(x, 3.8, -5.2, "#ffd9a0", { i: 12, r: 7, glow: 1.0, op: 0.3 }); }
    for (const x of [-4.2, 4.2]) { b.piece({ y: 3.5, x, z: 0.6 }, (kk) => chandelier(kk, 0.55), undefined, false); b.lamp(x, 3.5, 0.6, "#ffd9a0", { i: 18, r: 10, glow: 2.4, op: 0.35 }); }
    for (const x of [-10.4, 10.4]) k.at({ x, z: 0.6 }, () => { k.box(0.5, 0.9, 0.5, CREAM); k.ball(0.17, CREAM, { y: 1.32, sy: 1.2 }); k.cyl(0.12, 0.2, 0.2, CREAM, { y: 0.9 }); });
    const lit = b.piece({ y: 1.2, z: 1.1 }, (kk) => { for (let i = 0; i < 9; i++) kk.at({ x: Math.cos(i * 0.7) * 1.4, y: Math.sin(i * 1.3) * 0.5, z: Math.sin(i * 0.7) * 0.8, ry: i, rx: i * 0.4 }, () => { kk.box(0.3, 0.008, 0.2, PAPER); kk.ball(0.022, "#b9412f", { y: 0.01, sy: 0.4 }); }); }); b.every(({ t }) => { lit.rotation.y = t * 0.15; lit.position.y = 1.7 + Math.sin(t * 0.7) * 0.1; lit.visible = false; });
    b.weather("motes", [21, 4.4, 11], 1); b.marks = { A: [-0.9, 1.6, 0.6], B: [0.8, 1.7, -0.6], tuntun: [0, 1.0, 1.1], receptionist: [2.8, 1.0, -0.9], musician: [-3.2, 1.0, 1] };
  },
};
const heart: SceneDef = {
  env: { bg: "#1a1014", fog: ["#26161c", 14, 46], hemi: ["#b89aa8", "#33191a", 1.0], key: { c: "#ffdcc0", i: 1.3, at: [6, 13, 8] }, rim: ["#ff9a8a", 0.45], cam: { dist: 11, pitch: 0.34, y: 1.75 }, exposure: 1.2 },
  build(b) {
    const { k, w, d } = b;
    walls(b, 6.2, "#46333a", { top: "#573f46" }); flags(k, w, d, "#54464c", { size: 1.3, gap: "#170e12" }); for (const x of [-8.4, -5.6, 5.6, 8.4]) k.at({ x, z: -5.5 }, () => { k.box(0.5, 6, 0.4, "#33262c"); for (let i = 0; i < 6; i++) k.ball(0.06, BRASS, { y: 0.5 + i, z: 0.2, n: 7 }); });
    // The heart of the house: copper, glass and something like a tide.
    const H = b.add(new THREE.Group(), { y: 3.3, z: -4.2 }); const body = b.piece({}, (kk) => { const s = (x: number, r: number, y: number, c: string) => kk.ball(r, c, { x, y, sz: 0.62, n: 26 }); s(-0.62, 0.98, 0.42, "#b4503f"); s(0.62, 0.98, 0.42, "#c05a44"); s(0, 1.15, -0.25, "#b4503f"); kk.cyl(0.05, 1.02, 1.3, "#b4503f", { y: -1.85, n: 24, sz: 0.62 }); for (const [a, r] of [[-0.6, 1.36], [0, 1.42], [0.6, 1.36]]) kk.ring(r * 0.92, 0.05, BRASS, { y: -0.1, ry: PI / 2 + a, sx: 0.66, n: 40 }); kk.ring(1.5, 0.07, BRASS, { y: 0.05, rx: PI / 2, sz: 1, sy: 0.64, n: 44 }); for (let i = 0; i < 14; i++) { const a = (i / 14) * PI * 2; kk.ball(0.055, "#f2cf7c", { x: Math.cos(a) * 1.5, y: 0.05, z: Math.sin(a) * 0.96, n: 7 }); } kk.cyl(0.62, 0.62, 0.16, BRASS, { y: 0.1, z: 0.62, rx: PI / 2, n: 30 }); kk.disc(0.5, "#ffb08a", { l: "glow", y: 0.1, z: 0.79, rx: PI / 2, n: 30 }); }, H);
    const gg = b.piece({ y: 0.1, z: 0.84 }, (kk) => { gear(kk, 0.36, BRASS, { t: 0.05, n: 12 }); }, H);
    const glow1 = b.lamp(0, 3.4, -2.6, "#ff8a6a", { i: 30, r: 13, glow: 6, op: 0.5, flicker: 0 });
    for (const s of [-1, 1]) { k.pipe([[s * 0.7, 4.6, -4.4], [s * 1.0, 5.4, -4.6], [s * 2.6, 5.6, -5.2], [s * 5, 5.4, -5.4]], 0.2, COPPER, { n: 12 }); k.pipe([[s * 0.4, 1.6, -4.4], [s * 1.4, 0.8, -4.6], [s * 2.4, 0.9, -3.6], [s * 2.4, 0.7, -2.4]], 0.14, COPPER, { n: 10 }); k.pipe([[s * 1.4, 3.4, -4.4], [s * 3.2, 3.2, -5.0], [s * 4.2, 1.6, -5.3], [s * 4.2, 0, -5.3]], 0.11, "#5d9384", { n: 10 }); for (const [x, y] of [[s * 2.6, 5.6], [s * 4.2, 1.6]]) k.ring(0.24, 0.05, BRASS, { x, y, z: -5.2, ry: PI / 2, n: 16 }); }
    let e = 0, last = 0, rate = 0; b.every(({ dt, t, view, kind, cue, calm }) => { if (kind === "heart" && view.beats !== last) { last = view.beats; if (view.beats) e = 1; } const alive = cue === "release" || kind === null; rate += dt * (alive ? 1.0 : 0.35); if (alive && Math.floor(rate) !== Math.floor(rate - dt)) e = 1; e = Math.max(0, e - dt * 2.4); const p = e * e * (calm ? 0.3 : 1); H.scale.set(1 + p * 0.09, 1 + p * 0.07, 1 + p * 0.12); body.rotation.y = Math.sin(t * 0.3) * 0.05; gg.rotation.z = t * 0.6; glow1.set((kind === "heart" && view.phase === "flow" ? 0.3 : 0.6) + p * 0.9); });
    b.solid(0, -4.4, 3.6, 2.4); k.ring(1.9, 0.12, IRON, { y: 0.06, z: -4.2, rx: PI / 2, n: 40 }); k.cyl(1.6, 1.2, 0.5, "#33262c", { z: -4.2, n: 30 });
    for (const x of [-6.2, 6.2]) { k.bar([x, 6.2, 0], [x, 3.6, 0], 0.014, IRON); k.cyl(0.3, 0.08, 0.18, COPPER, { x, y: 3.44, z: 0, n: 14 }); b.lamp(x, 3.4, 0, "#ffc88f", { i: 18, r: 10, glow: 1.6 }); }
    b.weather("motes", [17, 5, 11], 1); const petals = b.weather("leaves", [16, 6, 10], 0.0); void petals;
    b.marks = { A: [-1.4, 1.4, 2.7], B: [1.4, 1.4, -2.7], tuntun: [0, 1.0, 1.5], receptionist: [3.4, 0.8, -1.2], "eye-release": [0, 6.6, 2.4], "at-release": [0, -4, 2.8] };
  },
};
const balcony: SceneDef = {
  env: { bg: "#0d1424", fog: ["#1a2742", 40, 120], hemi: ["#8ea4d6", "#33292a", 1.2], key: { c: "#d3ddf8", i: 1.5, at: [-7, 11, 8] }, rim: ["#b0c4ff", 0.5], cam: { dist: 9.4 }, exposure: 1.2 },
  build(b) {
    const { k, w } = b;
    b.sky("#070c1c", "#18264a", "#42506c", { stars: 1.4, moon: [0.75, 0.3], clouds: 0.2 }); b.water(150, 150, { deep: "#0b1730", shallow: "#2a4468", amp: 0.5, seg: 60, glint: "#dce6ff" }, { y: -16 });
    for (let i = 0; i < 18; i++) for (let j = 0; j < 8; j++) k.box(0.985, 0.06, 0.985, (i + j) % 2 ? "#8a8496" : "#6b6679", { x: -8.5 + i, z: -3.5 + j, y: -0.06, g: 0 }); k.box(w, 1.2, 9, "#544f62", { y: -1.28, z: 0.4 });
    for (let i = 0; i < 26; i++) k.turn([[0.07, 0], [0.1, 0.12], [0.05, 0.3], [0.1, 0.55], [0.06, 0.8]], "#a9a2b4", { x: -8.7 + i * 0.696, z: -4.1, n: 9 }); k.box(18.2, 0.14, 0.34, "#b8b0c4", { y: 0.8, z: -4.1 }); k.box(18.2, 0.12, 0.34, "#8a8496", { z: -4.1 }); for (const x of [-8.8, -3, 3, 8.8]) { k.box(0.42, 1.1, 0.42, "#a9a2b4", { x, z: -4.1 }); k.ball(0.2, "#b8b0c4", { x, y: 1.28, z: -4.1 }); }
    for (const x of [-6.6, 6.6]) { k.at({ x, z: -2.8 }, () => { k.cyl(0.34, 0.26, 0.5, "#8a7a8c"); k.at({ y: 0.45 }, () => fern(k, 1.3, ["#5f7d6a", "#6f8f78"])); }); }
    // Something small and patient, crossing from left to right. Low, then high.
    const sat = b.lamp(-30, 18, -40, "#fff6d8", { fake: true, glow: 1.3, op: 1, flicker: 0 }); let run = -1; b.on("reset", () => { run = -1; }); b.on("orbit", () => { run = 0; });
    b.every(({ dt, t }) => { if (run >= 0) run += dt; const u = Math.min(1, Math.max(0, run) / 26); sat.sprite.position.set(-34 + u * 68, 13 + Math.sin(u * PI) * 9, -44); const p = t % 2.4; sat.set(run < 0 ? 0 : p < 0.25 ? 0.7 : p > 0.5 && p < 0.85 ? 1.5 : 0.18); sat.sprite.visible = run >= 0; });
    const map = b.piece({ y: 1.25, z: -1.0, rx: 0.2 }, (kk) => { kk.cut(Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * PI * 2, r = 0.62 + Math.sin(i * 5.3) * 0.025; return [Math.cos(a) * r, Math.sin(a) * r] as [number, number]; }), 0.012, PAPER); for (let i = 0; i < 18; i++) { const a = i * 2.4, r = 0.5 * Math.sqrt((i + 1) / 18); kk.ball(0.03, i < 5 ? "#ffcf5e" : "#c9a86a", { l: "glow", x: Math.cos(a) * r, y: Math.sin(a) * r, z: 0.01, sz: 0.4, n: 8 }); } }); map.visible = false; b.on("map", () => { map.visible = true; }); const r0 = b.cues.get("reset")!; b.on("reset", () => { r0(); map.visible = false; }); b.every(({ t }) => { map.position.y = 1.3 + Math.sin(t) * 0.04; });
    b.lamp(-5, 2.6, 2.6, "#ffcf9a", { i: 18, r: 11, glow: 0.3, op: 0 }); b.lamp(5, 2.6, 2.6, "#ffcf9a", { i: 18, r: 11, glow: 0.3, op: 0 });
    b.marks = { A: [-0.9, -1.8, 2.7], B: [0.9, -1.8, -2.7], tuntun: [0, -2.6, 1.2], "eye-orbit": [-0.6, 3.4, 1.4], "at-orbit": [1.5, -14, 5.2], "eye-map": [0, 1.2, 1.5], "at-map": [0, -1.2, 1.3] };
  },
};
export const ht: Record<string, SceneDef> = { ht_cliff: cliff, ht_lobby: lobby, ht_parlour: parlour, ht_lift: lift, ht_ballroom: ballroom, ht_gallery: gallery, ht_heart: heart, ht_balcony: balcony };
void tree;
