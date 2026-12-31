import * as THREE from "three";
import type { Look } from "@tuntun/protocol";
import type { TuntunMood } from "@tuntun/engine";
import { Tuntun } from "./actors/creatures";
import { type Anim, type Face, Person } from "./actors/person";
import { sky, weather } from "./effects";
import { Kit, detail, dispose } from "./kit";
import { type Quality, glow, uniforms } from "./materials";
import { BRASS, lantern, planks } from "./set";

export interface Posed { look: Look; anim?: Anim; face?: Face; here?: boolean }
/** A little stage on a night pier: one player being dressed, or the pair side by side. */
export class Studio {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(28, 1, 0.1, 80);
  private people: (Person | null)[] = [null, null]; private keys = ["", ""];
  readonly bird: Tuntun; private spin = 0; private vel = 0; private t = 0; private aspect = 1; private thread: THREE.Mesh; private taut = 0; private wantTaut = 0;
  still = false; pair = false;
  /** Where the figures sit in the picture, -1..1, when a panel covers one side. */
  inset = { x: 0, y: 0 };
  /** Closer in, for faces and hair. */
  close = 0; private near = 0;
  constructor(readonly gl: THREE.WebGLRenderer, readonly q: Quality) {
    detail.value = q === "low" ? 0.6 : 1;
    gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.2; gl.shadowMap.enabled = q !== "low"; gl.shadowMap.type = THREE.PCFShadowMap;
    uniforms.uRim.value.set("#8fd0dc"); uniforms.uRimPower.value = 0.6;
    const s = this.scene; s.background = new THREE.Color("#0c1c2a"); s.fog = new THREE.Fog("#0e2434", 9, 26);
    s.add(new THREE.HemisphereLight("#9fc0d6", "#3a2c22", 1.3));
    const key = new THREE.DirectionalLight("#ffdca8", 2.9); key.position.set(2.6, 4.5, 4); key.castShadow = q !== "low"; key.shadow.mapSize.setScalar(1024); Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -2 }); key.shadow.normalBias = 0.03; s.add(key);
    s.add(sky("#0b1826", "#1c3f55", "#54707a", { stars: 1, moon: [-0.5, 0.32], clouds: 0.6 }), weather("fireflies", [9, 3, 6], 0.7));
    const k = new Kit(8); k.at({ y: -0.02 }, () => planks(k, 9, 4.4, undefined, { along: "x" })); k.cyl(1.42, 1.42, 0.05, "#5d4330", { n: 40 }); k.ring(1.4, 0.03, BRASS, { rx: Math.PI / 2, y: 0.05, n: 48 });
    for (const x of [-3, 3]) { k.cyl(0.13, 0.15, 1.15, "#6b4c33", { x, z: -1.6 }); k.at({ x, y: 1.15, z: -1.6, s: 1.7 }, () => lantern(k)); }
    k.pipe([[-3, 1, -1.6], [-1.5, 0.72, -1.7], [0, 0.66, -1.7], [1.5, 0.72, -1.7], [3, 1, -1.6]], 0.03, "#c9b48c");
    s.add(k.build(q)); for (const x of [-3, 3]) { const g = glow("#ffb765", 1.8, 0.6); g.position.set(x, 1.4, -1.55); s.add(g); const l = new THREE.PointLight("#ffb765", 7, 6, 1.7); l.position.copy(g.position); s.add(l); }
    this.bird = new Tuntun(q); s.add(this.bird.object); this.bird.mood = "curious";
    this.thread = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: "#ffc65c", transparent: true, toneMapped: false })); this.thread.visible = false; s.add(this.thread);
  }
  set(list: (Posed | null)[]) {
    this.pair = list.length > 1;
    list.forEach((p, i) => {
      const key = p ? JSON.stringify(p.look) : "", old = this.people[i];
      if (key !== this.keys[i]) { if (old) { this.scene.remove(old.object); old.free(); } this.people[i] = p ? new Person({ look: p.look }, this.q) : null; this.keys[i] = key; if (p) this.scene.add(this.people[i]!.object); }
      const now = this.people[i]; if (now && p) { now.anim = p.anim ?? "idle"; now.face = p.face ?? "calm"; now.object.visible = p.here !== false; }
    });
    this.wantTaut = list.length > 1 && list.every((p) => p && p.here !== false) ? 1 : 0;
  }
  play(i: number, a: Anim, s = 1.6) { this.people[i]?.play(a, s); }
  mood(m: TuntunMood) { this.bird.mood = m; }
  turn(dx: number) { this.spin += dx * 5; this.vel = dx * 60; }
  resize(w: number, h: number) { this.aspect = w / Math.max(1, h); this.camera.aspect = this.aspect; }
  update(dt: number) {
    dt = Math.max(0, Math.min(dt || 0, 0.05)); this.t += dt; uniforms.uTime.value = this.t; const t = this.still ? 0 : this.t;
    this.vel *= Math.exp(-dt * 4); this.spin += this.vel * dt * 0.08; this.near += (this.close - this.near) * (1 - Math.exp(-dt * 5)); this.taut += (this.wantTaut - this.taut) * (1 - Math.exp(-dt * 2.5));
    this.people.forEach((p, i) => { if (!p) return; const x = this.pair ? (i ? 0.72 : -0.72) : 0; p.object.position.set(x, 0.05, 0); p.object.rotation.y = this.pair ? (i ? -0.32 : 0.32) : this.spin; p.update(dt); });
    this.bird.target.set(this.pair ? 0 : 0.86, (this.pair ? 1.62 : 1.05) + Math.sin(t * 1.8) * 0.05, this.pair ? -0.25 : 0.25); this.bird.update(dt);
    this.thread.visible = this.pair && this.taut > 0.02;
    if (this.thread.visible) { const a = new THREE.Vector3(-0.72, 0.86, 0.24), b = new THREE.Vector3(0.72, 0.86, 0.24), sag = 0.34 * (1.15 - this.taut); this.thread.geometry.dispose(); this.thread.geometry = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, new THREE.Vector3(0, 0.86 - sag * 2 + Math.sin(t * 5) * 0.012, 0.42), b), 24, 0.009, 5); (this.thread.material as THREE.MeshBasicMaterial).opacity = this.taut; }
    const tall = this.aspect < 0.85, dist = (this.pair ? 6.4 : 5.4) * (tall ? (this.pair ? 1.95 : 1.35) : 1) * (1 - this.near * (tall ? 0.4 : 0.64)), y = 0.88 + this.near * 0.66, c = this.camera;
    c.position.set(Math.sin(t * 0.12) * 0.12, y + 0.42, dist); c.lookAt(0, y, 0);
    c.setViewOffset(1000 * this.aspect, 1000, 500 * this.aspect * this.inset.x, 500 * this.inset.y, 1000 * this.aspect, 1000); c.updateProjectionMatrix();
  }
  render() { this.gl.render(this.scene, this.camera); }
  free() { this.people.forEach((p) => p?.free()); this.bird.free(); dispose(this.scene); }
}
