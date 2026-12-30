import * as THREE from "three";
import { type Builder, PI, type SceneDef, lightning } from "../builder";
import type { Kit } from "../kit";
import { crab, gull } from "../actors/creatures";
import { painting } from "../paintings";
import { BRASS, IRON, WOOD, barrel, crate, fern, grass, lantern, planks, rocks, tree } from "../set";

const LEAF = ["#4f8a5b", "#5f9c62", "#3f7550", "#6fa860"], SAND = "#d9bd8a";
/** Trees that all lean in, very slightly. Then lean back. */
function breathing(b: Builder, groups: THREE.Object3D[]) {
  let deep = 0; b.on("breathe", () => { deep = 1; });
  b.every(({ t, dt, calm }) => { deep = Math.max(0, deep - dt * 0.12); const s = Math.sin(t * 0.55) * (calm ? 0.004 : 0.012 + deep * 0.05); groups.forEach((g, i) => { g.rotation.x = s * (g.position.z < 0 ? 1 : -1); g.rotation.z = -s * Math.sign(g.position.x || 1) * 0.9; g.scale.y = 1 + s * 0.6 + Math.sin(t * 1.3 + i) * 0.002; }); });
}
const grove = (b: Builder, spots: [number, number, number, ("round" | "pine" | "palm")?][]) => { const gs = spots.map(([x, z, h, kind]) => { b.round(x, z, 0.35); return b.piece({ x, z }, (k) => tree(k, h, { kind: kind ?? "round", leaf: LEAF, lean: kind === "palm" ? 0.2 : 0.12 })); }); breathing(b, gs); return gs; };
const ground = (k: Kit, w: number, d: number, c: string, o: { patches?: string[]; n?: number; edge?: string } = {}) => {
  k.plane(w * 3, d * 3, o.edge ?? c, { y: -0.03, j: 0 }); k.plane(w, d, c, { y: -0.015, j: 0 });
  for (let i = 0; i < (o.n ?? 26); i++) k.disc(k.range(0.6, 2.4), k.pick(o.patches ?? [c]), { x: k.range(-w / 2, w / 2), z: k.range(-d / 2, d / 2), y: -0.012 + i * 0.0004, sz: k.range(0.4, 0.8), ry: k.range(0, 3), n: 14 });
};
const flower = (k: Kit, x: number, z: number, c: string) => { k.bar([x, 0, z], [x, 0.22, z], 0.01, "#5b7d48", { n: 4 }); for (let i = 0; i < 5; i++) k.ball(0.035, c, { x: x + Math.cos(i * 1.257) * 0.045, y: 0.23, z: z + Math.sin(i * 1.257) * 0.045, sy: 0.4, n: 6 }); k.ball(0.022, "#f6df93", { x, y: 0.245, z, n: 6 }); };

const beach: SceneDef = {
  env: { bg: "#a8cfd0", fog: ["#b9d6cf", 26, 90], hemi: ["#cfe6ee", "#a08a5e", 1.7], key: { c: "#fff0c8", i: 2.3, at: [-9, 14, 8] }, rim: ["#fff2cc", 0.35], cam: { dist: 10.5, pitch: 0.42 }, exposure: 1.02 },
  build(b) {
    const { k } = b;
    b.sky("#4f97b5", "#9ccbd0", "#f3dcae", { clouds: 0.7 });
    ground(k, 30, 18, SAND, { patches: ["#e3c997", "#cfb27e", "#dcc08d"], n: 40, edge: "#d2b581" });
    b.water(120, 40, { deep: "#1d7a8c", shallow: "#6fc6be", amp: 0.12, foam: "#ffffff" }, { y: 0.02, z: 28.4 }); k.plane(90, 3.5, "#bfa06c", { y: 0.0, z: 8.6, j: 0 });
    // The wreck.
    k.at({ x: 11, z: -1.5, ry: -0.5, rz: 0.24, y: -0.2 }, () => { for (let i = 0; i < 9; i++) { const u = i / 8, r = Math.sin(u * PI * 0.86 + 0.25) * 1.25; for (const s of [-1, 1]) k.pipe([[0, 0, -3 + u * 6], [s * r * 0.8, 0.35, -3 + u * 6], [s * r, 1.35 + Math.abs(u - 0.5), -3 + u * 6]], 0.055, "#6d4a2f", { n: 5 }); } for (let r = 0; r < 5; r++) if (r !== 3) k.pipe(Array.from({ length: 7 }, (_, i) => { const u = i / 6; return [Math.sin(u * PI * 0.86 + 0.25) * 1.3 * (0.55 + r * 0.11), 0.18 + r * 0.26, -3 + u * 6] as [number, number, number]; }), 0.1, k.pick(WOOD), { n: 5, sx: 1 }); k.box(0.12, 0.16, 6.2, "#5c4636"); });
    k.bar([9.6, 0, -4.5], [6.8, 3.9, -6.6], 0.09, "#7a5536"); k.cut([[0, 0], [2.2, -0.4], [1.5, -2.2], [0.2, -2.0]], 0.03, "#e8dfcf", { x: 6.9, y: 3.8, z: -6.4, ry: -0.6 }); b.solid(11, -1.5, 2.6, 4.6);
    for (const [x, z] of [[-3.6, 5.5], [7, 2.6]]) k.at({ x, z, rz: 0.1 }, () => crate(k, 0.6)); k.at({ x: 5.4, z: 6.4, rx: PI / 2, y: 0.3 }, () => barrel(k)); k.at({ x: -10.5, z: 5, ry: 1 }, () => { k.box(0.75, 0.36, 0.42, "#7d5a3a"); k.dome(0.24, "#8a6844", { y: 0.36, sx: 1.55, sz: 0.88, n: 12 }); for (const x of [-0.25, 0.25]) k.box(0.05, 0.62, 0.45, BRASS, { x, y: 0.0 }); });
    grove(b, [[-12, -6.6, 5.6, "palm"], [-8.6, -7.8, 6.2, "palm"], [-4.6, -7.4, 5.2, "palm"], [-0.6, -8, 6, "palm"], [3.8, -7.6, 5.4, "palm"], [13.4, -7, 5.7, "palm"], [-13.6, 4.6, 5, "palm"]]);
    for (let i = 0; i < 16; i++) k.at({ x: -14 + i * 1.9, z: -8.6 + Math.sin(i * 2) * 0.5, s: k.range(0.9, 1.6) }, () => fern(k, 1, LEAF));
    for (let i = 0; i < 11; i++) k.rock(k.range(2.4, 5), k.pick(["#7f9a86", "#6e8a78", "#8aa38c"]), { x: -26 + i * 5.4, y: 0, z: -24 - (i % 3) * 3, sy: 1.25 });
    rocks(k, 9, 12.5, 6, 2.2, "#8f8a7c", [0.25, 0.8]); rocks(k, 6, -13, -2.5, 1.2, "#8f8a7c", [0.2, 0.5]);
    for (let i = 0; i < 22; i++) { const x = k.range(-13, 13), z = k.range(1, 8); if (i % 3) k.dome(k.range(0.04, 0.08), k.pick(["#f2d9c9", "#e8b9a0", "#f4efe4"]), { x, z, n: 8, sz: 0.8 }); else for (let j = 0; j < 5; j++) k.box(0.028, 0.02, 0.13, "#d9724f", { x: x + Math.sin(j * 1.257) * 0.07, z: z + Math.cos(j * 1.257) * 0.07, ry: j * 1.257 }); }
    const c = crab(b.q); b.add(c.object); b.every(({ t, dt }) => { c.update(dt); c.object.position.set(1 + Math.sin(t * 0.3) * 3.4, 0, 6.6 + Math.sin(t * 0.9) * 0.4); c.object.rotation.y = Math.sin(t * 0.3) * 0.4; });
    for (let i = 0; i < 4; i++) { const g = gull(b.q); b.add(g.object); b.every(({ t, dt }) => { const a = t * 0.3 + i * 1.7; g.object.position.set(Math.cos(a) * (7 + i), 5.5 + i * 0.6, Math.sin(a) * 6 - 3); g.object.rotation.y = -a; g.update(dt); }); }
    b.marks = { A: [-1.6, 2.6, 0.5], B: [0.2, 2.9, -0.5], tuntun: [-0.6, 3.4, 0.35] };
  },
};
const FOREST_KEEP: [number, number][] = [[-9, -5], [-3, 5.5], [6, -6.5], [-6, 1.5], [1.5, -4], [8.5, 4.5], [-11, 2.5], [3.5, 7], [10.5, -2], [-0.5, 1.5], [-7.5, 7], [5, 1.5], [12.6, 0]];
const forest: SceneDef = {
  env: { bg: "#7fb09a", fog: ["#8fbfa4", 15, 48], hemi: ["#c8ecd2", "#4d5a34", 1.7], key: { c: "#fff2b8", i: 2.1, at: [6, 14, 6] }, rim: ["#e6ffcf", 0.4], cam: { dist: 9.6, pitch: 0.52 }, exposure: 1.02 },
  build(b) {
    const { k } = b;
    b.sky("#6fb0a6", "#a9d8bd", "#dff0c0");
    ground(k, 28, 20, "#6d8a4c", { patches: ["#7d9a56", "#5f7d45", "#86a35e", "#6a7a48"], n: 50, edge: "#5f7d45" });
    for (let i = 0; i < 22; i++) { const u = i / 21; k.disc(0.85, "#a98f62", { x: 13 - u * 26, z: Math.sin(u * 7) * 1.8 + 0.4, y: 0.002 + i * 0.0003, sz: 0.75, n: 12 }); }
    const far = (x: number, z: number, m = 1.9) => FOREST_KEEP.every(([a, c]) => Math.hypot(a - x, c - z) > m) && Math.abs(z - Math.sin(((13 - x) / 26) * 7) * 1.8 - 0.4) > 1.5;
    const spots: [number, number, number, ("round" | "pine" | "palm")?][] = []; for (let i = 0; i < 90 && spots.length < 17; i++) { const x = k.range(-13, 12), z = k.range(-9.4, 4); if (far(x, z) && spots.every(([a, c]) => Math.hypot(a - x, c - z) > 2.5)) spots.push([x, z, k.range(4.2, 6.2), i % 4 === 3 ? "palm" : "round"]); }
    grove(b, spots);
    for (let i = 0; i < 20; i++) { const x = -15 + i * 1.6; k.at({ x, z: -11 - (i % 3) }, () => tree(k, k.range(6, 8.5), { leaf: ["#4a7a58", "#578a60", "#3f6d50"] })); } for (let i = 0; i < 7; i++) for (const s of [-1, 1]) k.at({ x: s * (15.4 + (i % 2)), z: -9 + i * 2.6 }, () => tree(k, k.range(5, 7.5), { leaf: ["#4a7a58", "#578a60"] }));
    for (let i = 0; i < 34; i++) { const x = k.range(-13.5, 13), z = k.range(-9, 9.4); if (far(x, z, 1.2)) k.at({ x, z, s: k.range(0.7, 1.5) }, () => fern(k, 1, LEAF)); }
    grass(k, 170, 27, 19, ["#7fa05a", "#93b26a", "#6a8d4c"], (x, z) => far(x, z, 0.8));
    for (let i = 0; i < 40; i++) { const x = k.range(-13, 13), z = k.range(-9, 9); if (far(x, z, 0.9)) flower(k, x, z, k.pick(["#e9a0b4", "#f0c55e", "#e8dfef", "#c98fd0"])); }
    rocks(k, 8, 9.5, -8, 2.5, "#8a9a86", [0.3, 0.9]);
    for (let i = 0; i < 5; i++) b.beam("#fff4c0", 9, 0.4, 1.5, 0.16, { x: -9 + i * 4.6, y: 8.5, z: -5 + (i % 2) * 5, rx: PI, rz: 0.24 });
    b.weather("fireflies", [26, 3.4, 18], 0.8); b.weather("leaves", [26, 7, 18], 0.6);
  },
};
const camp: SceneDef = {
  env: { bg: "#23374a", fog: ["#2c4658", 17, 60], hemi: ["#8fb0c9", "#4a3d28", 1.25], key: { c: "#c9dcf0", i: 1.25, at: [-7, 12, 6] }, rim: ["#a9cfe0", 0.5], cam: { dist: 9.6, pitch: 0.46 }, exposure: 1.18 },
  build(b) {
    const { k } = b;
    b.sky("#101f36", "#2f5069", "#7a8f86", { stars: 1, moon: [-0.5, 0.42], clouds: 0.25 });
    ground(k, 20, 15, "#857b52", { patches: ["#8f8458", "#7d774e", "#757a4c", "#8a7f55"], n: 40, edge: "#6b7549" });
    grove(b, [[-8.8, -4.6, 5.4, "palm"], [-6.2, -6.4, 5], [-2.4, -6.8, 5.6, "palm"], [2.6, -6.7, 5.2], [5.6, -6.2, 5.8, "palm"], [8.8, -3, 5.2]]);
    for (let i = 0; i < 18; i++) k.at({ x: -14 + i * 1.65, z: -9 - (i % 3) }, () => tree(k, k.range(5, 7.5), { leaf: ["#3a5f50", "#456f58", "#33564a"] }));
    for (let i = 0; i < 18; i++) { const a = i * 0.42 + 2.6; k.at({ x: Math.cos(a) * 9.4, z: Math.sin(a) * 6.8, s: k.range(0.8, 1.4) }, () => fern(k, 1, LEAF)); }
    grass(k, 90, 19, 14, ["#7f8f56", "#8fa062"], (x, z) => Math.hypot(x, z - 0.4) > 3);
    for (const [x, z, r] of [[-1.7, 1.5, 0.3], [1.9, 1.7, -0.4], [0.1, 2.5, 0]]) k.at({ x, z, ry: r + PI / 2 }, () => { k.cyl(0.19, 0.17, 1.3, "#6d5238", { rz: PI / 2, x: 0.65, y: 0.17, n: 10 }); k.disc(0.17, "#c9a878", { x: 0.655, y: 0.17, rz: -PI / 2, n: 10 }); });
    k.bar([-5.6, 0, -2.4], [-5.6, 2.1, -2.4], 0.05, "#6d5238"); k.bar([5.9, 0, -2.0], [5.9, 2.1, -2.0], 0.05, "#6d5238"); k.pipe([[-5.6, 2.05, -2.4], [0, 1.75, -2.3], [5.9, 2.05, -2.0]], 0.014, "#c9b88f"); for (const [x, c] of [[-3.4, "#c8553d"], [-2.5, "#e8dfcf"], [3.1, "#3f6f7a"], [4, "#e1b95c"]] as const) k.box(0.5, 0.55, 0.02, c, { x, y: 1.28, z: -2.33, rz: 0.04 });
    k.at({ x: 5.9, y: 1.62, z: -1.85, s: 0.9 }, () => lantern(k)); b.lamp(5.9, 1.8, -1.8, "#ffb765", { i: 8, r: 6, glow: 1.2 });
    const cloud = lightning; void cloud;
    b.weather("fireflies", [18, 3, 13], 0.6);
    b.marks = { A: [-1.5, 1.35, 1.3], B: [1.6, 1.35, -1.3], tuntun: [0.45, 1.7, 0.12] };
    // By the fire: the campfire is a prop in play, so cutscenes get their own.
    const fire = b.piece({ z: 0.2 }, (kk) => { for (let i = 0; i < 9; i++) kk.rock(0.13, "#7a7a72", { x: Math.cos(i * 0.7) * 0.52, y: 0.06, z: Math.sin(i * 0.7) * 0.52, ry: i }); for (let i = 0; i < 5; i++) kk.bar([Math.cos(i * 1.257) * 0.42, 0.04, Math.sin(i * 1.257) * 0.42], [0, 0.42, 0], 0.045, "#4a3528"); for (let i = 0; i < 5; i++) kk.cyl(0.11 - i * 0.012, 0.0, 0.62 - i * 0.05, i % 2 ? "#ffcf5e" : "#ff8a3a", { l: "glow", x: Math.cos(i * 2.4) * 0.09, z: Math.sin(i * 2.4) * 0.09, y: 0.12, n: 7 }); });
    const l = b.lamp(0, 0.8, 0.2, "#ff9a4a", { i: 20, r: 9, glow: 2.6, op: 0.6, flicker: 0.3 }); b.every(({ kind, t }) => { fire.visible = !kind; fire.scale.y = 1 + Math.sin(t * 11) * 0.06; l.set(kind ? 0 : 1); });
  },
};
const ravine: SceneDef = {
  env: { bg: "#8fb3b0", fog: ["#a3c2ba", 16, 60], hemi: ["#d2ebe4", "#5f5a40", 1.6], key: { c: "#fff0c4", i: 2.0, at: [7, 14, 8] }, rim: ["#fdf6d6", 0.4], cam: { dist: 11.5, pitch: 0.36, fov: 40 }, exposure: 1.03 },
  build(b) {
    const { k } = b;
    b.sky("#5f9fae", "#a5d0c6", "#efe0b4", { clouds: 0.9 });
    const cliff = (s: number) => { k.box(9, 14, 13, "#8a7f66", { x: s * 12.1, y: -14.02, b: 0.3, top: "#8f9a62" }); k.plane(9, 13, "#7d9a56", { x: s * 12.1, y: 0.002 }); for (let i = 0; i < 22; i++) k.rock(k.range(0.6, 1.5), k.pick(["#8a7f66", "#968b70", "#7a705a"]), { x: s * (7.7 + k.range(-0.35, 0.5)), y: k.range(-11, -0.5), z: k.range(-6, 6) }); for (let i = 0; i < 7; i++) k.pipe([[s * 7.6, 0.05, -5 + i * 1.7], [s * 7.1, -0.6, -5 + i * 1.7], [s * 7.0, -k.range(1.4, 3), -5 + i * 1.7]], 0.03, "#5f8a4c", { n: 5 }); for (let i = 0; i < 9; i++) k.at({ x: s * k.range(9, 15), z: k.range(-5.6, -2.2), s: k.range(0.8, 1.4) }, () => fern(k, 1, LEAF)); };
    cliff(-1); cliff(1);
    grove(b, [[-13, -3.8, 5.6], [-10.6, -4.6, 5, "palm"], [11, -4.2, 5.4], [13.6, -3.4, 5.8, "palm"], [-14.2, 2.4, 5], [14.2, 2, 5]]);
    for (let i = 0; i < 9; i++) k.rock(k.range(5, 9), k.pick(["#9ab09a", "#8aa38f"]), { x: -30 + i * 7.5, y: -6, z: -32 + (i % 2) * 5, sy: 1.6 });
    b.water(30, 60, { deep: "#2f7f86", shallow: "#a9dcd4", amp: 0.3, foam: "#ffffff" }, { y: -13 }); b.weather("spray", [13, 6, 12], 0.7, [0, -9, 0]);
    // The bridge. Its boards are separate so that the rope can sag, sway and lose one.
    const N = 13, x0 = -7.4, x1 = 7.4, at = (i: number) => x0 + ((x1 - x0) * i) / (N - 1), boards = Array.from({ length: N }, (_, i) => b.piece({ x: at(i) }, (kk) => { kk.box(0.86, 0.07, 1.25, kk.pick(WOOD), { j: 0.16 }); for (const s of [-1, 1]) kk.ring(0.05, 0.02, "#c9b88f", { z: s * 0.55, y: 0.05, ry: PI / 2, n: 8 }); }));
    const fresh = Array.from({ length: N }, (_, i) => b.piece({ x: at(i) }, (kk) => { kk.box(0.9, 0.09, 1.35, "#d9b27a", { y: 0.03 }); for (const s of [-1, 1]) kk.ball(0.03, IRON, { x: 0, y: 0.13, z: s * 0.5, n: 6 }); }));
    const rotten = Array.from({ length: N }, (_, i) => b.piece({ x: at(i), y: 0.075 }, (kk) => { for (let j = 0; j < 4; j++) kk.box(0.03, 0.015, kk.range(0.4, 0.9), "#2b1d14", { x: -0.28 + j * 0.18, z: kk.range(-0.15, 0.15), ry: kk.range(-0.3, 0.3) }); for (let j = 0; j < 4; j++) kk.ball(0.05, "#7fa05a", { x: kk.range(-0.3, 0.3), z: kk.range(-0.5, 0.5), sy: 0.5, n: 6 }); }));
    for (const s of [-1, 1]) for (const z of [-0.75, 0.75]) { k.cyl(0.13, 0.1, 1.5, "#6d5238", { x: s * 7.9, z, n: 9 }); k.ring(0.13, 0.035, "#c9b88f", { x: s * 7.9, z, y: 1.15, rx: PI / 2, n: 12 }); b.round(s * 7.9, z, 0.2); }
    const ropeMat = new THREE.LineBasicMaterial({ color: "#d9c79a" }), ropes = [[-0.72, 1.0], [0.72, 1.0], [-0.6, 0], [0.6, 0]].map(([z, h]) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(17 * 3), 3)); const l = new THREE.Line(g, ropeMat); l.frustumCulled = false; b.add(l); return { g, z, h }; });
    const hang = Array.from({ length: N - 2 }, (_, i) => [-0.72, 0.72].map((z) => b.piece({ x: at(i + 1), z }, (kk) => kk.bar([0, 0, 0], [0, 1, 0], 0.012, "#c9b88f", { n: 5 })))).flat();
    let sag = 0.7, sway = 0, swing = 0;
    const y = (x: number) => { const u = (x - x0) / (x1 - x0); return u < 0 || u > 1 ? 0 : -sag * 4 * u * (1 - u); };
    b.every(({ t, dt, view, kind, calm }) => {
      const ten = view.tension ?? (view.feel === "slack" ? 15 : view.feel === "taut" ? 98 : 60), wind = view.gust ? 1 : 0;
      sag += ((kind === "ravine" ? 1.35 - ten * 0.0105 : 0.7) - sag) * Math.min(1, dt * 4); swing += (wind - swing) * Math.min(1, dt * 1.5); sway = Math.sin(t * 1.7) * (calm ? 0.02 : 0.05 + swing * 0.28);
      boards.forEach((o, i) => { const u = i / (N - 1), a = 4 * u * (1 - u); o.position.y = y(at(i)) - 0.06 + Math.sin(t * 2 + i) * 0.012; o.position.z = sway * a; o.rotation.x = sway * a * 0.5; const bad = view.rotten?.includes(i), done = view.boards?.includes(i); fresh[i].visible = !!done; fresh[i].position.copy(o.position); rotten[i].visible = !!bad && !done; rotten[i].position.set(o.position.x, o.position.y + 0.075, o.position.z); });
      for (const r of ropes) { const p = r.g.getAttribute("position") as THREE.BufferAttribute; for (let i = 0; i < 17; i++) { const u = i / 16, x = x0 - 0.5 + (x1 - x0 + 1) * u, a = 4 * u * (1 - u); p.setXYZ(i, x, y(x) + r.h + 0.02 * r.h, r.z + sway * a); } p.needsUpdate = true; }
      hang.forEach((h) => { const u = (h.position.x - x0) / (x1 - x0); h.position.y = y(h.position.x); h.position.z = Math.sign(h.position.z || 1) * 0.72 + sway * 4 * u * (1 - u) * 0.98; });
    });
    let prog = 0;
    b.pose = ({ view, dt, t, kind, role }, r) => {
      if (kind !== "ravine" || view.leg === undefined) return null;
      const crosser = view.leg === 0 ? "A" : "B";
      if (r !== crosser) return view.leg === 1 ? { x: 9.2, y: 0, z: 0.9, ry: -PI / 2, anim: "idle" } : null;
      if (!view.step && prog < 0.2) { prog = 0; if (view.leg === 0 || role !== r) return view.leg === 1 && role !== r ? { x: -8.9, y: 0, z: 0.4, ry: PI / 2, anim: "idle" } : null; return null; }
      if (view.step < prog - 3) prog = view.step; const goal = view.step as number, d = goal - prog; prog += Math.sign(d) * Math.min(Math.abs(d), dt * 0.55 * (r === role ? 1.8 : 1.8));
      const x = prog >= view.of ? 8.7 : at(Math.min(N - 1, prog)); const falling = view.dangling > 0;
      const u = (x - x0) / (x1 - x0), a = Math.max(0, 4 * u * (1 - u));
      return { x, y: y(x) + (falling ? -1.25 : 0), z: sway * a, ry: PI / 2, anim: falling ? "fall" : view.bracing ? "brace" : Math.abs(d) > 0.02 ? "walk" : Math.sin(t) > 2 ? "wave" : "idle" };
    };
    b.solid(0, -3, 14.4, 4.3); b.solid(0, 3, 14.4, 4.3); b.solid(0, 0, 14.6, 1.6);
  },
};
const mouth: SceneDef = {
  env: { bg: "#4f7a78", fog: ["#6f9a92", 12, 40], hemi: ["#c0e2da", "#4a4a34", 1.55], key: { c: "#ffeebc", i: 1.9, at: [6, 12, 7] }, rim: ["#e0f7e0", 0.4], cam: { dist: 9, pitch: 0.46 }, exposure: 1.05 },
  build(b) {
    const { k } = b;
    b.sky("#5f9fae", "#a5d0c6", "#efe0b4", { clouds: 0.6 });
    ground(k, 14, 10, "#74884f", { patches: ["#839a5a", "#a08f62", "#667a48"], n: 26, edge: "#5f7446" });
    // A cave mouth like a held breath.
    k.disc(1.9, "#0b0f12", { rx: PI / 2, y: 1.25, z: -4.62, n: 22 }); k.box(3.7, 1.3, 0.05, "#0b0f12", { z: -4.64 });
    for (let i = 0; i < 26; i++) { const a = -0.35 + (i / 25) * (PI + 0.7), r = 2.45 + (i % 2) * 0.25; k.rock(k.range(0.6, 1), k.pick(["#7d8a7c", "#8a978a", "#6f7c70"]), { x: Math.cos(a) * r, y: 0.9 + Math.sin(a) * r * 0.9, z: -4.7 + k.range(-0.2, 0.3) }); }
    for (let i = 0; i < 30; i++) k.rock(k.range(1, 2.4), k.pick(["#7d8a7c", "#8a978a", "#6f7c70"]), { x: k.range(-9, 9), y: k.range(0, 4.6), z: -6.6 + k.range(-1.4, 0.2) });
    for (let i = 0; i < 9; i++) k.pipe([[-2.2 + i * 0.55, 3.5, -4.2], [-2.2 + i * 0.55, 2.9, -4.05], [-2.15 + i * 0.55, 2.9 - k.range(0.2, 1.0), -4.05]], 0.022, "#5f8a4c", { n: 5 });
    for (const [n, x, z] of [["sun", -2.9, -3.85], ["hand", 2.95, -3.85]] as const) k.at({ x, y: 1.6, z, s: 1.1 }, () => painting(k, n, "#c8553d"));
    grove(b, [[-6.2, -2.6, 4.8], [6.3, -2.4, 5, "palm"]]); for (let i = 0; i < 12; i++) k.at({ x: k.range(-6.6, 6.6), z: i % 2 ? k.range(3.6, 4.6) : k.range(-3.8, -3), s: k.range(0.7, 1.2) }, () => fern(k, 1, LEAF)); grass(k, 60, 13, 9);
    b.lamp(0, 1.4, -3.9, "#7fe0d0", { i: 9, r: 7, glow: 3.2, op: 0.3 }); b.weather("motes", [13, 3, 9]);
  },
};
/** One chamber that becomes whichever chamber the explorer is in. The map itself is never sent to this player. */
const cave: SceneDef = {
  env: { bg: "#0a0f14", fog: ["#0d151c", 7, 20], hemi: ["#5f7f8f", "#1c1712", 0.75], key: { c: "#8fb4c8", i: 0.5, at: [3, 10, 5] }, rim: ["#7fd0d8", 0.35], cam: { dist: 8.2, pitch: 0.62, fov: 42 }, exposure: 1.25 },
  build(b) {
    const { k } = b, C = ["#5c6468", "#6a7276", "#525a5e"];
    k.disc(9, "#3a3f42", { n: 30 }); for (let i = 0; i < 40; i++) k.disc(k.range(0.2, 0.8), k.pick(["#444a4d", "#33383b", "#4c5255"]), { x: k.range(-5, 5), z: k.range(-5, 5), y: 0.004 + i * 0.0004, n: 9, sz: 0.7 });
    for (const [a, c] of [[PI / 4, 1], [(3 * PI) / 4, 0], [(5 * PI) / 4, 0], [(7 * PI) / 4, 1]] as const) for (let i = 0; i < 9; i++) { const aa = a + k.range(-0.36, 0.36), r = k.range(4.4, 6), front = c; k.rock(front ? k.range(0.35, 0.7) : k.range(0.8, 1.7), k.pick(C), { x: Math.sin(aa) * r, z: Math.cos(aa) * r, y: front ? 0.1 : k.range(0, 2.6), sy: 1.2 }); }
    for (let i = 0; i < 12; i++) { const a = PI * 0.62 + i * 0.18, r = k.range(3.6, 4.6); k.cyl(k.range(0.1, 0.22), 0.01, k.range(0.4, 1.1), k.pick(C), { x: Math.sin(a) * r, z: Math.cos(a) * r, n: 6, l: "flat" }); }
    const DIR = { n: [0, -1, PI], s: [0, 1, 0], e: [1, 0, PI / 2], w: [-1, 0, -PI / 2] } as const;
    const sides = (["n", "e", "w", "s"] as const).map((d) => {
      const [x, z] = DIR[d], g = b.add(new THREE.Group(), { x: x * 4.3, z: z * 4.3, ry: d === "n" ? 0 : d === "s" ? PI : d === "e" ? -PI / 2 : PI / 2 }), low = d === "s";
      const wall = b.piece({}, (kk) => { for (let i = 0; i < (low ? 9 : 16); i++) kk.rock(low ? kk.range(0.35, 0.55) : kk.range(0.8, 1.25), kk.pick(C), { x: kk.range(-1.9, 1.9), y: low ? 0.05 : kk.range(0.1, 2.5), z: kk.range(-0.7, 0.1) }); }, g);
      const arch = b.piece({}, (kk) => { if (low) { for (const s of [-1, 1]) kk.rock(0.5, kk.pick(C), { x: s * 1.5, z: -0.2 }); kk.disc(1.0, "#12181c", { y: 0.03, z: -0.3, sz: 0.55, n: 16 }); return; } kk.box(2.3, 2.6, 0.1, "#05080a", { z: -1.0 }); for (let i = 0; i < 13; i++) { const a = (i / 12) * PI; kk.rock(0.5, kk.pick(C), { x: Math.cos(a) * 1.5, y: 0.7 + Math.sin(a) * 1.75, z: -0.3 }); } for (const s of [-1, 1]) for (let i = 0; i < 3; i++) kk.rock(0.6, kk.pick(C), { x: s * 1.75, y: i * 0.6, z: -0.35 }); }, g);
      const gates = Object.fromEntries((["shell", "wave", "star"] as const).map((s) => [s, b.piece({ z: -0.35 }, (kk) => { kk.box(2.1, low ? 0.8 : 2.1, 0.3, "#7d868a", { b: 0.06 }); kk.at({ y: low ? 0.45 : 1.2, z: 0.17, s: low ? 0.55 : 1.05 }, () => painting(kk, s, "#ffcf70", "glow")); }, g)]));
      const marks = Object.fromEntries((["fish", "sun", "hand", "spiral", "bird", "boat", "moon", "eye"] as const).map((s) => [s, b.piece({ x: low ? 1.9 : 1.75, y: low ? 0.75 : 2.0, z: 0.55 }, (kk) => { kk.box(0.95, 0.95, 0.2, "#6a7276", { y: -0.48, z: -0.16, b: 0.08 }); painting(kk, s, "#e8a05e", "glow"); }, g)]));
      return { d, wall, arch, gates, marks };
    });
    const floor = Object.fromEntries((["fish", "sun", "hand", "spiral", "bird", "boat", "moon", "eye"] as const).map((s) => [s, b.piece({ y: 0.03, z: 1.6, rx: -PI / 2, s: 1.7 }, (kk) => painting(kk, s, "#d98a4a", "glow"))]));
    const home = b.piece({ x: -2.4, z: -2.2 }, (kk) => { kk.bar([0, 0, 0], [0, 2.4, 0], 0.035, "#8a6844"); kk.cut([[0, 0], [0.75, 0.2], [0, 0.42]], 0.02, "#c8553d", { y: 1.9 }); });
    const torch = b.lamp(0.45, 1.6, 0.4, "#ffb45e", { i: 24, r: 10, glow: 1.5, op: 0.5, flicker: 0.22 }); for (const [x, z] of [[-3.1, 2.2], [3.2, -2.6]]) { for (let i = 0; i < 5; i++) k.cyl(0.05, 0.03, 0.1 + i * 0.04, "#7fe0d0", { l: "glow", x: x + i * 0.13, z: z + (i % 2) * 0.14 }); b.lamp(x + 0.2, 0.4, z, "#5fd0c4", { i: 5, r: 5, glow: 1.8, op: 0.45 }); }
    let moves = -1, off = 0, dir: keyof typeof DIR = "n", dark = 0;
    b.every(({ view, dt }) => {
      if (view.moves !== undefined && view.moves !== moves) { if (moves >= 0) { off = 1; dark = 1; } moves = view.moves; }
      off = Math.max(0, off - dt * 1.5); dark = Math.max(0, dark - dt * 2.2);
      for (const s of sides) { const e = view.exits?.find((x: any) => x.dir === s.d), open = !!e?.open; s.wall.visible = !open; s.arch.visible = open; for (const [n, g] of Object.entries(s.gates)) { g.visible = open && e.gate === n; g.position.y += ((e?.gateOpen ? 2.2 : 0) - g.position.y) * Math.min(1, dt * 3); if (e?.gateOpen && s.d === "s") g.visible = false; } for (const [n, g] of Object.entries(s.marks)) g.visible = open && e.paint === n; }
      for (const [n, g] of Object.entries(floor)) g.visible = view.here === n; home.visible = !!view.home; torch.set(1 - dark * 0.9);
    });
    b.pose = ({ kind, note }, r) => { if (kind !== "cave" || r !== "A") return null; if (note in DIR) dir = note as keyof typeof DIR; const [x, z, ry] = DIR[dir]; return { x: -x * 3.2 * off, y: 0, z: -z * 3.2 * off, ry: ry, anim: off > 0.02 ? "walk" : "idle" }; };
    b.weather("motes", [9, 3.5, 9], 0.6);
  },
};
const summit: SceneDef = {
  env: { bg: "#1d2a38", fog: ["#26384a", 16, 60], hemi: ["#8aa6c0", "#3a362c", 1.25], key: { c: "#cfe0f2", i: 1.4, at: [-6, 12, 8] }, rim: ["#a9cbe4", 0.55], cam: { dist: 10, pitch: 0.4 }, exposure: 1.2 },
  build(b) {
    const { k } = b;
    b.sky("#101b2a", "#2c4357", "#5d6f78", { clouds: 1 });
    k.cyl(10.4, 13, 9, "#5c6660", { y: -9, n: 26, sz: 0.8, top: "#6f7a62" }); for (let i = 0; i < 46; i++) { const a = i * 2.4, r = Math.sqrt(k.rand()) * 9.4; k.disc(k.range(0.4, 1.5), k.pick(["#6f7a62", "#7a8568", "#66705c", "#80877a"]), { x: Math.cos(a) * r, z: Math.sin(a) * r * 0.78, y: 0.004 + i * 0.0004, n: 12, sz: 0.7 }); }
    for (let i = 0; i < 34; i++) { const a = (i / 34) * 2 * PI; if (Math.sin(a) < 0.35) k.rock(k.range(0.4, 1.1), k.pick(["#707a78", "#7f8986", "#636d6b"]), { x: Math.cos(a) * 9.6, y: 0.05, z: Math.sin(a) * 7.3 }); }
    grass(k, 60, 17, 12, ["#7f8f62", "#93a070"], (x, z) => Math.hypot(x, z * 1.3) < 8);
    b.water(150, 150, { deep: "#14303f", shallow: "#3d6a78", amp: 0.8, seg: 60 }, { y: -22 });
    // The mast: a lattice that has been waiting for company.
    k.at({ x: 0, z: -3.6 }, () => { const H = 9; for (let s = 0; s < 4; s++) { const a = s * 1.571 + 0.785, c = (s + 1) * 1.571 + 0.785; k.bar([Math.cos(a) * 1.1, 0, Math.sin(a) * 1.1], [Math.cos(a) * 0.25, H, Math.sin(a) * 0.25], 0.055, "#a9604a"); for (let i = 0; i < 7; i++) { const r0 = 1.1 - (i / 7) * 0.85, r1 = 1.1 - ((i + 1) / 7) * 0.85, y0 = (i / 7) * H, y1 = ((i + 1) / 7) * H; k.bar([Math.cos(a) * r0, y0, Math.sin(a) * r0], [Math.cos(c) * r1, y1, Math.sin(c) * r1], 0.025, i % 2 ? "#e8dfcf" : "#a9604a", { n: 5 }); k.bar([Math.cos(a) * r1, y1, Math.sin(a) * r1], [Math.cos(c) * r1, y1, Math.sin(c) * r1], 0.025, "#8a5a4a", { n: 5 }); } } }); b.round(0, -3.6, 1.3);
    const red = b.lamp(0, 9.3, -3.6, "#ff5a3a", { fake: true, glow: 2, op: 0.9 }); b.every(({ t }) => red.set(Math.sin(t * 2) > 0 ? 1 : 0.15));
    k.at({ x: 6.2, z: -3 }, () => { planks(k, 2.6, 2.2, ["#6d5238", "#7a5f44"], { y: 0.12 }); for (const x of [-1.2, 1.2]) for (const z of [-1, 1]) k.box(0.12, 2.2, 0.12, "#5c4636", { x, z }); k.box(3, 0.1, 2.6, "#4f6a6a", { y: 2.2, rx: 0.12 }); k.box(1.2, 0.8, 0.5, "#7a5f44", { y: 0.12, z: -0.6 }); k.at({ y: 1.7, x: 1.2, z: 1.1 }, () => lantern(k)); }); b.solid(6.2, -3.2, 2.8, 2.2); b.lamp(7.4, 1.9, -1.9, "#ffb765", { i: 14, r: 8, glow: 1.5 });
    b.lamp(-6, 1.4, -2, "#8fc4e8", { i: 8, r: 9, glow: 0.1, op: 0 });
    b.weather("rain", [22, 12, 17], 1); const l = b.add(new THREE.DirectionalLight("#cfe0ff", 0), { x: -4, y: 9, z: -6 }); lightning(b, l, 8);
    const map = b.piece({ x: 0.2, y: 1.2, z: 1.9 }, (kk) => kk.disc(0.4, "#e9dcbd", { rx: PI / 2 - 0.3, n: 20 })); map.visible = false; b.on("map", () => { map.visible = true; }); b.on("reset", () => { map.visible = false; });
    const boatL = b.lamp(-11, -7, -30, "#fff2cc", { fake: true, glow: 3, op: 0.9, flicker: 0 }); b.every(({ t }) => boatL.set(t % 3 < 0.35 || (t % 3 > 0.7 && t % 3 < 1.05) ? 1 : 0.05));
    b.marks = { A: [-0.7, 1.4, 0.6], B: [1.0, 1.4, -0.6], tuntun: [0.2, 1.2, 1.35], "eye-map": [0.2, 3.7, 1.75], "at-map": [0.2, 1.6, 1.15], "eye-breathe": [3.6, 7.8, 3.6], "at-breathe": [-1, -4, 2.4] };
    b.on("breathe", () => {});
  },
};
export const isl: Record<string, SceneDef> = { isl_beach: beach, isl_forest: forest, isl_camp: camp, isl_ravine: ravine, isl_mouth: mouth, isl_cave: cave, isl_summit: summit };
