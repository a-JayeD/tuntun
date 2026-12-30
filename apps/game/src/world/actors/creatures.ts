import * as THREE from "three";
import type { TuntunMood } from "@tuntun/engine";
import { Kit, dispose } from "../kit";
import { type Quality, blob, glow } from "../materials";

/** A small rig: named pivots, each a baked group. */
function parts(q: Quality, build: Record<string, { at: [number, number, number]; in?: string; make: (k: Kit) => void }>, seed = 5) {
  const root = new THREE.Group(), out: Record<string, THREE.Group> = {};
  for (const [name, p] of Object.entries(build)) {
    const k = new Kit(seed), g = new THREE.Group();
    p.make(k);
    g.add(k.build(q));
    g.position.set(...p.at);
    (p.in ? out[p.in] : root).add(g);
    out[name] = g;
  }
  return { root, p: out };
}
export interface Creature { object: THREE.Group; height: number; update(dt: number): void; say(s: number): void; free(): void }

/** Tuntun: a hand-sized brass bird with one dent, two mismatched eyes and a winding key that never quite stops. */
export class Tuntun implements Creature {
  readonly object: THREE.Group;
  readonly height = 0.42;
  mood: TuntunMood = "idle";
  private p: Record<string, THREE.Group>;
  private t = Math.random() * 9;
  private talk = 0;
  private lamp: THREE.Sprite;
  private eyes: THREE.Sprite[] = [];
  private shadow = blob(0.2, 0.45);
  private hop = 0;
  private flap = 0;
  target = new THREE.Vector3();
  private vel = new THREE.Vector3();
  /** Where to look, if anything is worth looking at. */
  gaze: THREE.Vector3 | null = null;

  constructor(q: Quality) {
    const brass = "#d9a441", dark = "#8a5a24", copper = "#c0693a", light = "#f2cf7c", S = { j: 0.02, g: 0.28 };
    const { root, p } = parts(q, {
      body: { at: [0, 0.15, 0], make: (k) => {
        k.ball(0.105, brass, { ...S, sy: 1.12, sz: 1.08, n: 18 }); k.ball(0.086, light, { ...S, y: -0.012, z: 0.036, sy: 1.05, n: 16 });
        k.ball(0.03, dark, { ...S, x: 0.07, y: 0.035, z: 0.062, sz: 0.4, ry: 0.8, n: 8 });
        for (const y of [-0.045, 0.045]) k.ring(0.1, 0.0045, dark, { ...S, y, rx: Math.PI / 2, n: 24 });
        for (let i = 0; i < 8; i++) k.ball(0.0065, light, { ...S, x: Math.cos(i * 0.785) * 0.104, y: 0.045, z: Math.sin(i * 0.785) * 0.108, n: 5 });
        for (let i = 0; i < 3; i++) k.ring(0.028, 0.004, dark, { ...S, y: -0.02, z: 0.118, x: 0, s: 1 - i * 0.3, n: 14 });
      } },
      head: { at: [0, 0.115, 0.025], in: "body", make: (k) => {
        k.ball(0.086, brass, { ...S, y: 0.055, n: 18 }); k.ring(0.062, 0.006, dark, { ...S, y: 0.005, rx: Math.PI / 2, n: 18 });
        for (const s of [-1, 1]) { const r = s > 0 ? 0.034 : 0.03; k.cyl(r + 0.008, r + 0.004, 0.02, dark, { ...S, x: s * 0.042, y: 0.066, z: 0.06, rx: Math.PI / 2, ry: s * 0.38, n: 14 }); }
        k.cut([[-0.016, 0], [0.016, 0], [0, -0.042]], 0.026, copper, { ...S, y: 0.05, z: 0.092, rx: -0.9 });
        for (const [x, r] of [[-0.018, 0.3], [0, 0], [0.018, -0.3]] as const) k.bar([x * 0.4, 0.13, -0.01], [x * 2, 0.185 - Math.abs(r) * 0.05, -0.025], 0.0042, copper, S);
        for (const [x, y] of [[-0.036, 0.172], [0, 0.186], [0.036, 0.172]] as const) k.ball(0.009, light, { ...S, x, y, z: -0.025, n: 6 });
      } },
      lids: { at: [0, 0.066, 0.074], in: "head", make: (k) => { for (const s of [-1, 1]) k.dome(0.034, brass, { ...S, x: s * 0.042, ry: s * 0.38, z: -0.012, n: 12 }); } },
      wingL: { at: [0.1, 0.03, 0], in: "body", make: (k) => { for (let i = 0; i < 3; i++) k.ball(0.062 - i * 0.012, [copper, brass, light][i], { ...S, x: 0.006 + i * 0.004, y: -0.045 - i * 0.012, z: -0.03 * i, sx: 0.16, sy: 1.15, rx: 0.35, n: 10 }); } },
      wingR: { at: [-0.1, 0.03, 0], in: "body", make: (k) => { for (let i = 0; i < 3; i++) k.ball(0.062 - i * 0.012, [copper, brass, light][i], { ...S, x: -0.006 - i * 0.004, y: -0.045 - i * 0.012, z: -0.03 * i, sx: 0.16, sy: 1.15, rx: 0.35, n: 10 }); } },
      tail: { at: [0, -0.03, -0.1], in: "body", make: (k) => { for (const r of [-0.4, 0, 0.4]) k.box(0.028, 0.008, 0.1, r ? copper : light, { ...S, x: r * 0.05, z: -0.05, ry: -r, rx: 0.35 }); } },
      key: { at: [0, 0.035, -0.115], in: "body", make: (k) => { k.cyl(0.007, 0.007, 0.045, dark, { ...S, rx: -Math.PI / 2, n: 8 }); for (const s of [-1, 1]) k.ring(0.02, 0.007, light, { ...S, x: s * 0.022, z: -0.05, n: 12 }); } },
      legL: { at: [0.038, 0.055, 0], make: (k) => { k.bar([0, 0, 0], [0, -0.05, 0], 0.005, dark, S); for (const a of [-0.5, 0, 0.5]) k.bar([0, -0.05, 0], [Math.sin(a) * 0.035, -0.052, Math.cos(a) * 0.035], 0.0045, dark, S); } },
      legR: { at: [-0.038, 0.055, 0], make: (k) => { k.bar([0, 0, 0], [0, -0.05, 0], 0.005, dark, S); for (const a of [-0.5, 0, 0.5]) k.bar([0, -0.05, 0], [Math.sin(a) * 0.035, -0.052, Math.cos(a) * 0.035], 0.0045, dark, S); } },
    });
    this.object = root; this.p = p;
    for (const s of [-1, 1]) {
      const k = new Kit(1);
      k.ball(s > 0 ? 0.029 : 0.0255, "#fff2c0", { l: "glow", sz: 0.6, n: 12 }); k.ball(0.0135, "#2a1a10", { l: "glow", z: 0.0125, x: -s * 0.003, sz: 0.5, n: 8 });
      const g = k.build(q, false); g.position.set(s * 0.045, 0.066, 0.08); g.rotation.y = s * 0.3; p.head.add(g);
      const gl = glow("#ffcf70", 0.17, 0.5); gl.position.set(s * 0.05, 0.066, 0.1); p.head.add(gl); this.eyes.push(gl);
    }
    this.lamp = glow("#ffb84d", 0.75, 0.16); this.lamp.position.y = 0.2; root.add(this.lamp);
    root.add(this.shadow);
    root.scale.setScalar(1.35);
  }
  say(s: number) { this.talk = s; this.hop = Math.max(this.hop, 0.25); }
  update(dt: number) {
    const t = (this.t += dt), m = this.mood, o = this.object, p = this.p, e = Math.min(1, dt * 10);
    this.talk = Math.max(0, this.talk - dt);
    // It flutters after whoever it is keeping company, a little late, overshooting slightly.
    const d = this.target.distanceTo(o.position);
    this.vel.addScaledVector(this.target.clone().sub(o.position), dt * 14).multiplyScalar(Math.exp(-dt * 4.2));
    if (d > 9) { o.position.copy(this.target); this.vel.set(0, 0, 0); } else o.position.addScaledVector(this.vel, dt);
    const sp = Math.hypot(this.vel.x, this.vel.z), air = sp > 0.9 || Math.abs(this.vel.y) > 0.6;
    this.flap += ((air ? 1 : m === "happy" || m === "scared" ? 0.45 : 0) - this.flap) * e;
    if (sp > 0.25 || this.gaze) { const to = sp > 0.6 || !this.gaze ? Math.atan2(this.vel.x, this.vel.z) : Math.atan2(this.gaze.x - o.position.x, this.gaze.z - o.position.z); let a = to - o.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); o.rotation.y += a * Math.min(1, dt * 7); }
    this.hop = Math.max(0, this.hop - dt);
    const jump = (m === "happy" || m === "proud" ? Math.abs(Math.sin(t * 5)) * 0.05 : 0) + (this.hop > 0 ? Math.sin((this.hop / 0.25) * Math.PI) * 0.05 : 0);
    p.body.position.y = 0.15 + (air ? 0.05 + Math.sin(t * 16) * 0.02 : 0) + jump + Math.sin(t * 2) * 0.004;
    p.body.rotation.set((air ? 0.3 : 0) + (m === "sad" ? 0.2 : m === "proud" ? -0.22 : 0), m === "scared" ? Math.sin(t * 38) * 0.05 : 0, Math.sin(t * 1.3) * 0.03);
    const wing = 0.12 + this.flap * (0.9 + Math.sin(t * 34) * 0.95) + (m === "proud" ? 0.3 : 0);
    p.wingL.rotation.z += (wing - p.wingL.rotation.z) * Math.min(1, dt * 40); p.wingR.rotation.z = -p.wingL.rotation.z;
    p.head.rotation.x += ((m === "sleepy" ? 0.4 + Math.sin(t * 1.1) * 0.12 : m === "sad" ? 0.35 : m === "proud" ? -0.25 : m === "hiding" ? 0.5 : 0) + (this.talk > 0 ? Math.sin(t * 22) * 0.16 : 0) - p.head.rotation.x) * e;
    p.head.rotation.z += ((m === "curious" ? 0.5 * Math.sign(Math.sin(t * 0.9)) : m === "mischief" ? 0.25 : 0) - p.head.rotation.z) * e;
    p.head.rotation.y += ((m === "mischief" ? Math.sin(t * 2.4) * 0.6 : Math.sin(t * 0.7) * 0.2) - p.head.rotation.y) * e;
    const lid = { idle: -1.25, happy: -0.85, scared: -1.9, curious: -1.6, sleepy: 0.05, proud: -0.75, sad: -0.6, mischief: -0.7, hiding: -0.35 }[m];
    const blink = t % 3.7 < 0.11 ? 0.35 : lid;
    p.lids.rotation.x += (blink - p.lids.rotation.x) * Math.min(1, dt * 26);
    p.tail.rotation.x = (m === "happy" ? Math.sin(t * 13) * 0.35 : m === "sad" ? 0.4 : 0) + 0.1;
    p.key.rotation.z += dt * (m === "sleepy" ? 0.5 : m === "scared" ? 9 : 2.2 + this.flap * 6);
    p.legL.rotation.x = p.legR.rotation.x = air ? 0.9 : 0; if (!air && sp > 0.15) { p.legL.rotation.x = Math.sin(t * 22) * 0.6; p.legR.rotation.x = -p.legL.rotation.x; }
    const shine = m === "sleepy" ? 0.15 : 0.5 + (this.talk > 0 ? 0.35 : 0);
    for (const g of this.eyes) (g.material as THREE.SpriteMaterial).opacity += (shine - (g.material as THREE.SpriteMaterial).opacity) * e;
    this.shadow.position.y = 0.02 - o.position.y / o.scale.y; (this.shadow.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.45 - o.position.y * 0.25);
  }
  free() { dispose(this.object); }
}

export function goat(q: Quality): Creature & { p: Record<string, THREE.Group> } {
  const wool = "#e9e2d2", dark = "#6c5a49", S = { g: 0.3, j: 0.05 };
  const { root, p } = parts(q, {
    body: { at: [0, 0.52, 0], make: (k) => { k.ball(0.27, wool, { ...S, sz: 1.5, sy: 0.95, n: 14 }); for (let i = 0; i < 14; i++) k.ball(0.09, wool, { ...S, x: Math.cos(i * 2.4) * 0.2, y: 0.08 + Math.sin(i * 1.7) * 0.12, z: -0.3 + (i / 14) * 0.62, n: 7 }); k.ball(0.06, wool, { ...S, y: 0.12, z: -0.42, sy: 1.5, n: 8 }); } },
    head: { at: [0, 0.2, 0.36], in: "body", make: (k) => {
      k.bar([0, -0.12, -0.08], [0, 0.12, 0.06], 0.095, wool, { ...S, n: 10 }); k.ball(0.115, wool, { ...S, y: 0.17, z: 0.1, sz: 1.25, n: 12 }); k.ball(0.075, dark, { ...S, y: 0.13, z: 0.23, n: 10 });
      for (const s of [-1, 1]) { k.pipe([[s * 0.05, 0.27, 0.07], [s * 0.08, 0.38, 0.0], [s * 0.12, 0.42, -0.12]], 0.024, "#9b8a70", { ...S }); k.ball(0.06, wool, { ...S, x: s * 0.15, y: 0.19, z: 0.05, sy: 0.4, sx: 1.2, n: 8 }); k.ball(0.024, "#e8b93e", { l: "glow", x: s * 0.085, y: 0.21, z: 0.185, n: 8 }); k.box(0.026, 0.008, 0.01, "#201814", { l: "glow", x: s * 0.095, y: 0.206, z: 0.206, ry: s * 0.6 }); }
      k.cut([[-0.03, 0], [0.03, 0], [0, -0.14]], 0.03, dark, { ...S, y: 0.08, z: 0.22 });
      k.cyl(0.085, 0.095, 0.05, "#23334a", { ...S, y: 0.27, z: 0.09, n: 12 }); k.cyl(0.09, 0.09, 0.012, "#e1b95c", { ...S, y: 0.27, z: 0.09, n: 12 });
    } },
    ...Object.fromEntries(([["fl", 0.13, 0.22], ["fr", -0.13, 0.22], ["bl", 0.13, -0.24], ["br", -0.13, -0.24]] as const).map(([n, x, z]) => [n, { at: [x, 0.42, z] as [number, number, number], make: (k: Kit) => { k.cyl(0.035, 0.055, 0.34, wool, { ...S, y: -0.34, n: 8 }); k.cyl(0.045, 0.04, 0.08, dark, { ...S, y: -0.42, n: 8 }); } }])),
  }, 9);
  const sh = blob(0.5); root.add(sh);
  let t = 0, talk = 0, sp = 0; const last = new THREE.Vector3(Number.NaN, 0, 0);
  return { object: root, height: 1.15, p, say: (s) => { talk = s; }, free: () => dispose(root), update(dt) {
    t += dt; talk = Math.max(0, talk - dt);
    if (!Number.isNaN(last.x) && dt > 0) sp += (root.position.distanceTo(last) / dt - sp) * Math.min(1, dt * 8);
    last.copy(root.position);
    const a = Math.min(1, sp / 2), w = Math.sin(t * (6 + sp * 3));
    p.fl.rotation.x = p.br.rotation.x = w * 0.7 * a; p.fr.rotation.x = p.bl.rotation.x = -w * 0.7 * a;
    p.body.position.y = 0.52 + Math.abs(w) * 0.05 * a; p.head.rotation.x = talk > 0 ? -0.3 + Math.sin(t * 20) * 0.12 : Math.sin(t * 1.1) * 0.12 + (a < 0.1 ? 0.12 : -0.1); p.head.rotation.y = Math.sin(t * 0.5) * 0.35 * (1 - a);
  } };
}
export function cat(q: Quality): Creature {
  const f = "#3c3632", c = "#e8dfcf", S = { g: 0.25, j: 0.04 };
  const { root, p } = parts(q, {
    body: { at: [0, 0, 0], make: (k) => { k.ball(0.17, f, { ...S, y: 0.17, sy: 1.1, sz: 1.1, n: 14 }); k.ball(0.11, c, { ...S, y: 0.17, z: 0.085, sy: 1.2, n: 12 }); for (const s of [-1, 1]) { k.ball(0.05, c, { ...S, x: s * 0.06, y: 0.035, z: 0.15, sz: 1.3, sy: 0.7, n: 8 }); k.ball(0.09, f, { ...S, x: s * 0.13, y: 0.08, z: 0.02, sy: 0.8, n: 9 }); } k.ring(0.095, 0.014, "#b9412f", { ...S, y: 0.32, rx: 1.45, n: 16 }); k.ball(0.022, "#e1b95c", { ...S, y: 0.29, z: 0.105, n: 8 }); } },
    head: { at: [0, 0.36, 0.05], make: (k) => { k.ball(0.125, f, { ...S, y: 0.05, sx: 1.1, sy: 0.9, n: 14 }); k.ball(0.055, c, { ...S, y: 0.015, z: 0.095, sx: 1.2, sy: 0.75, n: 10 }); k.ball(0.014, "#d98a86", { ...S, y: 0.035, z: 0.148, n: 6 }); for (const s of [-1, 1]) { k.cut([[-0.045, 0], [0.045, 0], [0.012 * s, 0.09]], 0.03, f, { ...S, x: s * 0.075, y: 0.125 }); k.ball(0.027, "#c8d84a", { l: "glow", x: s * 0.052, y: 0.065, z: 0.103, sz: 0.5, sy: 0.72, n: 10 }); k.box(0.007, 0.03, 0.01, "#15110f", { l: "glow", x: s * 0.052, y: 0.05, z: 0.114 }); for (const y of [0, 0.012]) k.bar([s * 0.05, 0.02 + y, 0.13], [s * 0.17, 0.012 + y * 2.5, 0.12], 0.002, "#efe6d2", S); } } },
    tail: { at: [0, 0.07, -0.16], make: (k) => k.pipe([[0, 0, 0], [0.14, 0.02, -0.05], [0.2, 0.12, 0.02], [0.16, 0.22, 0.04]], 0.032, f, S) },
  }, 11);
  root.add(blob(0.3)); let t = 0, talk = 0;
  return { object: root, height: 0.62, say: (s) => { talk = s; }, free: () => dispose(root), update(dt) { t += dt; talk = Math.max(0, talk - dt); p.tail.rotation.y = Math.sin(t * 1.4) * 0.35; p.head.rotation.y = Math.sin(t * 0.35) * 0.45; p.head.rotation.x = talk > 0 ? -0.2 : 0; p.head.scale.y = t % 5 < 0.12 ? 0.94 : 1; } };
}
export function crab(q: Quality): Creature {
  const c = "#c8553d", S = { g: 0.3, j: 0.04 };
  const { root, p } = parts(q, {
    body: { at: [0, 0.1, 0], make: (k) => { k.ball(0.13, c, { ...S, sy: 0.55, sx: 1.25, n: 12 }); for (const s of [-1, 1]) { k.bar([s * 0.04, 0.05, 0.08], [s * 0.05, 0.13, 0.1], 0.008, c, S); k.ball(0.018, "#1b1412", { ...S, x: s * 0.05, y: 0.135, z: 0.1, n: 7 }); for (let i = 0; i < 3; i++) k.pipe([[s * 0.13, 0, -0.06 + i * 0.05], [s * 0.21, 0.04, -0.08 + i * 0.07], [s * 0.25, -0.1, -0.09 + i * 0.08]], 0.012, c, S); } } },
    clawL: { at: [0.13, 0.11, 0.1], make: (k) => { k.ball(0.055, "#dd6a4c", { ...S, x: 0.05, z: 0.05, sy: 0.6, sz: 1.3, n: 9 }); } },
    clawR: { at: [-0.13, 0.11, 0.1], make: (k) => { k.ball(0.075, "#dd6a4c", { ...S, x: -0.05, z: 0.06, sy: 0.6, sz: 1.3, n: 9 }); } },
  }, 13);
  root.add(blob(0.3)); let t = 0;
  return { object: root, height: 0.4, say() {}, free: () => dispose(root), update(dt) { t += dt; p.clawL.rotation.y = Math.sin(t * 5) * 0.4; p.clawR.rotation.y = -Math.sin(t * 4.3) * 0.5; p.body.position.y = 0.1 + Math.abs(Math.sin(t * 9)) * 0.012; } };
}
export function gull(q: Quality): Creature {
  const S = { g: 0.15, j: 0.02 };
  const { root, p } = parts(q, {
    body: { at: [0, 0, 0], make: (k) => { k.ball(0.09, "#f1eee6", { ...S, sz: 2, n: 10 }); k.ball(0.055, "#f1eee6", { ...S, y: 0.04, z: 0.19, n: 9 }); k.cyl(0.014, 0.002, 0.07, "#e0a33e", { ...S, y: 0.035, z: 0.235, rx: Math.PI / 2, n: 6 }); k.box(0.1, 0.012, 0.1, "#e4e0d5", { ...S, z: -0.2 }); } },
    wl: { at: [0.06, 0.03, 0], make: (k) => { k.box(0.34, 0.012, 0.13, "#c9ced1", { ...S, x: 0.17 }); k.box(0.18, 0.01, 0.08, "#3b4148", { ...S, x: 0.42, z: -0.03, ry: 0.3 }); } },
    wr: { at: [-0.06, 0.03, 0], make: (k) => { k.box(0.34, 0.012, 0.13, "#c9ced1", { ...S, x: -0.17 }); k.box(0.18, 0.01, 0.08, "#3b4148", { ...S, x: -0.42, z: -0.03, ry: -0.3 }); } },
  }, 3);
  let t = Math.random() * 9;
  return { object: root, height: 0.2, say() {}, free: () => dispose(root), update(dt) { t += dt; const g = Math.max(0, Math.sin(t * 0.5)); p.wl.rotation.z = 0.15 + Math.sin(t * 7) * 0.45 * g; p.wr.rotation.z = -p.wl.rotation.z; } };
}
