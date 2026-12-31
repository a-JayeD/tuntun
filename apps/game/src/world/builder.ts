import * as THREE from "three";
import type { ClientView, Mood } from "@tuntun/engine";
import { type At, Kit } from "./kit";
import { type Quality, beam, glow } from "./materials";
import type { Creature } from "./actors/creatures";
import { type Weather, sky, water, weather } from "./effects";

/** What a scene or a prop may look at while animating. */
export interface Live { t: number; dt: number; /** The current stage as this player sees it. */ kind: string | null; view: any; role: "A" | "B"; mood: Mood; me: THREE.Vector3; mate: THREE.Vector3 | null; cue: string | null; cueT: number; solved: boolean; calm: boolean; /** Something the interface told the world, such as the way a player just chose to walk. */ note: string }
export interface Env {
  bg: string; fog: [string, number, number]; hemi: [string, string, number]; key: { c: string; i: number; at: [number, number, number] }; rim?: [string, number]; exposure?: number;
  /** Follow camera: distance, pitch in radians, field of view. */
  cam?: { dist?: number; pitch?: number; fov?: number; y?: number };
}
export interface Collider { x: number; z: number; r?: number; w?: number; d?: number }
export interface SceneDef { env: Env; build(b: Builder): void }
export type Marks = Partial<Record<string, [number, number, number]>>;

const LIGHTS: Record<Quality, number> = { low: 2, medium: 4, high: 6 };
/** Collects everything a scene is made of. */
export class Builder {
  readonly root = new THREE.Group();
  readonly k: Kit;
  readonly colliders: Collider[] = [];
  readonly tick: ((l: Live) => void)[] = [];
  readonly cues = new Map<string, () => void>();
  /** Creatures that belong to the place, by name, so that they can speak. */
  readonly actors = new Map<string, Creature>();
  /** Those of them that are there in cutscenes too, so nobody has to stand in for them. */
  readonly stays = new Set<string>();
  /** Where people stand in cutscenes: [x, z, heading]. Unset ones are arranged automatically. */
  marks: Marks = {};
  /** Puts a player somewhere the ground plane cannot express: on a rope, in a chamber that keeps changing. */
  pose: ((l: Live, role: "A" | "B") => { x: number; y: number; z: number; ry: number; anim: string } | null) | null = null;
  private lights = 0;
  skyMesh: THREE.Mesh | null = null;
  constructor(readonly w: number, readonly d: number, readonly q: Quality, seed: number) { this.k = new Kit(seed); }
  every(f: (l: Live) => void) { this.tick.push(f); }
  add<T extends THREE.Object3D>(o: T, a?: At): T { if (a) { o.position.set(a.x ?? 0, a.y ?? 0, a.z ?? 0); o.rotation.set(a.rx ?? 0, a.ry ?? 0, a.rz ?? 0, "YXZ"); if (a.s) o.scale.setScalar(a.s); } this.root.add(o); return o; }
  /** A separately moving piece, built with its own kit. */
  piece(a: At, make: (k: Kit) => void, parent: THREE.Object3D = this.root, shadow = true): THREE.Group {
    const k = new Kit(Math.round((a.x ?? 0) * 97 + (a.z ?? 0) * 31 + 7)), g = new THREE.Group();
    make(k); g.add(k.build(this.q, shadow));
    g.position.set(a.x ?? 0, a.y ?? 0, a.z ?? 0); g.rotation.set(a.rx ?? 0, a.ry ?? 0, a.rz ?? 0, "YXZ"); if (a.s) g.scale.setScalar(a.s);
    parent.add(g);
    return g;
  }
  /** A lamp: always a visible glow; a real light too, while the quality setting's budget lasts. */
  lamp(x: number, y: number, z: number, c = "#ffb765", o: { i?: number; r?: number; glow?: number; op?: number; flicker?: number; fake?: boolean } = {}) {
    const s = this.add(glow(c, o.glow ?? 1.5, o.op ?? 0.55), { x, y, z });
    let l: THREE.PointLight | null = null;
    if (!o.fake && this.lights < LIGHTS[this.q]) { this.lights++; l = this.add(new THREE.PointLight(c, o.i ?? 14, o.r ?? 9, 1.7), { x, y, z }); }
    const base = o.i ?? 14, op = o.op ?? 0.55, f = o.flicker ?? 0.08, ph = x * 3.1 + z * 1.7;
    let power = 1;
    if (f) this.every(({ t, calm }) => { const v = power * (calm ? 1 : 1 + Math.sin(t * 9 + ph) * f * 0.5 + Math.sin(t * 23 + ph * 2) * f * 0.5); if (l) l.intensity = base * v; (s.material as THREE.SpriteMaterial).opacity = op * v; });
    return { set: (p: number) => { power = p; if (!f) { if (l) l.intensity = base * p; (s.material as THREE.SpriteMaterial).opacity = op * p; } s.visible = p > 0.01; }, sprite: s, light: l };
  }
  beam(c: string, len: number, r0: number, r1: number, strength: number, a: At) { return this.add(beam(c, len, r0, r1, strength), a); }
  weather(kind: Weather, size: [number, number, number], density = 1, at: [number, number, number] = [0, 0, 0]) { return this.add(weather(kind, size, density * { low: 0.35, medium: 0.7, high: 1 }[this.q], at), { x: at[0], y: at[1], z: at[2] }); }
  water(w: number, d: number, o: Parameters<typeof water>[2], a: At = {}) { return this.add(water(w, d, { ...o, seg: this.q === "low" ? 14 : (o.seg ?? 40) }), a); }
  sky(top: string, mid: string, low: string, o: Parameters<typeof sky>[3] = {}) { return (this.skyMesh = this.add(sky(top, mid, low, o))); }
  /** Things you cannot walk through. */
  solid(x: number, z: number, w: number, d: number) { this.colliders.push({ x, z, w, d }); }
  round(x: number, z: number, r: number) { this.colliders.push({ x, z, r }); }
  on(cue: string, f: () => void) { this.cues.set(cue, f); }
  finish() { this.root.add(this.k.build(this.q)); }
}
/** Lightning that never strobes: one soft bloom every so often. */
export function lightning(b: Builder, l: THREE.Light | null = null, gap = 9) {
  let next = 3, f = 0;
  b.every(({ dt, calm }) => {
    next -= dt; f = Math.max(0, f - dt * 1.6);
    if (next < 0) { next = gap * (0.6 + Math.random()); f = calm ? 0.25 : 1; }
    if (b.skyMesh) (b.skyMesh.material as THREE.ShaderMaterial).uniforms.uFlash.value = f * f * 0.8;
    if (l) l.intensity = f * f * 3;
  });
}
export const PI = Math.PI;
export type ViewOf = NonNullable<ClientView["stage"]>["view"];
