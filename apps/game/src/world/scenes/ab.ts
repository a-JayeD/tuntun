import * as THREE from "three";
import { type Builder, PI, type SceneDef, lightning } from "../builder";
import type { Kit } from "../kit";
import { gull } from "../actors/creatures";
import { BRASS, COPPER, IRON, PAPER, VERDIGRIS, WOOD, barrel, boat, cobbles, crate, dial, flags, house, lampPost, lantern, pipeRun, planks, rocks, rug, shelf, speakingTube, stones, table, walls, window_ } from "../set";

const NIGHT = { hemi: ["#7f9fbd", "#2c241f", 1.15] as [string, string, number], rim: ["#8fb9d6", 0.45] as [string, number] };

/** The lighthouse seen from outside, base at y = 0. Returns where its lamp is. */
export function lighthouse(k: Kit, h = 13) {
  const r = h * 0.15, bands = 6;
  for (let i = 0; i < bands; i++) { const a = i / bands, b = (i + 1) / bands; k.cyl(r * (1 - a * 0.36), r * (1 - b * 0.36), (h * 0.74) / bands, i % 2 ? "#b4483a" : "#e8dfcf", { y: h * 0.74 * a, n: 22, j: 0.04, g: 0.12 }); }
  const t = h * 0.74, w = r * 0.64;
  k.cyl(r * 1.02, r * 1.16, h * 0.035, "#4a4038", { y: t, n: 22 }); k.cyl(r * 1.16, r * 1.16, h * 0.012, "#2f2a2c", { y: t + h * 0.035, n: 22 });
  for (let i = 0; i < 16; i++) { const a = (i / 16) * PI * 2; k.bar([Math.cos(a) * r * 1.1, t + h * 0.045, Math.sin(a) * r * 1.1], [Math.cos(a) * r * 1.1, t + h * 0.115, Math.sin(a) * r * 1.1], h * 0.0028, IRON, { n: 5 }); }
  k.ring(r * 1.1, h * 0.0036, IRON, { y: t + h * 0.115, rx: PI / 2, n: 30 }); k.ring(r * 1.1, h * 0.0024, IRON, { y: t + h * 0.08, rx: PI / 2, n: 30 });
  k.cyl(w, w, h * 0.045, "#e8dfcf", { y: t + h * 0.045, n: 16 }); k.cyl(w * 0.93, w * 0.93, h * 0.11, "#ffdf9c", { l: "glow", y: t + h * 0.09, n: 16, j: 0 });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; k.bar([Math.cos(a) * w, t + h * 0.085, Math.sin(a) * w], [Math.cos(a) * w, t + h * 0.205, Math.sin(a) * w], h * 0.0042, IRON, { n: 5 }); }
  k.cyl(w * 1.16, w * 0.2, h * 0.075, "#b4483a", { y: t + h * 0.2, n: 18 }); k.ball(h * 0.016, BRASS, { y: t + h * 0.285 }); k.bar([0, t + h * 0.28, 0], [0, t + h * 0.34, 0], h * 0.002, IRON);
  for (let i = 0; i < 4; i++) k.at({ y: h * (0.13 + i * 0.15), ry: 0.4 + i * 1.1 }, () => { k.box(h * 0.034, h * 0.052, h * 0.02, "#4a4038", { z: r * (1 - i * 0.075) - h * 0.012 }); k.box(h * 0.022, h * 0.038, h * 0.022, "#ffc873", { l: "glow", y: h * 0.007, z: r * (1 - i * 0.075) - h * 0.011 }); });
  k.box(h * 0.075, h * 0.13, h * 0.03, "#3d5a63", { z: r - h * 0.008 });
  return t + h * 0.145;
}
/** Two opposite beams that sweep. */
function sweep(b: Builder, x: number, y: number, z: number, len = 34, speed = 0.45, strength = 0.42) {
  const g = b.add(new THREE.Group(), { x, y, z });
  for (const s of [0, PI]) { const m = beamOf(b, len, strength); m.rotation.set(0, s, 0); const h = new THREE.Group(); h.rotation.y = s; m.rotation.set(PI / 2, 0, 0); h.add(m); g.add(h); }
  b.every(({ t }) => { g.rotation.y = t * speed; });
  return g;
}
const beamOf = (b: Builder, len: number, s: number) => { const m = b.beam("#ffe2a6", len, 0.35, 3, s, {}); b.root.remove(m); return m; };
/** Eighteen answering lights on the horizon. */
function answers(b: Builder, r = 46, y = -4.4, from = -1.0, to = 1.0) {
  const lights = Array.from({ length: 18 }, (_, i) => { const a = from + ((to - from) * (i + 0.5)) / 18 + Math.sin(i * 7.7) * 0.02, l = b.lamp(Math.sin(a) * r, y + Math.sin(i * 3.1) * 0.4, -Math.cos(a) * r, "#ffd88f", { fake: true, glow: 3.4, op: 0.95, flicker: 0 }); l.set(0); return l; });
  let on = 0, goal = 0, wait = 0;
  b.every(({ dt }) => { wait -= dt; if (wait < 0 && on !== goal) { on += Math.sign(goal - on); wait = goal ? 0.16 : 0.32; } lights.forEach((l, i) => { const m = l.sprite.material as THREE.SpriteMaterial, want = (i * 7) % 18 < on || (goal === 1 && i === 0) ? 0.95 : 0; m.opacity += (want - m.opacity) * Math.min(1, dt * 3); l.sprite.visible = m.opacity > 0.02; }); });
  return (n: number) => { goal = n; };
}

const harbor: SceneDef = {
  env: { bg: "#33475a", fog: ["#3a5064", 16, 62], hemi: ["#9db7cc", "#3a3230", 1.5], key: { c: "#ffc793", i: 1.5, at: [-9, 12, 9] }, rim: ["#a9cbe0", 0.5], cam: { dist: 11 }, exposure: 1.12 },
  build(b) {
    const { k } = b;
    b.sky("#2c3f55", "#5b7388", "#c79a78", { clouds: 1 });
    cobbles(k, 30, 9.4, "#717a80", 0, -1.6);
    k.box(30, 1.7, 0.7, "#59626a", { y: -1.72, z: 3.4 }); for (let i = 0; i < 26; i++) k.box(1.06, 0.2, 0.86, "#8b9398", { x: -14.4 + i * 1.15, y: -0.14, z: 3.4, j: 0.14 });
    [["#a9604a", 3.6, 5, "#4c4550"], ["#d8c79f", 3, 4.2, "#6a4438"], ["#5e8288", 3.8, 5.6, "#41434f"], ["#c98f57", 2.8, 4, "#4c4550"], ["#8c6f8a", 3.4, 5.2, "#5a4038"], ["#cfd2c2", 3.2, 4.4, "#41434f"]].forEach(([c, w, h, r], i) => k.at({ x: -12.6 + i * 3.95, z: -7.6 + Math.sin(i * 2.3) * 0.35 }, () => house(k, w as number, h as number, c as string, { roof: r as string, boards: true, lit: 0.42, door: ["#3d5a63", "#7d3b34", "#c9a14a"][i % 3], sign: i === 1 ? "#c9973f" : i === 4 ? "#5d9384" : undefined })));
    // The man nailing a chair to a wall.
    k.at({ x: 3.1, y: 1.1, z: -6.15, rz: 0.5, rx: 1.4 }, () => { k.box(0.44, 0.05, 0.42, "#8a6844"); for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(0.04, 0.4, 0.04, "#8a6844", { x: x * 0.18, z: z * 0.17, y: -0.4 }); });
    for (const x of [-11, -4, 3, 10]) k.at({ x, z: 2.5 }, () => lampPost(k, 3.1));
    for (const x of [-11, 3]) b.lamp(x, 3.0, 2.5, "#ffc27a", { i: 11, r: 8, glow: 1.9 });
    for (const x of [-4, 10]) b.lamp(x, 3.0, 2.5, "#ffc27a", { fake: true, glow: 1.9 });
    for (const [x, z, s] of [[-13, 0.4, 0.8], [-12.3, 1.2, 0.6], [-12.9, 0.7, 0], [8.4, -4.6, 0.75], [9.3, -4.4, 0.6]] as const) if (s) k.at({ x, z, ry: x }, () => crate(k, s));
    for (const [x, z] of [[-7.6, -4.7], [-6.9, -4.4], [12.3, 1], [12.9, 0.3]]) k.at({ x, z }, () => barrel(k));
    k.at({ x: -8.6, z: 1.7 }, () => { for (let i = 0; i < 5; i++) k.ring(0.42 - i * 0.035, 0.045, "#a08a5e", { y: 0.05 + i * 0.08, rx: PI / 2, n: 18 }); });
    for (let i = 0; i < 5; i++) k.at({ x: -13 + i * 6.4, z: 3.2 }, () => k.turn([[0.17, 0], [0.13, 0.1], [0.12, 0.34], [0.2, 0.42], [0.2, 0.5], [0.001, 0.54]], "#2b3036", { n: 12 }));
    // Nets, a notice, bunting that has seen better summers.
    k.at({ x: 0, z: -5.9 }, () => { for (let i = 0; i < 22; i++) { const u = i / 21, x = -13 + u * 26, y = 3.5 - Math.sin(u * PI * 4) ** 2 * 0.5; k.cut([[-0.13, 0], [0.13, 0], [0, -0.28]], 0.01, ["#c9604a", "#e1b95c", "#5d9384", "#e8dfcf"][i % 4], { x, y, z: 0.4, ry: 0.1 * Math.sin(i * 3), rz: Math.sin(i * 5) * 0.2 }); } });
    b.water(120, 60, { deep: "#1c3a4a", shallow: "#48737c", amp: 0.16, glint: "#ffcf9a" }, { y: -1.35, z: 34 }); b.water(180, 90, { deep: "#1c3a4a", shallow: "#48737c", amp: 0.2, seg: 46 }, { y: -1.5, z: -40 });
    [[-7.5, 5.8, 0.4, "#3f6f7a"], [-1.4, 6.6, -0.2, "#a9604a"], [6.6, 5.6, 0.15, "#d8c79f"]].forEach(([x, z, ry, c], i) => { const g = b.piece({ x: x as number, y: -1.3, z: z as number, ry: (ry as number) + 1.3 }, (kk) => { boat(kk, 3.6, c as string); if (i < 2) { kk.bar([0, 0.2, 0.2], [0, 3.5, 0.2], 0.05, "#6d4a2f"); kk.bar([0, 1.1, 0.2], [0, 1.3, -1.5], 0.035, "#6d4a2f"); kk.ball(0.18, "#d8c79f", { y: 1.18, z: -0.7, sz: 4, n: 9 }); } }); b.every(({ t }) => { g.position.y = -1.3 + Math.sin(t * 1.1 + i * 2) * 0.09; g.rotation.z = Math.sin(t * 0.9 + i) * 0.05; }); });
    // The headland and its lighthouse.
    rocks(k, 16, 17, -25, 6, "#4b5560", [1.6, 3.4]);
    for (let i = 0; i < 7; i++) k.rock(3.4 - i * 0.12, "#56616a", { x: 14 + i * 1.5, y: -0.6 + Math.sin(i) * 0.5, z: -25 + Math.cos(i * 2) * 2 });
    let top = 0; k.at({ x: 17.5, y: 2.1, z: -25 }, () => { top = lighthouse(k, 13) + 2.1; });
    const beams = sweep(b, 17.5, top, -25, 34, 0.55, 0.5), lamp = b.lamp(17.5, top, -25, "#ffe2a6", { fake: true, glow: 7, op: 0.9, flicker: 0 });
    b.on("reset", () => { beams.visible = true; lamp.set(1); }); b.on("lights-out", () => { beams.visible = false; lamp.set(0); });
    for (let i = 0; i < 4; i++) { const g = gull(b.q); b.add(g.object, { x: i * 3 - 4, y: 6 + i, z: -8 }); b.every(({ t, dt }) => { const a = t * 0.35 + i * 1.6; g.object.position.set(Math.cos(a) * (6 + i) + 2, 6 + i * 0.7 + Math.sin(t + i) * 0.3, Math.sin(a) * 6 - 5); g.object.rotation.y = -a; g.update(dt); }); }
    b.weather("rain", [32, 11, 20], 0.75); lightning(b, null, 14);
    b.marks = { A: [-1.7, 1.2, 0.5], B: [-0.3, 1.3, -0.5], "eye-lights-out": [-5.2, 7.4, 2.6], "at-lights-out": [8.5, -14, 5.2], "eye-title": [-8, 12.5, 3.4], "at-title": [5, -8, 3.2] };
  },
};

const lamp: SceneDef = {
  env: { bg: "#18293a", fog: ["#1b2c3d", 18, 60], hemi: ["#7f9fbd", "#34281f", 1.25], key: { c: "#bcd3ea", i: 1.35, at: [6, 11, 7] }, rim: ["#8fb9d6", 0.5], cam: { dist: 9.6, pitch: 0.46, fov: 40 }, exposure: 1.18 },
  build(b) {
    const { k } = b, N = 12, R = 6.1, side = 2 * R * Math.tan(PI / N);
    b.sky("#0d1a29", "#25405a", "#46637a", { clouds: 1 });
    b.water(150, 150, { deep: "#0d2434", shallow: "#2c5566", amp: 0.7, seg: 60, glint: "#a9cfe0" }, { y: -15 });
    k.disc(R * 1.04, "#4e3726", { y: -0.04, n: 36 });
    // Boards radiate from the lens like a compass.
    for (let ring = 0; ring < 4; ring++) { const r0 = 1.2 + ring * 1.22, n = 14 + ring * 8; for (let i = 0; i < n; i++) k.box((2 * PI * (r0 + 0.61)) / n - 0.025, 0.05, 1.19, k.pick(WOOD), { ...polar((i / n) * 2 * PI + ring * 0.1, r0 + 0.61), y: -0.045, ry: (i / n) * 2 * PI + ring * 0.1, b: 0.008, j: 0.13, g: 0 }); }
    k.ring(1.24, 0.03, BRASS, { rx: PI / 2, n: 48 }); k.ring(4.88, 0.025, BRASS, { rx: PI / 2, n: 60 });
    for (let i = 0; i < N; i++) {
      const a = ((i + 0.5) / N) * PI * 2, far = Math.cos(a) < 0.35;
      k.at({ x: Math.sin(a) * R, z: Math.cos(a) * R, ry: a + PI }, () => {
        k.card(side, 1.05, "#5c4a3d", { l: "wall", top: "#6f5a49" }); k.card(side, 0.9, "#3b4f5a", { l: "wall", y: 3.35 });
        if (!far) return;
        k.box(side, 0.12, 0.2, "#7a5b3f", { y: 1.02, z: 0.06 }); k.box(side, 0.13, 0.16, "#7a5b3f", { y: 3.3, z: 0.04 });
        for (const x of [-side / 2, side / 2]) k.box(0.15, 3.5, 0.17, "#6a4e37", { x, z: 0.03 });
        for (const x of [-0.5, 0.5]) k.box(0.045, 2.3, 0.05, BRASS, { x: x * side * 0.36, y: 1.1 }); for (const y of [1.85, 2.6]) k.box(side, 0.045, 0.05, BRASS, { y });
        k.card(side, 2.25, "#9cc4d8", { l: "glass", y: 1.1 });
        for (let p = 0; p < 3; p++) k.box(side / 3 - 0.09, 0.72, 0.03, "#66503f", { x: (p - 1) * (side / 3), y: 0.14, z: 0.03 });
      });
      if (far) b.round(Math.sin(a) * (R + 0.35), Math.cos(a) * (R + 0.35), 0.8);
    }
    for (const [x, z] of [[-5.4, 5.4], [5.4, 5.4], [-5.4, -5.4], [5.4, -5.4]]) b.round(x, z, 3.0);
    // The great lens.
    k.cyl(1.25, 1.1, 0.22, IRON, { z: -0.9, n: 28 }); k.cyl(0.95, 0.72, 0.5, "#5d6a70", { y: 0.22, z: -0.9, n: 20 }); k.ring(0.98, 0.05, BRASS, { y: 0.24, z: -0.9, rx: PI / 2, n: 28 });
    for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; k.ball(0.045, BRASS, { x: Math.cos(a) * 1.12, y: 0.22, z: -0.9 + Math.sin(a) * 1.12, n: 6 }); }
    const lens = b.add(new THREE.Group(), { y: 1.75, z: -0.9 });
    const cage = b.piece({}, (kk) => {
      for (const s of [-1, 1]) { kk.ring(1.02, 0.05, BRASS, { y: s * 0.98, rx: PI / 2, n: 32 }); kk.ring(0.6, 0.035, BRASS, { y: s * 1.12, rx: PI / 2, n: 24 }); }
      for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2 + 0.39; kk.pipe([[Math.cos(a) * 0.6, 1.12, Math.sin(a) * 0.6], [Math.cos(a) * 1.04, 0.9, Math.sin(a) * 1.04], [Math.cos(a) * 1.06, -0.9, Math.sin(a) * 1.06], [Math.cos(a) * 0.6, -1.12, Math.sin(a) * 0.6]], 0.028, BRASS, { n: 6 }); }
      for (let i = 0; i < 4; i++) kk.at({ ry: (i * PI) / 2 }, () => { for (const [r, t] of [[0.62, 0.07], [0.46, 0.065], [0.3, 0.06]]) kk.ring(r, t, "#cfeaf0", { l: "glass", z: 0.92, n: 26 }); kk.ball(0.22, "#e9fbff", { l: "glass", z: 0.92, sz: 0.5 }); kk.ring(0.7, 0.03, BRASS, { z: 0.94, n: 28 }); });
      kk.cyl(0.92, 0.92, 1.7, "#bfe3ee", { l: "glass", y: -0.85, n: 24, open: true });
    }, lens);
    const core = b.piece({}, (kk) => { kk.cyl(0.09, 0.13, 0.5, BRASS, { y: -0.75 }); kk.ball(0.17, "#fff1c9", { l: "glow", y: -0.1, sy: 1.5 }); }, lens);
    const heart = b.lamp(0, 1.8, -0.9, "#ffd38a", { i: 26, r: 12, glow: 3.6, op: 0.6 });
    const rays = new THREE.Group(); lens.add(rays);
    for (const s of [0, PI]) { const h = new THREE.Group(), m = beamOf(b, 30, 0.34); m.rotation.x = PI / 2; h.rotation.y = s; h.add(m); rays.add(h); }
    let lit = 0, yaw = 0, pit = 0;
    b.every(({ kind, view, dt, cue, t }) => {
      const on = kind === "beacon" ? 1.25 : kind === "lens" ? 0.45 : cue === "lights-on" ? 0.5 : kind === "glyphs" ? 0.35 : kind === "fuses" && view.breaker && view.main ? 0.6 : 0.03;
      lit += (on - lit) * Math.min(1, dt * 1.5); heart.set(lit); (core.children[0] as THREE.Mesh).visible = true;
      rays.visible = kind === "beacon"; core.scale.setScalar(0.7 + lit * 0.4);
      const wantYaw = kind === "beacon" ? ((view.angle ?? 0) * PI) / 180 : kind === "lens" ? ((view.bearing ?? 0) * PI) / 180 : yaw + dt * 0.02, d = Math.atan2(Math.sin(wantYaw - yaw), Math.cos(wantYaw - yaw));
      yaw += d * Math.min(1, dt * 7); pit += (((kind === "lens" ? (view.elevation ?? 0) : 0) * -0.012) - pit) * Math.min(1, dt * 5);
      cage.rotation.set(0, yaw, 0); lens.rotation.x = pit; lens.rotation.z = kind === "lens" ? (view.tilt ?? 0) * 0.022 : Math.sin(t * 0.7) * 0.004; rays.rotation.y = yaw;
    });
    b.round(0, -0.9, 1.15);
    k.at({ x: -1.95, z: -4.9 }, () => speakingTube(k)); b.round(-1.95, -4.9, 0.3);
    k.at({ x: -5.05, z: -0.4, ry: PI / 2 }, () => { for (let i = 0; i < 4; i++) k.bar([-0.25 + i * 0.16, 1.15, 0], [-0.25 + i * 0.16, 0.7 - (i % 2) * 0.1, 0.05], 0.012, "#8a7a5e"); });
    k.at({ x: 1.6, z: -5.1, ry: -0.2 }, () => { table(k, 1.5, 0.55, 0.8); k.box(0.42, 0.015, 0.3, PAPER, { y: 0.8, x: -0.3, ry: 0.2 }); k.box(0.3, 0.06, 0.22, "#7d3b34", { y: 0.8, x: 0.3, ry: -0.3 }); k.cyl(0.05, 0.05, 0.09, "#e8dfcf", { y: 0.8, x: 0.02, z: 0.1 }); k.at({ x: 0.55, y: 0.8, z: -0.05 }, () => lantern(k)); });
    b.solid(1.6, -5.1, 1.5, 0.6); b.lamp(2.15, 1.0, -5.05, "#ffb765", { i: 9, r: 7, glow: 1.3 });
    rugRound(k, 0, 3.1);
    k.at({ x: -3.7, y: 3.1, z: -3.9 }, () => lantern(k)); k.bar([-3.7, 3.45, -3.9], [-3.7, 4.2, -3.9], 0.01, IRON); b.lamp(-3.7, 3.22, -3.9, "#ffb765", { i: 12, r: 8, glow: 1.4 });
    k.at({ x: 4.0, y: 3.1, z: -3.6 }, () => lantern(k)); k.bar([4.0, 3.45, -3.6], [4.0, 4.2, -3.6], 0.01, IRON); b.lamp(4.0, 3.22, -3.6, "#ffb765", { i: 12, r: 8, glow: 1.4 });
    for (let i = 0; i < 6; i++) k.box(k.range(0.2, 0.32), 0.012, k.range(0.16, 0.24), PAPER, { x: k.range(-4, 4), y: 0.01 + i * 0.002, z: k.range(1, 4.4), ry: k.range(0, 3) });
    b.weather("dust", [11, 4, 11]); b.add(new THREE.Group()); b.weather("rain", [26, 14, 9], 0.7, [0, -6, -12]);
    const flash = b.add(new THREE.DirectionalLight("#bcd6f2", 0), { x: -4, y: 9, z: -10 }); lightning(b, flash, 11);
    b.marks = { A: [2.0, 2.6, 0.7], B: [-1.2, 2.6, 0], tuntun: [3.1, 1.9, 0.95] };
  },
};
const polar = (a: number, r: number) => ({ x: Math.sin(a) * r, z: Math.cos(a) * r });
function rugRound(k: Kit, x: number, z: number) { for (const [r, c, y] of [[1.35, "#7a3a35", 0.012], [1.15, "#c9a14a", 0.016], [1.08, "#2f5561", 0.02], [0.6, "#c9a14a", 0.024], [0.54, "#7a3a35", 0.028]] as const) k.disc(r, c, { x, y, z, j: 0, n: 32 }); for (let i = 0; i < 12; i++) k.disc(0.085, "#e8dfcf", { ...at2(x, z, polar((i / 12) * 2 * PI, 0.84)), y: 0.024, n: 4, j: 0 }); }
const at2 = (x: number, z: number, p: { x: number; z: number }) => ({ x: x + p.x, z: z + p.z });

const archive: SceneDef = {
  env: { bg: "#142329", fog: ["#1a2f36", 14, 44], hemi: ["#7fb3b5", "#2a2620", 1.1], key: { c: "#b9dbe0", i: 1.25, at: [-5, 11, 7] }, rim: ["#86c7c9", 0.5], cam: { dist: 9.8, pitch: 0.46, fov: 40 }, exposure: 1.2 },
  build(b) {
    const { k, w, d } = b;
    walls(b, 4.6, "#4d5b5a", { top: "#5f6c68", trim: "#3d3128", dado: "#3f3329", dadoH: 1.2 });
    k.at({ z: -d / 2 }, () => stones(k, w, 4.4, "#5a6866", 0.22));
    flags(k, w, d, "#66716c", { size: 0.95 });
    // Shelves stand between the valve pipes.
    for (const [x, sw, h] of [[-5.05, 1.7, 3.1], [-1.4, 2.3, 3.4], [2.45, 1.9, 3.1], [6.2, 1.9, 3.4]] as const) { k.at({ x, z: -d / 2 + 0.26 }, () => shelf(k, sw, h, { fill: 0.8 })); b.solid(x, -d / 2 + 0.3, sw, 0.6); }
    for (const z of [0.6, 3.6]) k.at({ x: -w / 2 + 0.26, z, ry: PI / 2 }, () => shelf(k, 2.2, 3, { fill: 0.65 }));
    k.at({ x: w / 2 - 0.26, z: 3.4, ry: -PI / 2 }, () => shelf(k, 2.4, 3, { fill: 0.6 }));
    for (const x of [-3.4, 0.6, 4.3]) k.at({ x, z: -d / 2 }, () => window_(k, 0.8, 1.05, "#3d3128", "#7fb8c4", { arch: true, y: 2.75, bars: [2, 2] }));
    for (const x of [-3.4, 0.6, 4.3]) b.beam("#a9dbe4", 6.5, 0.4, 1.5, 0.2, { x, y: 3.3, z: -d / 2 + 0.1, rx: 2.2 });
    pipeRun(k, [[-8, 4.0, -5.2], [-6.6, 4.0, -5.2], [8, 4.0, -5.2]], 0.09, VERDIGRIS); pipeRun(k, [[-7.8, 0.35, -5.1], [7.8, 0.35, -5.1]], 0.07);
    k.at({ x: -0.1, z: -4.95 }, () => speakingTube(k));
    k.at({ x: 6.7, z: -4.2 }, () => { for (let i = 0; i < 4; i++) k.box(1.3, 0.2, 0.42, "#6b736e", { y: i * 0.2, z: 0.9 - i * 0.4 }); });
    // A chandelier made of ship's lanterns.
    k.ring(0.6, 0.03, IRON, { y: 3.75, z: -3.4, rx: PI / 2, n: 28 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; k.at({ x: Math.cos(a) * 0.6, y: 3.45, z: -3.4 + Math.sin(a) * 0.6, s: 0.75 }, () => lantern(k)); k.bar([Math.cos(a) * 0.6, 3.75, -3.4 + Math.sin(a) * 0.6], [0, 4.6, -3.4], 0.008, IRON); }
    b.lamp(0, 3.4, -3.0, "#ffbe74", { i: 26, r: 13, glow: 2.6, op: 0.4 });
    k.at({ x: -7.2, y: 1.8, z: 2.2 }, () => lantern(k)); b.lamp(-7, 2, 2.2, "#ffb765", { i: 9, r: 7 }); k.at({ x: 7.2, y: 1.8, z: 1.2 }, () => lantern(k)); b.lamp(7, 2, 1.2, "#ffb765", { i: 9, r: 7 });
    k.at({ x: -4.2, z: 3.9 }, () => { table(k, 1.7, 0.8, 0.78); for (let i = 0; i < 4; i++) k.box(0.32, 0.06, 0.24, ["#7d3b34", "#3e5a63", "#8a6b3a", "#5d3f5c"][i], { y: 0.78 + i * 0.062, x: -0.35, ry: i * 0.3 }); k.box(0.5, 0.015, 0.36, PAPER, { y: 0.785, x: 0.35, ry: -0.2 }); k.turn([[0.05, 0], [0.07, 0.02], [0.015, 0.06], [0.012, 0.3], [0.13, 0.34], [0.15, 0.4], [0.001, 0.5]], "#3f7a5d", { x: 0.62, y: 0.78, n: 14 }); }); b.solid(-4.2, 3.9, 1.8, 0.9);
    // Everything that floats, floats.
    const floats: { g: THREE.Group; p: number; h: number }[] = [];
    for (let i = 0; i < 16; i++) { const x = k.range(-7, 7), z = k.range(-3.4, 4.6), g = b.piece({ x, z, ry: k.range(0, 6) }, (kk) => (i % 4 === 0 ? kk.box(0.4, 0.012, 0.28, PAPER) : i % 5 === 1 ? crate(kk, 0.32) : kk.box(0.3, 0.055, 0.22, ["#7d3b34", "#3e5a63", "#8a6b3a", "#4d5a3d"][i % 4]))); floats.push({ g, p: i * 1.7, h: i % 5 === 1 ? -0.14 : -0.01 }); }
    const sea = b.water(w, d, { deep: "#173f47", shallow: "#4b8e8d", amp: 0.035, opacity: 0.78, glint: "#ffd9a0" }); let level = 0.05;
    b.every(({ t, dt, kind, view, calm }) => { const want = kind === "flood" ? 0.05 + (view.level ?? 0) * 0.0092 : kind === "chime" ? 0.03 : 0.06; level += (want - level) * Math.min(1, dt * 1.4); sea.position.y = level; for (const f of floats) { f.g.position.y = level + f.h + (calm ? 0 : Math.sin(t * 1.4 + f.p) * 0.02); f.g.rotation.z = Math.sin(t * 1.1 + f.p) * 0.05; f.g.rotation.y += dt * 0.03 * Math.sin(f.p); } });
    b.weather("motes", [15, 4, 10]);
    b.marks = { A: [-1, 2, 0.4], B: [0.8, 2.3, -0.3], tuntun: [1.5, 2.2, 1.05] };
  },
};

const engine: SceneDef = {
  env: { bg: "#1b1614", fog: ["#241a16", 14, 42], hemi: ["#93a6b5", "#2c201a", 1.25], key: { c: "#ffe2bd", i: 1.5, at: [5, 11, 7] }, rim: ["#ffb27a", 0.42], cam: { dist: 9.4, pitch: 0.45, fov: 40 }, exposure: 1.18 },
  build(b) {
    const { k, w, d } = b;
    walls(b, 4.8, "#56504d", { top: "#665d57", trim: "#2f2a2c", dado: "#3d3431", dadoH: 1.3 });
    k.at({ z: -d / 2 }, () => stones(k, w, 4.6, "#6d625b", 0.35));
    flags(k, w, d, "#5d5650", { size: 1.25, gap: "#15110f" });
    for (let i = 0; i < 22; i++) k.box(0.05, 0.02, 1.6, IRON, { x: -1.4 + i * 0.133, y: 0.02, z: 1.2 });
    // The boiler, with somebody's chalk on it.
    k.at({ x: 0, z: -4.0 }, () => { k.cyl(1.0, 1.0, 3.4, "#6b4436", { rz: PI / 2, x: 1.7, y: 1.35, n: 26 }); for (const x of [-1.6, -0.8, 0, 0.8, 1.6]) { k.ring(1.02, 0.045, IRON, { x, y: 1.35, ry: PI / 2, n: 30 }); for (let i = 0; i < 10; i++) k.ball(0.028, BRASS, { x: x + 0.07, y: 1.35 + Math.sin(i * 0.628) * 1.02, z: Math.cos(i * 0.628) * 1.02, n: 5 }); } for (const x of [-1.2, 1.2]) k.box(0.4, 0.5, 1.5, "#3b3330", { x }); k.box(1.0, 0.72, 0.16, IRON, { y: 0.32, z: 0.92 }); k.box(0.78, 0.5, 0.18, "#ff8a3a", { l: "glow", y: 0.42, z: 0.93 }); for (let i = 0; i < 6; i++) k.box(0.05, 0.52, 0.2, IRON, { x: -0.33 + i * 0.13, y: 0.41, z: 0.94 }); k.cyl(0.3, 0.3, 2.6, IRON, { x: 1.1, y: 2.25, n: 14 }); k.at({ x: -0.95, y: 2.1, z: 0.72, rx: -0.6 }, () => dial(k, 0.2, 0.55)); k.at({ x: -0.35, y: 2.2, z: 0.6, rx: -0.7 }, () => dial(k, 0.15, 0.3)); });
    b.solid(0, -4.2, 3.8, 1.8); const fire = b.lamp(0, 0.75, -2.75, "#ff8a3a", { i: 11, r: 8, glow: 2.2, op: 0.6, flicker: 0.3 }); void fire;
    pipeRun(k, [[-7, 4.1, -4.7], [-3.4, 4.1, -4.7], [-3.4, 3.0, -4.7], [-1.7, 3.0, -4.6], [-1.7, 1.5, -4.2]], 0.1); pipeRun(k, [[7, 3.6, -4.7], [5.4, 3.6, -4.7], [5.4, 0.2, -4.7]], 0.12, VERDIGRIS); pipeRun(k, [[7, 4.2, -4.6], [2.6, 4.2, -4.6], [2.6, 1.6, -4.3]], 0.08);
    // The drive shaft with its loose bearing, and gears that really mesh.
    const gear = (kk: Kit, r: number, n: number, c: string) => { kk.cyl(r, r, 0.16, c, { rx: PI / 2, n: 26, y: 0 }); for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2; kk.box(0.13, 0.17, 0.16, c, { x: Math.cos(a) * r, y: Math.sin(a) * r, z: 0.08, rz: a - PI / 2 }); } for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2; kk.cyl(r * 0.2, r * 0.2, 0.18, "#231c1a", { x: Math.cos(a) * r * 0.58, y: Math.sin(a) * r * 0.58, rx: PI / 2, n: 12 }); } kk.cyl(r * 0.2, r * 0.2, 0.3, BRASS, { rx: PI / 2, n: 14 }); };
    const g1 = b.piece({ x: 4.6, y: 2.6, z: -4.75 }, (kk) => gear(kk, 0.95, 22, COPPER)), g2 = b.piece({ x: 6.05, y: 3.05, z: -4.75 }, (kk) => gear(kk, 0.52, 12, BRASS)), g3 = b.piece({ x: 3.4, y: 1.55, z: -4.75 }, (kk) => gear(kk, 0.6, 14, IRON));
    b.every(({ dt, kind, view, calm }) => { const s = (kind === "beacon" ? 0.4 + (view.rpm ?? 0) * 0.03 : kind === "lens" ? 0.7 : 0.08) * (calm ? 0.4 : 1) * dt; g1.rotation.z += s; g2.rotation.z -= (s * 22) / 12; g3.rotation.z -= (s * 22) / 14; });
    k.at({ x: -5.9, z: 2.9, ry: PI / 2 - 0.2 }, () => { table(k, 1.8, 0.7, 0.85, "#5c4636"); k.box(0.3, 0.16, 0.2, "#7d3b34", { y: 0.85, x: -0.5 }); k.bar([0.1, 0.88, 0], [0.6, 0.88, 0.12], 0.02, "#9aa3a8"); k.ring(0.06, 0.02, "#9aa3a8", { x: 0.1, y: 0.88, rx: PI / 2 }); }); b.solid(-5.9, 2.9, 0.9, 1.9);
    k.at({ x: 5.6, z: 3 }, () => { for (let i = 0; i < 16; i++) k.rock(k.range(0.12, 0.24), "#2a2726", { x: k.range(-0.6, 0.6), y: 0.08 + k.range(0, 0.25), z: k.range(-0.5, 0.5) }); k.bar([0.3, 0.1, 0.2], [0.75, 1.1, -0.2], 0.025, "#8a6844"); }); b.round(5.6, 3, 0.75);
    k.at({ x: -6.4, z: -3.8 }, () => { barrel(k); k.at({ x: 0.7, z: 0.1 }, () => barrel(k, 0.75)); }); b.round(-6.1, -3.8, 0.7);
    k.at({ x: -4.9, z: -4.7 }, () => speakingTube(k));
    for (const [x, z] of [[-5, -1.6], [5.2, -0.8]]) { k.at({ x, y: 3.1, z }, () => lantern(k)); k.bar([x, 3.45, z], [x, 4.8, z], 0.01, IRON); b.lamp(x, 3.2, z, "#ffca8c", { i: 13, r: 9, glow: 1.6 }); }
    b.weather("embers", [6, 3.5, 3], 0.8, [0, 0.5, -2.6]); b.weather("dust", [13, 4, 9], 0.6);
    b.marks = { A: [-0.9, 2, 0.4], B: [0.9, 2, -0.4] };
  },
};

const stair: SceneDef = {
  env: { bg: "#161d25", fog: ["#1b2530", 10, 34], hemi: ["#8aa4bd", "#2e2620", 1.1], key: { c: "#ffd3a0", i: 1.7, at: [4, 10, 6] }, rim: ["#9cc0d8", 0.5], cam: { dist: 8 }, exposure: 1.2 },
  build(b) {
    const { k } = b, N = 14, R = 4.6, side = 2 * R * Math.tan(PI / N);
    for (let i = 0; i < N; i++) { const a = ((i + 0.5) / N) * PI * 2; k.at({ x: Math.sin(a) * R, z: Math.cos(a) * R, ry: a + PI }, () => { k.card(side + 0.02, 7, "#4c5660", { l: "wall", top: "#5d6873" }); if (Math.cos(a) < 0.3) stones(k, side, 6.5, "#69747d", 0.45); }); }
    k.disc(R, "#20262b", { y: -0.03, n: 32 }); for (let r = 0; r < 4; r++) for (let i = 0; i < 8 + r * 7; i++) { const a = (i / (8 + r * 7)) * PI * 2 + r * 0.2, rr = 0.6 + r * 1.1; k.box((2 * PI * (rr + 0.1)) / (8 + r * 7) - 0.05, 0.06, 1.04, "#78828a", { ...polar(a, rr + 0.1), y: -0.05, ry: a, j: 0.14, g: 0 }); }
    // The spiral stair climbs the back wall and sinks out of sight in front.
    for (let i = 0; i < 26; i++) { const a = 2.15 + i * 0.165, y = i * 0.2; k.at({ ...polar(a, 3.5), y, ry: a }, () => { k.box(0.72, 0.17, 1.9, "#8b949b", { j: 0.1 }); if (i % 2 === 0) k.bar([0, 0.17, -0.9], [0, 1.15, -0.9], 0.022, IRON); }); }
    k.pipe(Array.from({ length: 14 }, (_, i) => { const a = 2.15 + i * 2 * 0.165, p = polar(a, 2.6); return [p.x, i * 0.4 + 1.17, p.z] as [number, number, number]; }), 0.04, BRASS, { seg: 90 });
    k.at({ x: 0, z: -4.4 }, () => window_(k, 0.7, 1.1, "#3b4650", "#8fb8cf", { arch: true, y: 4, bars: [2, 2] }));
    k.at({ x: -3.6, z: -1.8 }, () => { k.at({ y: 1.9 }, () => lantern(k)); }); b.lamp(-3.4, 2.1, -1.7, "#ffb765", { i: 16, r: 9 });
    k.at({ x: 3.4, y: 2.0, z: -2 }, () => lantern(k)); b.lamp(3.3, 2.2, -1.9, "#ffb765", { i: 16, r: 9 });
    k.at({ x: 0, z: 3.9 }, () => { k.box(2, 2.8, 0.2, "#5c3f29"); });
    const sea = b.water(10, 10, { deep: "#1a4552", shallow: "#6aa3a8", amp: 0.1, opacity: 0.85 }, { y: -2 }); let h = -2, goal = -2;
    b.on("reset", () => { goal = h = -2; }); b.on("wave", () => { goal = 1.1; });
    b.every(({ dt, t }) => { h += (goal - h) * Math.min(1, dt * 1.8); sea.position.y = h; sea.rotation.z = Math.sin(t * 2) * 0.05 * (goal > 0 ? 1 : 0); sea.visible = h > -1.4; });
    b.weather("dust", [8, 6, 8]);
    b.marks = { A: [-0.75, 1.2, 0.5], B: [0.75, 1.2, -0.5], tuntun: [0.05, 0.7, 1.35], "eye-wave": [1.6, 3.6, 3.2], "at-wave": [0, -2, 1.2] };
  },
};

const sea: SceneDef = {
  env: { bg: "#0f1d2d", fog: ["#1a2e42", 40, 120], hemi: ["#86a6c6", "#3a2c22", 1.2], key: { c: "#ffdca6", i: 1.7, at: [-7, 9, 6] }, rim: ["#ffd08a", 0.4], cam: { dist: 9 }, exposure: 1.18 },
  build(b) {
    const { k } = b;
    b.sky("#0a1626", "#1f3a55", "#5f7a8a", { stars: 1, moon: [0.7, 0.5], clouds: 0.5 });
    b.water(150, 150, { deep: "#0c2535", shallow: "#2d5a6b", amp: 0.5, seg: 60, glint: "#ffdca0" }, { y: -14 });
    k.at({ x: -4.6, z: 3.4 }, () => { k.cyl(2.1, 2.1, 1.1, "#e8dfcf", { n: 24 }); k.cyl(2.18, 2.18, 0.1, "#b4483a", { y: 1.1, n: 24 }); k.cyl(1.95, 1.95, 2.3, "#ffe0a0", { l: "glass", y: 1.2, n: 24 }); for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2; k.bar([Math.cos(a) * 2, 1.2, Math.sin(a) * 2], [Math.cos(a) * 2, 3.5, Math.sin(a) * 2], 0.05, IRON); } k.cyl(2.4, 0.4, 1.3, "#b4483a", { y: 3.5, n: 24 }); k.ball(0.5, "#fff1c9", { l: "glow", y: 2.2, sy: 1.4 }); });
    k.cyl(6.4, 6.6, 0.3, "#4a4038", { y: -0.32, n: 40 }); for (let i = 0; i < 40; i++) k.box(0.3, 0.04, 6.4, k.pick(WOOD), { x: -6.3 + i * 0.325, y: -0.03, z: 0, sz: Math.sqrt(Math.max(0.01, 1 - ((-6.3 + i * 0.325) / 6.45) ** 2)) * 2, g: 0, j: 0.12 });
    for (let i = 0; i < 40; i++) { const a = (i / 40) * PI * 2, p = polar(a, 6.3); if (Math.cos(a) > 0.55) continue; k.turn([[0.03, 0], [0.045, 0.1], [0.022, 0.3], [0.04, 0.55], [0.022, 0.9]], IRON, { ...p, n: 7 }); }
    k.pipe(Array.from({ length: 40 }, (_, i) => { const p = polar(1.0 + (i / 39) * 4.28, 6.3); return [p.x, 0.95, p.z] as [number, number, number]; }), 0.05, BRASS, { seg: 120 });
    b.lamp(-4.6, 2.4, 3.4, "#ffd38a", { i: 40, r: 16, glow: 6, op: 0.8 });
    sweep(b, -4.6, 2.5, 3.4, 48, 0.35, 0.5);
    const set = answers(b, 50, -7, -0.75, 0.85);
    b.on("reset", () => set(0)); b.on("eighteen", () => set(18)); b.on("seventeen", () => set(1)); b.on("map", () => set(1));
    // The map from Tuntun's chest, once it has been coughed up.
    const map = b.piece({ x: 1.35, y: 1.15, z: -1.4, rx: 0.5 }, (kk) => { kk.cut(Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * PI * 2, r = 0.42 + Math.sin(i * 5.3) * 0.02; return [Math.cos(a) * r, Math.sin(a) * r] as [number, number]; }), 0.012, PAPER); for (let i = 0; i < 18; i++) { const a = i * 2.4, r = 0.34 * Math.sqrt((i + 1) / 18); kk.ball(0.02, i ? "#8a7a5e" : "#ffcf5e", { l: i ? "skin" : "glow", x: Math.cos(a) * r, y: Math.sin(a) * r, z: 0.01, sz: 0.4, n: 7 }); } for (let i = -1; i <= 1; i++) { kk.box(0.8, 0.004, 0.014, "#c9b88f", { y: i * 0.2, z: 0.002 }); kk.box(0.004, 0.8, 0.014, "#c9b88f", { x: i * 0.2, y: -0.4, z: 0.002 }); } });
    map.visible = false; b.on("map", () => { map.visible = true; set(1); }); const g = b.cues.get("reset")!; b.on("reset", () => { g(); map.visible = false; });
    b.every(({ t }) => { map.rotation.z = Math.sin(t * 0.9) * 0.05; map.position.y = 1.2 + Math.sin(t * 1.4) * 0.03; });
    b.weather("spray", [16, 5, 12], 0.4, [0, -1, -4]);
    b.marks = { A: [0.7, -1.6, 2.6], B: [2.0, -1.6, -2.6], tuntun: [1.35, -2.4, 1.0], "eye-eighteen": [0.9, 4.2, 2.3], "at-eighteen": [1.4, -14, 0.1], "eye-seventeen": [0.2, 3.2, 2.2], "at-seventeen": [1.2, -14, -0.2], "eye-map": [1.35, 0.5, 1.75], "at-map": [1.35, -1.6, 1.15] };
  },
};

/** The landing screen: the house on its rock, with the whole Threadway awake behind it. */
const title: SceneDef = {
  env: { bg: "#0f1d2d", fog: ["#223a50", 26, 95], hemi: ["#7d9dbd", "#3a2c22", 1.15], key: { c: "#cfe0f2", i: 1.5, at: [9, 12, 8] }, rim: ["#9cc4de", 0.6], exposure: 1.15 },
  build(b) {
    const { k } = b;
    b.sky("#0a1626", "#24425c", "#8a8f86", { stars: 1, moon: [-0.62, 0.36], clouds: 0.8 });
    b.water(150, 150, { deep: "#0e2b3a", shallow: "#356474", amp: 0.32, seg: 70, glint: "#ffdca0" }, { y: -0.6 });
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 5.4 * Math.sqrt(i / 26); k.rock(k.range(1.1, 2.3) * (1.25 - r / 9), k.pick(["#4b5a63", "#56656c", "#414f59"]), { x: 5 + Math.cos(a) * r * 1.25, y: 0.55 - r * 0.24, z: -6 + Math.sin(a) * r, ry: i, sy: 0.75 }); }
    for (let i = 0; i < 40; i++) { const a = i * 2.4, r = 4.4 * Math.sqrt(i / 40); k.cut([[-0.05, 0], [0.05, 0], [0.02, 0.5]], 0.01, "#5f7a4c", { x: 5 + Math.cos(a) * r, y: 1.3 - r * 0.18, z: -6 + Math.sin(a) * r * 0.8, ry: i }); }
    let y = 0; k.at({ x: 5, y: 1.3, z: -6 }, () => { y = lighthouse(k, 12) + 1.3; });
    k.at({ x: 1.7, y: 0.75, z: -5.2, ry: 0.35 }, () => house(k, 2.6, 2.1, "#d8c79f", { roof: "#7a3a35", lit: 1, deep: 2, door: "#3d5a63" }));
    for (let i = 0; i < 7; i++) k.box(0.9, 0.12, 0.4, "#8a6844", { x: 1.1 - i * 0.05, y: 0.55 - i * 0.15, z: -3.2 + i * 0.42 });
    k.box(1.1, 0.08, 4, "#7a5b3f", { x: 0.7, y: -0.2, z: 1.2 }); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) k.cyl(0.08, 0.08, 1.4, "#5c4636", { x: 0.7 + s * 0.5, y: -1.0, z: -0.4 + i * 1.2 });
    k.at({ x: 1.2, y: -0.12, z: 3.0, s: 1.1 }, () => lantern(k)); b.lamp(1.2, 0.1, 3.0, "#ffb765", { i: 10, r: 8, glow: 1.5 }); b.lamp(2.3, 1.8, -3.9, "#ffc27a", { i: 9, r: 7, glow: 2.2, op: 0.4 });
    const bo = b.piece({ x: -0.6, y: -0.55, z: 1.8, ry: 0.15 }, (kk) => boat(kk, 3, "#3f6f7a")); b.every(({ t }) => { bo.position.y = -0.55 + Math.sin(t) * 0.07; bo.rotation.z = Math.sin(t * 0.8) * 0.05; });
    b.lamp(5, y, -6, "#ffe2a6", { i: 40, r: 20, glow: 6.5, op: 0.95, flicker: 0.03 }); sweep(b, 5, y, -6, 46, 0.22, 0.55);
    answers(b, 52, 0.3, -1.05, 0.95)(18);
    b.weather("spray", [22, 5, 14], 0.35, [0, -1, -2]);
    b.marks = { "eye-title": [-5.4, 15.5, 2.6], "at-title": [0.4, -6, 6.1] };
  },
};
export const ab: Record<string, SceneDef> = { ab_harbor: harbor, ab_lamp: lamp, ab_archive: archive, ab_engine: engine, ab_stair: stair, ab_sea: sea, title };
void rug; void planks;
