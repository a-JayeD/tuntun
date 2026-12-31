import * as THREE from "three";
import { CHAPTER_REGISTRY } from "@tuntun/content";
import type { ChapterCard } from "@tuntun/protocol";
import { Tuntun } from "./actors/creatures";
import { Kit, detail, dispose } from "./kit";
import { type Quality, beam, glow, uniforms } from "./materials";
import { sky, water, weather } from "./effects";
import { BRASS, boat, house, lampPost, rocks, tree } from "./set";

const W = 46, D = 28;
const at = (n: number) => { const s = CHAPTER_REGISTRY[n - 1].station; return new THREE.Vector3((s.x - 0.5) * W, 0, (s.y - 0.5) * D); };
const land = (k: Kit, r: number, c: string, top: string) => { k.turn([[r * 1.16, -0.5], [r * 1.08, 0.05], [r * 0.98, 0.16], [r * 0.8, 0.3], [0.001, 0.36]], c, { n: 18, l: "flat", top, g: 0.1 }); };
const lit = "#ffcf87";

/** What stands at each stop: recognisable from above, at the size of a chess piece. */
const STOPS: Record<string, (k: Kit) => void> = {
  lighthouse(k) { land(k, 1.5, "#4a4f55", "#6f7a62"); rocks(k, 7, 0.6, 0.7, 0.8, "#545b62", [0.14, 0.34]); k.turn([[0.44, 0.3], [0.37, 0.9], [0.31, 1.8], [0.29, 2.3]], "#e4dccb", { n: 16 }); k.cyl(0.38, 0.35, 0.24, "#b5503d", { y: 0.9, n: 16 }); k.cyl(0.34, 0.31, 0.24, "#b5503d", { y: 1.7, n: 16 }); k.cyl(0.4, 0.4, 0.07, "#39424a", { y: 2.3, n: 16 }); k.cyl(0.22, 0.22, 0.34, lit, { l: "glow", y: 2.37, n: 10 }); k.cyl(0.31, 0.03, 0.28, "#b5503d", { y: 2.71, n: 14 }); k.at({ x: 0.75, y: 0.28, z: -0.2, s: 0.3, ry: -0.5 }, () => house(k, 2, 1.5, "#d9cdb4", { roof: "#7a4338", lit: 1 })); },
  island(k) { land(k, 1.75, "#c9b283", "#5e8a52"); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.35 + (i % 3) * 0.4; k.at({ x: Math.cos(a) * r, y: 0.28, z: Math.sin(a) * r, s: 0.28 }, () => tree(k, 3 + (i % 3), { kind: i % 2 ? "palm" : "round" })); } for (const s of [-1, 1]) for (const z of [-1, 1]) k.bar([s * 0.2, 0.3, z * 0.2], [0, 2.3, 0], 0.025, "#8b8f8c"); k.ball(0.07, "#ff8f6a", { l: "glow", y: 2.34 }); },
  lantern(k) { land(k, 1.65, "#5a5148", "#83796a"); [[-0.9, 0.3, 0.3], [-0.2, 0.75, -0.1], [0.85, 0.35, -0.5]].forEach(([x, z, r], i) => k.at({ x, y: 0.3, z, ry: r, s: 0.32 }, () => house(k, 2.2, 1.7, ["#c8885a", "#8fa6a1", "#d3b984"][i], { roof: "#54424a", lit: 1 }))); k.at({ x: 0, y: 0.32, z: -0.5, s: 0.44 }, () => house(k, 2.6, 2, "#b4634a", { roof: "#3f3a4a", lit: 2 })); k.ball(0.17, "#ffb35c", { l: "glow", x: 0.62, y: 1.3, z: 0.35 }); k.at({ x: 1.75, y: -0.05, z: 0.9, s: 0.28, ry: 0.7 }, () => boat(k)); },
  hour(k) { land(k, 1.45, "#5b5650", "#8d8475"); k.box(0.62, 2.1, 0.62, "#a3907a", { y: 0.3 }); k.box(0.76, 0.1, 0.76, "#6f6152", { y: 1.65 }); k.box(0.76, 0.1, 0.76, "#6f6152", { y: 2.36 }); k.cyl(0.5, 0.02, 0.7, "#46586a", { y: 2.44, n: 4, ry: Math.PI / 4 }); for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) k.at({ ry: a }, () => { k.disc(0.24, "#fff0cb", { l: "glow", y: 2.02, z: 0.325, rx: Math.PI / 2 }); k.box(0.02, 0.17, 0.01, "#2b2119", { y: 2.02, z: 0.335 }); k.box(0.13, 0.02, 0.01, "#2b2119", { x: -0.05, y: 2, z: 0.335 }); }); for (const [x, z] of [[-0.85, 0.35], [0.9, 0.2], [0.15, 0.95]]) k.at({ x, y: 0.3, z, s: 0.25, ry: x }, () => house(k, 2, 1.6, "#b8a78c", { roof: "#5b4550", lit: 1 })); },
  rooms(k) { land(k, 1.6, "#4c4a55", "#6c7466"); k.box(2, 1.15, 0.8, "#8e9c98", { y: 0.3 }); k.box(0.62, 1.7, 0.92, "#9fada8", { y: 0.3 }); k.box(2.1, 0.1, 0.9, "#4b5a63", { y: 1.45 }); k.cyl(0.5, 0.02, 0.5, "#4b5a63", { y: 2, n: 4, ry: Math.PI / 4 }); for (let x = -4; x <= 4; x++) for (let y = 0; y < 3; y++) if ((x * 7 + y * 5) % 3) k.box(0.1, 0.17, 0.02, x === 2 && y === 2 ? "#9ff0e4" : lit, { l: "glow", x: x * 0.215, y: 0.45 + y * 0.35, z: Math.abs(x) < 2 ? 0.47 : 0.41 }); k.at({ x: 1.1, y: 0.3, z: 0.85, s: 0.25 }, () => lampPost(k)); },
  orbit(k) { k.ball(0.5, "#8b97a3", { y: 1.7 }); k.ring(0.85, 0.05, "#a9b4bd", { y: 1.7, rx: 1.2 }); for (const s of [-1, 1]) k.box(0.8, 0.03, 0.4, "#41607c", { x: s * 1.1, y: 1.68 }); },
  giants(k) { land(k, 1.2, "#5a5650", "#7c8a5c"); k.at({ y: 0.3, s: 0.55 }, () => house(k, 2.4, 1.6, "#b8a37d", { roof: "#7e5140", lit: 0 })); k.turn([[0.3, 0.3], [0.36, 0.5], [0.36, 0.95], [0.3, 0.95]], "#7f98a8", { x: 0.9, z: 0.3 }); },
  express(k) { land(k, 1.2, "#554f4a", "#77705f"); k.ring(1.1, 0.04, "#6b737b", { y: 0.36, rx: Math.PI / 2 }); for (let i = 0; i < 3; i++) k.at({ ry: i * 0.55 }, () => k.box(0.5, 0.36, 0.28, ["#8a4038", "#4c6f6a", "#4c6f6a"][i], { y: 0.4, z: 1.1 })); },
  blue(k) { k.dome(0.95, "#6fb9c4", { l: "glass", y: -0.15 }); k.dome(0.5, "#4f7d88", { y: -0.1 }); k.cyl(0.07, 0.07, 1.4, "#7f8a90", { y: 0.2 }); k.ball(0.1, "#8ff0ec", { l: "glow", y: 1.65 }); },
  alchemist(k) { land(k, 1.1, "#4f4a4a", "#6d7d57"); k.turn([[0.2, 0.3], [0.55, 0.5], [0.6, 0.85], [0.45, 1.1], [0.52, 1.16]], "#454950"); k.disc(0.44, "#9be27a", { l: "glow", y: 1.1 }); },
  relocation(k) { land(k, 1.2, "#565049", "#7f8064"); for (let i = 0; i < 4; i++) k.at({ x: -0.75 + i * 0.5, y: 0.3 + (i === 2 ? 0.5 : 0), s: 0.2 }, () => house(k, 2, 1.8, ["#a9785b", "#8c9b8b", "#b49c6a", "#8d7f9a"][i], { roof: "#4f4450", lit: 0 })); },
  road(k) { land(k, 1.3, "#5c564a", "#7d8160"); k.ring(0.75, 0.07, "#47454a", { y: 0.36, rx: Math.PI / 2, arc: 4.6 }); k.box(0.12, 0.6, 0.12, "#cfc7b3", { x: 0.3, y: 0.3, z: 0.2 }); },
  dawn(k) { land(k, 1.1, "#5c5148", "#85795d"); k.dome(0.55, "#a8664b", { y: 0.3 }); k.box(0.26, 0.24, 0.3, "#ffac52", { l: "glow", y: 0.32, z: 0.42 }); k.cyl(0.09, 0.09, 0.7, "#7d5141", { x: 0.2, y: 0.7, z: -0.2 }); },
  labyrinth(k) { land(k, 1.3, "#4d4f3f", "#4c7448"); for (const r of [0.95, 0.6, 0.28]) k.ring(r, 0.09, "#3f6e44", { y: 0.44, rx: Math.PI / 2, arc: 5.2, rz: r * 4 }); },
  sanctuary(k) { land(k, 1.15, "#57524a", "#73905a"); k.at({ x: -0.3, y: 0.3, s: 0.4 }, () => house(k, 2.4, 1.3, "#a5523f", { roof: "#5d5148", lit: 0 })); for (let i = 0; i < 6; i++) k.box(0.03, 0.18, 0.03, "#c9b48c", { x: 0.35 + (i % 3) * 0.25, y: 0.32, z: i < 3 ? 0.15 : 0.7 }); },
  "storm-home"(k) { land(k, 1.2, "#a99a78", "#c3b288"); for (const [x, z] of [[-0.4, -0.3], [0.4, -0.3], [-0.4, 0.35], [0.4, 0.35]]) { k.cyl(0.14, 0.17, 0.8, "#b9a67f", { x, y: 0.3, z }); k.cyl(0.19, 0.02, 0.25, "#8b6a4f", { x, y: 1.1, z }); } k.box(0.8, 0.45, 0.6, "#c0ad85", { y: 0.3 }); },
  wild(k) { land(k, 1.3, "#8d9aa3", "#dfe7ea"); for (const [x, z, s] of [[-0.3, 0, 1], [0.45, -0.25, 0.75], [0.2, 0.5, 0.5]]) k.cyl(0.5 * s, 0.02, 1.1 * s, "#a8b8c2", { l: "flat", x, y: 0.3, z, n: 6, top: "#ffffff" }); },
  "last-city"(k) { land(k, 1.6, "#4d5058", "#6d747c"); [[0, 0, 2.5], [-0.55, 0.2, 1.5], [0.55, 0.15, 1.7], [0.2, -0.6, 1.2], [-0.25, 0.75, 0.9], [0.4, 0.8, 0.7]].forEach(([x, z, h]) => { k.box(0.34, h, 0.34, "#8f98a5", { x, y: 0.3, z }); k.cyl(0.25, 0.02, 0.3, "#697587", { x, y: 0.3 + h, z, n: 4, ry: Math.PI / 4 }); }); },
};

export interface Label { number: number; x: number; y: number; behind: boolean }
/** The living map: eighteen stops on a night sea, joined by the thread the players have mended so far. */
export class Atlas {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.5, 160);
  private stops = new Map<number, { g: THREE.Group; ring: THREE.Mesh; glow: THREE.Sprite; mist: THREE.Sprite[] }>();
  private strands: THREE.Mesh[] = [];
  private bird: Tuntun;
  private ray = new THREE.Raycaster();
  private want = new THREE.Vector3(-14, 0, 5); private look = new THREE.Vector3(-14, 0, 5);
  private t = 0; private aspect = 1.6; private zoom = 1; private sweep: THREE.Mesh;
  picked = 1; still = false;
  /** Fraction of the picture hidden by a side panel, so that the chosen stop is centred in what is left. */
  inset = { x: 0, y: 0 };

  constructor(readonly gl: THREE.WebGLRenderer, q: Quality) {
    detail.value = q === "low" ? 0.55 : 0.8;
    gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.15; gl.shadowMap.enabled = q !== "low"; gl.shadowMap.type = THREE.PCFShadowMap;
    const s = this.scene; s.background = new THREE.Color("#0b1a28"); s.fog = new THREE.Fog("#0d2030", 30, 74);
    uniforms.uRim.value.set("#8fc3d6"); uniforms.uRimPower.value = 0.4;
    s.add(new THREE.HemisphereLight("#8fb3cc", "#1d2a33", 1.15));
    const sun = new THREE.DirectionalLight("#ffd7a0", 2.3); sun.position.set(-14, 16, 10); sun.castShadow = q !== "low"; sun.shadow.mapSize.setScalar(q === "high" ? 2048 : 1024); Object.assign(sun.shadow.camera, { left: -25, right: 25, top: 18, bottom: -18, far: 60 }); sun.shadow.normalBias = 0.05; s.add(sun);
    const sea = water(150, 110, { deep: "#0f2f42", shallow: "#184d5e", foam: "#2c6f7c", amp: 0.07, seg: q === "low" ? 20 : 60, glint: "#ffd9a0" }); sea.position.y = -0.18; s.add(sea);
    s.add(sky("#0a1624", "#17344a", "#3a5563", { stars: 1, clouds: 0.5 }));
    const mist = weather("motes", [46, 6, 28], q === "low" ? 0.2 : 0.6); s.add(mist);
    for (const c of CHAPTER_REGISTRY) {
      const g = new THREE.Group(), k = new Kit(c.number * 31), p = at(c.number); STOPS[c.id]?.(k); g.add(k.build(q)); g.position.copy(p);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.035, 6, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ffd27a", transparent: true, toneMapped: false })); ring.position.y = 0.02; ring.visible = false; g.add(ring);
      const gl_ = glow("#ffc061", 3.4, 0.3); gl_.position.y = 0.9; g.add(gl_);
      const puffs: THREE.Sprite[] = []; for (let i = 0; i < 5; i++) { const m = glow("#7e9bab", 3.4, 0.2); m.material.blending = THREE.NormalBlending; m.position.set(Math.cos(i * 1.26) * 0.9, 0.5 + (i % 2) * 0.6, Math.sin(i * 1.26) * 0.8); puffs.push(m); g.add(m); }
      this.stops.set(c.number, { g, ring, glow: gl_, mist: puffs }); s.add(g);
    }
    this.sweep = beam("#ffe2a6", 9, 0.1, 1.1, 0.5); const b = new THREE.Group(); b.position.copy(at(1)).setY(2.55); this.sweep.rotation.z = -Math.PI / 2; b.add(this.sweep); s.add(b); this.sweep.userData.pivot = b;
    this.bird = new Tuntun(q); s.add(this.bird.object); this.bird.object.scale.setScalar(2.1);
    for (let n = 1; n < 18; n++) {
      const a = at(n), z = at(n + 1), mid = a.clone().add(z).multiplyScalar(0.5); mid.y = 0.35; mid.x += (z.z - a.z) * 0.14; mid.z -= (z.x - a.x) * 0.14;
      const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a.setY(0.12), mid, z.setY(0.12)), 30, 0.035, 5), new THREE.MeshBasicMaterial({ color: "#3e5866", transparent: true, opacity: 0.45, toneMapped: false })); this.strands.push(m); s.add(m);
    }
    for (const [x, z, r] of [[-17, -8, 0.4], [6, 10.5, -0.9], [17, 2.8, 2]]) { const k = new Kit(3); boat(k); k.bar([0, 0.3, 0], [0, 1.9, 0], 0.03, "#6b5138"); k.cut([[0, 0.5], [0.9, 0.6], [0, 1.8]], 0.02, "#e8dcc0"); const g = k.build(q); g.position.set(x, -0.12, z); g.rotation.y = r; g.scale.setScalar(0.5); g.userData.sail = true; s.add(g); }
    { const k = new Kit(5); k.ring(1.5, 0.05, BRASS, { rx: Math.PI / 2 }); k.ring(1.2, 0.025, BRASS, { rx: Math.PI / 2 }); for (let i = 0; i < 8; i++) k.at({ ry: (i * Math.PI) / 4 }, () => k.cut([[0, i % 2 ? 0.8 : 1.4], [0.13, 0], [-0.13, 0]], 0.05, i % 2 ? "#7d6a45" : BRASS, { rx: -Math.PI / 2 })); const g = k.build(q); g.position.set(-19, 0.02, -10.5); s.add(g); }
  }
  /** Colour the map by what this pair has done. */
  set(cards: ChapterCard[]) {
    for (const c of cards) {
      const s = this.stops.get(c.number); if (!s) continue;
      const open = c.status !== "locked" && c.status !== "upcoming";
      s.mist.forEach((m) => (m.visible = !open)); s.glow.visible = open; s.glow.material.opacity = c.status === "complete" ? 0.42 : 0.24;
      const m = this.strands[c.number - 1]?.material as THREE.MeshBasicMaterial | undefined; if (m) { const done = c.status === "complete"; m.color.set(done ? "#ffc65c" : "#4a6675"); m.opacity = done ? 0.95 : 0.35; }
      if (c.number === 1) this.sweep.visible = c.status === "complete";
    }
  }
  pick(n: number) { this.picked = n; const p = at(n); this.want.set(p.x, 0, p.z); this.bird.mood = "curious"; }
  drag(dx: number, dy: number) { const k = 24 * this.zoom; this.want.x = Math.max(-W / 2, Math.min(W / 2, this.want.x - dx * k * this.aspect)); this.want.z = Math.max(-D / 2, Math.min(D / 2 + 3, this.want.z - dy * k)); this.look.copy(this.want); }
  dolly(f: number) { this.zoom = Math.max(0.6, Math.min(1.7, this.zoom * f)); }
  hit(nx: number, ny: number): number | null {
    this.ray.setFromCamera(new THREE.Vector2(nx, ny), this.camera); let best: number | null = null, bd = 2.1;
    for (const [n, s] of this.stops) { const d = this.ray.ray.distanceToPoint(s.g.position.clone().setY(0.8)); if (d < bd) { bd = d; best = n; } }
    return best;
  }
  labels(): Label[] { const v = new THREE.Vector3(); return [...this.stops].map(([number, s]) => { v.copy(s.g.position); v.z += 1.5; v.y = 0.1; v.project(this.camera); return { number, x: v.x * 0.5 + 0.5, y: -v.y * 0.5 + 0.5, behind: v.z > 1 }; }); }
  resize(w: number, h: number) { this.aspect = w / Math.max(1, h); this.camera.aspect = this.aspect; }
  update(dt: number) {
    dt = Math.max(0, Math.min(dt || 0, 0.05)); this.t += dt; uniforms.uTime.value = this.t; const t = this.still ? 0 : this.t, k = 1 - Math.exp(-dt * 3.5);
    this.look.lerp(this.want, k);
    const tall = this.aspect < 1, dist = (tall ? 25 : 19) * this.zoom, c = this.camera;
    c.position.set(this.look.x, dist * 0.8, this.look.z + dist * 0.72); c.lookAt(this.look.x, 0, this.look.z - 0.6);
    c.setViewOffset(1000 * this.aspect, 1000, 500 * this.aspect * this.inset.x, 500 * this.inset.y, 1000 * this.aspect, 1000); c.updateProjectionMatrix();
    for (const [n, s] of this.stops) { s.ring.visible = n === this.picked; if (s.ring.visible) s.ring.scale.setScalar(1 + Math.sin(t * 2.4) * 0.02); s.g.position.y = n === 6 ? 1 + Math.sin(t * 0.7) * 0.15 : 0; s.mist.forEach((m, i) => (m.position.y = 0.6 + (i % 2) * 0.6 + Math.sin(t * 0.5 + i) * 0.12)); }
    (this.sweep.userData.pivot as THREE.Group).rotation.y = -t * 0.35;
    const p = this.stops.get(this.picked)!.g.position; this.bird.target.set(p.x + 1.9, 1.7 + Math.sin(t * 1.7) * 0.1, p.z + 0.9); this.bird.update(dt);
    for (const o of this.scene.children) if (o.userData.sail) { o.rotation.z = Math.sin(t * 0.9 + o.position.x) * 0.07; o.position.y = -0.12 + Math.sin(t * 1.1 + o.position.x) * 0.03; }
  }
  render() { this.gl.render(this.scene, this.camera); }
  free() { this.bird.free(); dispose(this.scene); }
}
