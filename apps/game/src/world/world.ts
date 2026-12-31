import * as THREE from "three";
import type { ClientView, Fx, Position, Prop, Role, Seat, TuntunMood } from "@tuntun/engine";
import type { Look } from "@tuntun/protocol";
import { CHAPTERS } from "@tuntun/content";
import { type Actor, cast } from "./actors/cast";
import { type Creature, Tuntun } from "./actors/creatures";
import { type Anim, type Face, Person } from "./actors/person";
import { Builder, type Collider, type Env, type Live, type SceneDef } from "./builder";
import { Bursts } from "./effects";
import { Film, type Runner } from "./film";
import { detail, dispose } from "./kit";
import { type Quality, blob, glow, uniforms } from "./materials";
import { type BuiltProp, buildProp } from "./props/index";
import { SCENES } from "./scenes/index";
import { GIRTH, type Spot, route } from "./route";

export const WALK = 2.4, RUN = 5.1, REACH = 2.2;
export interface Cast2 { p1: { look: Look; name: string }; p2: { look: Look; name: string } }
export interface Hooks {
  /** The player moved; send it (already rate-limited). */
  moved?(p: { x: number; z: number; ry: number; anim: string }): void;
  /** The nearest usable thing changed. */
  focus?(p: Prop | null): void;
  /** Walked up to something that had been tapped. */
  arrive?(p: Prop): void;
  step?(run: boolean): void;
}
export interface Prefs { reduceMotion: boolean; shake: boolean; /** Smear what moves, as a film camera does. */ blur?: boolean }
interface Loaded { id: string; b: Builder; env: Env; w: number; d: number; used: number }
const SIZE = new Map(CHAPTERS.flatMap((c) => Object.entries(c.scenes)));
/** Cutscenes in which the pair are apart: who is actually in each room. Everyone else is only a voice. */
const APART: Record<string, Record<string, string[]>> = {
  "c1-wave": { ab_lamp: ["A"], ab_archive: ["B"] },
  "c1-tuntun": { ab_lamp: ["A", "tuntun"], ab_archive: ["B"] },
};
const V = new THREE.Vector3(), V2 = new THREE.Vector3(), ray = new THREE.Raycaster(), GROUND = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
const turn = (a: number, b: number, k: number, dt: number) => { const d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return a + d * (1 - Math.exp(-k * dt)); };

/**
 * The whole visible world. Plain three.js with no React in it: the same class runs in a browser canvas and in a native
 * GL view. It draws what the server says is true, and moves the local player ahead of the server for responsiveness.
 */
export class World {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 140);
  private loaded = new Map<string, Loaded>();
  private cur: Loaded | null = null;
  private hemi = new THREE.HemisphereLight("#fff", "#333", 1);
  private key = new THREE.DirectionalLight("#fff", 1);
  /** A little light from the camera, so faces always read, whatever the room is doing. */
  private fill = new THREE.DirectionalLight("#fff1dd", 0.4);
  private bursts = new Bursts();
  private people = new Map<Seat, Person>();
  private lookKey: Record<Seat, string> = { p1: "", p2: "" };
  private extras = new Map<string, Actor>();
  readonly bird: Tuntun;
  private props = new Map<string, BuiltProp>();
  private view: ClientView | null = null;
  private live: Live = { t: 0, dt: 0, kind: null, view: {}, role: "A", mood: "explore", me: new THREE.Vector3(), mate: null, cue: null, cueT: 0, solved: false, calm: false, note: "" };
  /** Local player. */
  readonly me = { x: 0, z: 0, ry: 0, anim: "idle" as Anim, scene: "" };
  private mate: Position | null = null;
  private stick = { x: 0, y: 0 };
  private path: { x: number; z: number; prop: string | null; stuck: number; way: Spot[]; tries: number } | null = null;
  private focusId: string | null = null;
  private marker = new THREE.Group();
  private ping = { p1: new THREE.Group(), p2: new THREE.Group() };
  private pingT = { p1: 0, p2: 0 };
  private sentAt = 0; private sentKey = "";
  private stepT = 0;
  private shakeP = 0;
  yaw = 0; private tilt = 0; private zoom = 1;
  private look = new THREE.Vector3(); private lookV = new THREE.Vector3(); private eye = new THREE.Vector3(); private snap = true;
  private shot = { key: "", t: 0, n: 0, eye: new THREE.Vector3(), at: new THREE.Vector3(), drift: new THREE.Vector3(), fov: 34 };
  private pinned: Anim | null = null; private pinT = 0;
  hooks: Hooks = {};
  prefs: Prefs = { reduceMotion: false, shake: true, blur: true };
  /** The machine is struggling: leave out what can be left out. */
  tired = false;
  private film: Film | null = null; private runners: Runner[] = []; private step = 1 / 60;
  /** Where the other player has been lately, so that they can be shown gliding along that line instead of hopping between messages. */
  private trail: (Position & { t: number })[] = [];
  private vel = { x: 0, z: 0 };
  /** What a potion has done to them, for now. */
  private odd: string | null = null; private lift = 0; private puffT = 0;
  mode: "play" | "scene" | "title" = "title";
  /** How much of the screen is covered by a panel, from the right and from the bottom (0..1), so the view can centre on what is left. */
  inset = { x: 0, y: 0 }; private room = { x: 0, y: 0 };
  /** Nothing can be steered: the story is paused, or somebody is away. */
  frozen = false;
  /** Title scene only: 1 is far out at sea, 0 is home. */
  far = 0;
  private aspect = 16 / 9;

  constructor(readonly gl: THREE.WebGLRenderer, readonly q: Quality) {
    detail.value = q === "high" ? 1 : q === "medium" ? 0.8 : 0.55;
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.shadowMap.enabled = q !== "low";
    gl.shadowMap.type = THREE.PCFShadowMap;
    this.key.castShadow = q !== "low";
    this.key.shadow.mapSize.setScalar(q === "high" ? 2048 : 1024);
    this.key.shadow.bias = -0.0006; this.key.shadow.normalBias = 0.035;
    this.scene.add(this.hemi, this.key, this.key.target, this.fill, this.fill.target, this.bursts.points);
    this.bird = new Tuntun(q);
    this.scene.add(this.bird.object);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ffd58a", transparent: true, opacity: 0.75, depthWrite: false, toneMapped: false }));
    ring.position.y = 0.05; ring.renderOrder = 4;
    this.marker.add(ring); this.marker.visible = false; this.scene.add(this.marker);
    for (const [s, c] of [["p1", "#ffd27a"], ["p2", "#7fd4d0"]] as const) {
      const r = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.38, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, toneMapped: false }));
      r.position.y = 0.06; const g = glow(c, 1.4, 0.8); g.position.y = 1.2;
      this.ping[s].add(r, g); this.ping[s].visible = false; this.scene.add(this.ping[s]);
    }
  }

  /* ------------------------------------------------------------ Setting things up */
  resize(w: number, h: number) { this.aspect = w / Math.max(1, h); this.camera.aspect = this.aspect; this.camera.updateProjectionMatrix(); }
  setPlayers(c: Cast2) {
    for (const s of ["p1", "p2"] as Seat[]) {
      const key = JSON.stringify(c[s].look);
      if (key === this.lookKey[s]) continue;
      const old = this.people.get(s), p = new Person({ look: c[s].look }, this.q);
      if (old) { p.object.position.copy(old.object.position); p.object.rotation.copy(old.object.rotation); p.object.visible = old.object.visible; this.scene.remove(old.object); old.free(); } else p.object.visible = false;
      this.lookKey[s] = key; this.people.set(s, p); this.scene.add(p.object);
    }
  }
  private enter(id: string) {
    if (this.cur?.id === id) return;
    if (this.cur) this.cur.b.root.visible = false;
    let l = this.loaded.get(id);
    if (!l) {
      const def: SceneDef | undefined = SCENES[id];
      if (!def) throw new Error(`No 3D scene for ${id}`);
      const { w, d } = SIZE.get(id) ?? { w: 20, d: 12 };
      const b = new Builder(w, d, this.q, [...id].reduce((n, c) => n * 31 + c.charCodeAt(0), 7) | 0);
      def.build(b); b.finish();
      l = { id, b, env: def.env, w, d, used: 0 };
      this.loaded.set(id, l); this.scene.add(l.b.root);
      // Two rooms stay warm (a chapter often cuts between a pair of them); older ones are freed.
      const old = [...this.loaded.values()].filter((x) => x !== l && x !== this.cur).sort((a, z) => z.used - a.used).slice(2);
      for (const o of old) { this.scene.remove(o.b.root); dispose(o.b.root); this.loaded.delete(o.id); }
    }
    l.b.root.visible = true; l.used = performance.now(); this.cur = l;
    const e = l.env;
    this.scene.background = new THREE.Color(e.bg);
    this.scene.fog = new THREE.Fog(e.fog[0], e.fog[1], e.fog[2]);
    this.hemi.color.set(e.hemi[0]); this.hemi.groundColor.set(e.hemi[1]); this.hemi.intensity = e.hemi[2];
    this.key.color.set(e.key.c); this.key.intensity = e.key.i; this.key.position.set(...e.key.at); this.key.target.position.set(0, 0, 0);
    const c = this.key.shadow.camera, r = Math.min(17, Math.max(l.w, l.d) * 0.62); c.left = -r; c.right = r; c.top = r; c.bottom = -r; c.near = 0.5; c.far = 60; c.updateProjectionMatrix();
    uniforms.uRim.value.set(e.rim?.[0] ?? "#8fb4cf"); uniforms.uRimPower.value = e.rim?.[1] ?? 0.35;
    this.gl.toneMappingExposure = e.exposure ?? 1.1;
    this.clearProps(); this.clearExtras(); this.path = null; this.setFocus(null); this.yaw = 0; this.tilt = 0; this.snap = true; this.shot.key = ""; this.film?.cut(); this.vel.x = this.vel.z = 0;
  }
  private clearProps() { for (const p of this.props.values()) { this.scene.remove(p.object); dispose(p.object); } this.props.clear(); }
  private clearExtras() { for (const a of this.extras.values()) { this.scene.remove(a.object); a.free(); } this.extras.clear(); }

  /** A scene on its own, for menus. */
  title(id: string) { this.mode = "title"; this.view = null; this.enter(id); for (const p of this.people.values()) p.object.visible = false; this.bird.object.visible = false; this.live.kind = null; this.live.view = {}; }

  /** Take a new authoritative view. `seat` is the local player. */
  sync(v: ClientView) {
    const was = this.view; this.view = v;
    const live = this.live; live.role = v.role; live.mood = v.mood; this.bird.whole = v.chapter > 15 || (v.chapter === 15 && !!v.cutscene?.id.includes("finale"));
    if (v.cutscene) {
      const c = v.cutscene, line = c.line;
      this.mode = "scene"; live.kind = null; live.view = {}; live.solved = false;
      const fresh = this.cur?.id !== c.scene || was?.beat !== v.beat;
      this.enter(c.scene);
      if (fresh) { this.clearProps(); this.stageCutscene(c.id, c.scene); if (was?.beat !== v.beat) { live.cue = null; for (const l of [this.cur!]) l.b.cues.get("reset")?.(); } }
      if (line && (fresh || was?.cutscene?.index !== c.index || was?.cutscene?.id !== c.id)) this.directLine(line.who, line.text, line.face as Face | undefined, line.tt, line.cue);
      else if (!line) { this.shot.key = "choice"; this.frame("wide"); }
      return;
    }
    const st = v.stage;
    if (!st) return;
    const entering = this.mode !== "play" || was?.stage?.id !== st.id || this.cur?.id !== st.scene;
    this.mode = "play"; for (const p of [...this.people.values(), this.bird]) for (const c of p.object.children) c.visible = true;
    this.enter(st.scene);
    live.kind = st.kind; live.view = st.view; live.solved = st.solved;
    if (entering) {
      this.clearExtras(); live.cue = null;
      const p = v.pos[v.seat]; Object.assign(this.me, { x: p.x, z: p.z, ry: p.ry || Math.PI, anim: "idle", scene: p.scene }); this.path = null; this.snap = true; this.trail = []; this.vel.x = this.vel.z = 0;
      this.mate = { ...v.pos[v.seat === "p1" ? "p2" : "p1"] };
      const m = this.people.get(v.seat === "p1" ? "p2" : "p1"); m?.object.position.set(this.mate.x, 0, this.mate.z);
      this.bird.object.position.set(p.x + 0.8, 1, p.z);
    }
    const mate = v.pos[v.seat === "p1" ? "p2" : "p1"];
    if (!this.mate || mate.scene !== this.mate.scene) this.mate = { ...mate };
    this.syncProps(st.props);
    this.bird.mood = v.tuntun.mood;
  }
  private syncProps(list: Prop[]) {
    const seen = new Set<string>();
    for (const p of list) {
      seen.add(p.id);
      const have = this.props.get(p.id), key = JSON.stringify([p.kind, p.x, p.z, p.ry]);
      if (have && have.key === key) { have.prop = p; have.object.visible = true; continue; }
      if (have) { this.scene.remove(have.object); dispose(have.object); }
      const built = buildProp(p, this.q, key);
      this.props.set(p.id, built); this.scene.add(built.object);
    }
    for (const [id, p] of this.props) if (!seen.has(id)) { this.scene.remove(p.object); dispose(p.object); this.props.delete(id); if (this.focusId === id) this.setFocus(null); }
  }

  /* ------------------------------------------------------------ Input */
  /** Joystick or keys, each axis -1..1, relative to the camera. */
  steer(x: number, y: number) { this.stick.x = x; this.stick.y = y; if (x || y) this.path = null; }
  orbit(dx: number, dy: number) { this.yaw -= dx; this.tilt = Math.max(-0.28, Math.min(0.5, this.tilt + dy)); }
  dolly(f: number) { this.zoom = Math.max(0.6, Math.min(1.35, this.zoom * f)); }
  /** Tap: walk to a thing and use it, or to a spot on the ground. */
  tap(nx: number, ny: number): Prop | null {
    if (this.mode !== "play") return null;
    ray.setFromCamera(new THREE.Vector2(nx, ny), this.camera);
    let best: { p: BuiltProp; d: number } | null = null;
    for (const p of this.props.values()) { if (!p.usable) continue; V.set(p.prop.x, p.height * 0.5, p.prop.z); const d = ray.ray.distanceToPoint(V); if (d < Math.max(0.65, p.radius + 0.3) && (!best || d < best.d)) best = { p, d }; }
    if (best) { const pr = best.p.prop; if (Math.hypot(pr.x - this.me.x, pr.z - this.me.z) < REACH) { this.hooks.arrive?.(pr); return pr; } this.walk(pr.x, pr.z, pr.id); return pr; }
    if (ray.ray.intersectPlane(GROUND, V)) this.walk(V.x, V.z);
    return null;
  }
  /** Walk to a spot, or up to a thing and use it. */
  walk(x: number, z: number, prop: string | null = null, tries = 0) { this.path = { x, z, prop, stuck: 0, tries, way: this.cur ? route(this.me, { x, z }, prop ? this.stopAt(prop) : 0.12, this.solids(), this.cur.w, this.cur.d) : [] }; }
  private stopAt(prop: string) { const p = this.props.get(prop); return p ? Math.min(1.7, p.radius + 0.75) : 0.12; }
  private solids(): Collider[] { return [...this.cur!.b.colliders, ...[...this.props.values()].map((p) => ({ x: p.prop.x, z: p.prop.z, r: p.radius }))]; }
  get walking() { return !!this.path; }
  groundAt(nx: number, ny: number) { ray.setFromCamera(new THREE.Vector2(nx, ny), this.camera); return ray.ray.intersectPlane(GROUND, V) ? { x: V.x, z: V.z } : null; }
  /** The server disagreed about where we are. */
  correct(p: Position) { this.me.x = p.x; this.me.z = p.z; this.path = null; }
  partnerMoved(p: Position) { this.mate = p; if (this.trail.length && this.trail[0].scene !== p.scene) this.trail = []; this.trail.push({ ...p, t: performance.now() }); if (this.trail.length > 12) this.trail.shift(); }
  /** The other player a moment ago, between two places we know they were. */
  private glide(): Position | null {
    const T = this.trail, at = performance.now() - 130; if (T.length < 2 || !this.mate) return this.mate;
    const last = T[T.length - 1]; if (at >= last.t) return last; let i = T.length - 2; while (i > 0 && T[i].t > at) i--;
    const a = T[i], b = T[i + 1], u = Math.max(0, Math.min(1, (at - a.t) / Math.max(1, b.t - a.t))); if (Math.hypot(b.x - a.x, b.z - a.z) > 4) return b;
    return { ...b, x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, ry: a.ry + Math.atan2(Math.sin(b.ry - a.ry), Math.cos(b.ry - a.ry)) * u, anim: u > 0.5 ? b.anim : a.anim };
  }
  note(s: string) { this.live.note = s; }
  /** Hold an animation (cranking, pumping) for a moment after an action. */
  act(anim: Anim, seconds = 0.6) { this.pinned = anim; this.pinT = seconds; }
  emote(seat: Seat, id: string) { const p = this.people.get(seat); if (!p) return; if (id === "sit") p.play("sit", 6); else p.play(id as Anim, id === "dance" ? 4 : 2); }
  pingAt(seat: Seat, x: number, z: number) { this.ping[seat].position.set(x, 0, z); this.pingT[seat] = 4; }
  ease(tired: boolean) { this.tired = tired; }
  shake(p: number) { if (this.prefs.shake && !this.prefs.reduceMotion) this.shakeP = Math.max(this.shakeP, p); }
  fx(f: Fx) {
    if (f.t === "shake") { this.shake(f.power); if (!this.prefs.reduceMotion) for (const p of this.people.values()) p.jolt(f.power); }
    else if (f.t === "burst") { const near = this.mode === "play" ? V.set(f.x ?? this.me.x, 1.1, f.z ?? this.me.z) : V.copy(this.shot.at); this.bursts.spawn(f.kind, near.x, near.y, near.z, this.q === "low" ? 12 : 26); }
    else if (f.t === "bubble") this.actor(f.who)?.say(Math.min(4, 0.8 + f.text.length * 0.04));
  }
  private seatOf(role: Role): Seat { return this.view!.role === role ? this.view!.seat : this.view!.seat === "p1" ? "p2" : "p1"; }
  /** Whoever is meant by "A", "B", "tuntun" or a townsperson's id. */
  actor(who: string): Person | Creature | null { if (who === "A" || who === "B") return this.view ? this.people.get(this.seatOf(who)) ?? null : null; if (who === "tuntun") return this.bird; return this.extras.get(who) ?? this.cur?.b.actors.get(who) ?? this.props.get(who)?.actor ?? [...this.props.values()].find((p) => p.actorId === who)?.actor ?? null; }

  /* ------------------------------------------------------------ Cutscenes */
  private stageCutscene(id: string, sceneId: string) {
    this.clearExtras();
    const v = this.view!, chapter = CHAPTERS.find((c) => c.number === v.chapter)!;
    const beat = chapter.beats[v.beat];
    const only = APART[id]?.[sceneId];
    const speakers = beat.type === "cutscene" ? [...new Set(beat.lines.map((l) => l.who))] : [];
    const marks = this.cur!.b.marks;
    const place = (who: string, a: Actor | Person | Tuntun, fallback: [number, number, number]) => { const [x, z, ry] = marks[who] ?? fallback; a.object.position.set(x, 0, z); a.object.rotation.y = ry; a.object.visible = true; if (who === "housecat" && sceneId === "tin_attic") { a.object.scale.setScalar(0.15); a.object.userData.k = 0.15; } /* once they have grown again, it is only a cat */ };
    for (const r of ["A", "B"] as Role[]) { const p = this.people.get(this.seatOf(r)); if (!p) continue; p.anim = "idle"; p.face = "calm"; place(r, p, r === "A" ? [-0.75, 0.6, 0.5] : [0.75, 0.6, -0.5]); p.object.visible = !only || only.includes(r); }
    const bird = (v.chapter > 1 || id !== "c1-arrival" && id !== "c1-wave") && (!only || only.includes("tuntun"));
    this.bird.object.visible = bird;
    if (bird) { const a = this.actor("A")!, b = this.actor("B")!, by = a.object.visible ? a : b; const m = marks.tuntun; this.bird.target.set(m ? m[0] : by.object.position.x + 0.55, m ? m[2] : id === "c1-tuntun" ? 0 : 1.05, m ? m[1] : by.object.position.z + 0.25); this.bird.object.position.copy(this.bird.target); }
    let i = 0;
    for (const w of speakers) {
      if (["A", "B", "tuntun", "narrator", "recording", "box"].includes(w)) continue;
      if (this.cur!.b.stays.has(w)) { const own = this.cur!.b.actors.get(w); if (own && marks[w]) place(w, own as Actor, [0, 0, 0]); continue; }
      const a = cast(w, this.q); if (!a) continue;
      this.extras.set(w, a); this.scene.add(a.object);
      const s = i % 2 ? 1 : -1; place(w, a, [s * (1.7 + Math.floor(i / 2) * 1.1), -0.5 - Math.floor(i / 2) * 0.5, s * -0.7]); i++;
    }
  }
  private directLine(who: string, text: string, face: Face | undefined, tt: TuntunMood | undefined, cue: string | undefined) {
    const secs = Math.min(6, 0.7 + text.length * 0.035);
    for (const p of this.people.values()) p.face = "calm";
    if (tt) this.bird.mood = tt;
    if (cue) { this.live.cue = cue; this.live.cueT = 0; this.cur!.b.cues.get(cue)?.(); }
    // The last flight, and the way back.
    if (cue === "fly") this.bird.target.set(3.4, 6.2, -13); if (cue === "home") { const p = this.actor("A")?.object.position; if (p) this.bird.target.set(p.x + 0.24, 1.62, p.z + 0.05); }
    const a = this.actor(who);
    const heard = a && a.object.visible;
    if (a instanceof Person) { a.face = face ?? "calm"; if (!face && /!/.test(text)) a.face = /\?!/.test(text) || this.live.mood === "danger" ? "surprised" : "happy"; if (heard) { a.say(secs); if (face === "happy") a.play("cheer", 1.1); else if (text.endsWith("?")) a.play("shrug", 1.3); } }
    else if (heard) a!.say(secs);
    this.shot.n++;
    const key = `${this.view!.cutscene!.id}/${this.view!.cutscene!.index}`;
    if (key === this.shot.key) return;
    this.shot.key = key;
    if (cue) this.frame("cue"); else if (heard) this.frame("close", a!); else if (who === "narrator" || !a) this.frame("wide"); else { const other = [...this.people.values()].find((p) => p.object.visible); if (other) this.frame("listen", other); else this.frame("wide"); }
  }
  /** Compose a shot. Cuts between shots, drifts within them. */
  private frame(kind: "wide" | "close" | "listen" | "cue", a?: Actor | Person | Creature) {
    const s = this.shot, l = this.cur!; s.t = 0; this.film?.cut();
    const n = s.n, side = n % 2 ? 1 : -1, tall = this.aspect < 1;
    const custom = l.b.marks[`cam-${this.live.cue ?? ""}`] ?? null;
    if (kind === "cue" && l.b.cues.has(this.live.cue ?? "")) { const m = l.b.marks[`eye-${this.live.cue}`], at = l.b.marks[`at-${this.live.cue}`]; if (m && at) { s.eye.set(m[0], m[2], m[1]); s.at.set(at[0], at[2], at[1]); s.drift.set(side * 0.12, 0.03, -0.1); s.fov = 42; return; } }
    void custom;
    if ((kind === "close" || kind === "listen") && a) {
      const p = a.object.position, h = ("height" in a ? a.height : 1.5) * ((a.object.userData.k as number | undefined) ?? 1), bird = a === this.bird;
      const face = a.object.rotation.y + side * (bird ? 0.35 : 0.42), dist = (bird ? 1.7 : h > 4 ? h * 2.8 : h > 2.2 ? h * 1.9 : h < 0.9 ? 2.2 : 2.05) * (tall ? 1.35 : 1) * (kind === "listen" ? 1.25 : 1);
      s.at.set(p.x, p.y + h * (bird ? 0.62 : 0.87), p.z);
      s.eye.set(p.x + Math.sin(face) * dist, p.y + h * (bird ? 0.8 : 0.96), p.z + Math.cos(face) * dist);
      // Leave space on the side they are looking towards.
      const right = V.set(Math.cos(face), 0, -Math.sin(face)); if (!tall) s.at.addScaledVector(right, side * 0.32);
      s.drift.set(-Math.sin(face) * 0.09, 0, -Math.cos(face) * 0.09); s.fov = 34;
      return;
    }
    // The first look at a place is a proper look at it.
    { const m = l.b.marks["eye-wide"], at = l.b.marks["at-wide"]; if (kind === "wide" && m && at && this.view?.cutscene?.index === 0) { s.eye.set(m[0], m[2], m[1]); s.at.set(at[0], at[2], at[1]); s.drift.set(0.1, 0.03, -0.12); s.fov = tall ? 56 : 42; return; } }
    const c = l.env.cam ?? {}, dist = (c.dist ?? 9.5) * 0.8 * (tall ? 1.35 : 1), yaw = side * 0.34 + (n % 3) * 0.08;
    let cx = 0, cz = 0, k = 0; for (const p of this.people.values()) if (p.object.visible) { cx += p.object.position.x; cz += p.object.position.z; k++; }
    if (k) { cx /= k; cz /= k; }
    s.at.set(cx, 1.15, cz - 0.4); s.eye.set(cx + Math.sin(yaw) * dist, 1.5 + dist * 0.2, cz + Math.cos(yaw) * dist); s.drift.set(-side * 0.16, 0.02, -0.12); s.fov = 40;
  }

  /* ------------------------------------------------------------ Every frame */
  update(dt: number) {
    // Frames never take exactly equal time; movement that pretends they nearly do looks far steadier.
    // On a busy device the first frame can even be stamped earlier than the clock says. Time never runs backwards here: the springs would fly apart.
    dt = Math.max(0, Math.min(0.05, dt || 0)); this.step += (dt - this.step) * (Math.abs(dt - this.step) > 0.012 ? 0.6 : 0.16); dt = this.step;
    const l = this.live; l.t += dt; l.dt = dt; l.cueT += dt; l.calm = this.prefs.reduceMotion;
    uniforms.uTime.value = l.t;
    if (this.mode === "play") this.play(dt); else if (this.mode === "scene") this.scenePlay(dt);
    this.oddities(dt);
    l.me.set(this.me.x, 0, this.me.z);
    for (const p of this.people.values()) if (p.object.visible) p.update(dt);
    if (this.bird.object.visible) this.bird.update(dt);
    for (const a of this.extras.values()) a.update(dt);
    for (const p of this.props.values()) p.update(l);
    if (this.cur) for (const f of this.cur.b.tick) f(l);
    this.bursts.update(dt);
    for (const s of ["p1", "p2"] as Seat[]) { const g = this.ping[s]; this.pingT[s] -= dt; g.visible = this.pingT[s] > 0; if (g.visible) { const u = (4 - this.pingT[s]) % 1; g.children[0].scale.setScalar(0.6 + u * 1.8); ((g.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 1 - u; g.children[1].position.y = 1.2 + Math.sin(l.t * 4) * 0.12; } }
    this.moveCamera(dt);
  }
  private play(dt: number) {
    const v = this.view!, me = this.people.get(v.seat), mate = this.people.get(v.seat === "p1" ? "p2" : "p1"), m = this.me, r = this.cur!;
    const locked = !!(v.stage?.view as { lockMove?: boolean } | undefined)?.lockMove || this.frozen;
    let dx = 0, dz = 0, speed = 0;
    if (!locked) {
      const mag = Math.min(1, Math.hypot(this.stick.x, this.stick.y));
      if (mag > 0.12) { dx = Math.cos(this.yaw) * this.stick.x - Math.sin(this.yaw) * this.stick.y; dz = -Math.sin(this.yaw) * this.stick.x - Math.cos(this.yaw) * this.stick.y; const len = Math.hypot(dx, dz) || 1; dx /= len; dz /= len; speed = mag > 0.62 ? RUN : WALK; }
      else if (this.path) {
        const P = this.path, target = P.prop ? this.props.get(P.prop) : null; while (P.way.length > 1 && Math.hypot(P.way[0].x - m.x, P.way[0].z - m.z) < 0.22) P.way.shift();
        const d = Math.hypot(P.x - m.x, P.z - m.z), next = P.way[0] ?? P, there = !P.way.length || (P.way.length === 1 && Math.hypot(next.x - m.x, next.z - m.z) < 0.12); dx = next.x - m.x; dz = next.z - m.z;
        // Something moved into the way since we set off: look again, twice at most.
        if (P.stuck > 0.3 && P.tries < 2) { this.walk(P.x, P.z, P.prop, P.tries + 1); dx = dz = 0; }
        else if (d < (P.prop ? this.stopAt(P.prop) : 0.12) || there || P.stuck > 0.5) { const p = target && d < REACH + 0.3 ? target.prop : null; this.path = null; dx = dz = 0; if (p) { m.ry = Math.atan2(p.x - m.x, p.z - m.z); this.hooks.arrive?.(p); } }
        else { const n = Math.hypot(dx, dz) || 1; dx /= n; dz /= n; speed = d > 1.2 || target ? RUN : WALK; }
      }
    }
    // Nobody goes from standing to running in no time at all.
    { const e = 1 - Math.exp(-(speed ? 13 : 22) * dt); this.vel.x += (dx * speed - this.vel.x) * e; this.vel.z += (dz * speed - this.vel.z) * e; }
    if (speed) {
      const ox = m.x, oz = m.z, way = this.path ? 1 : 0; m.x += (way ? dx * speed : this.vel.x) * dt; m.z += (way ? dz * speed : this.vel.z) * dt;
      this.collide(m, this.solids());
      m.x = Math.max(-r.w / 2 + 0.45, Math.min(r.w / 2 - 0.45, m.x)); m.z = Math.max(-r.d / 2 + 0.45, Math.min(r.d / 2 - 0.45, m.z));
      if (this.path) this.path.stuck = Math.hypot(m.x - ox, m.z - oz) < speed * dt * 0.3 ? this.path.stuck + dt : 0;
      m.ry = turn(m.ry, Math.atan2(dx, dz), 14, dt); m.anim = speed === RUN ? "run" : "walk";
      this.stepT -= dt; if (this.stepT <= 0) { this.stepT = speed === RUN ? 0.29 : 0.46; this.hooks.step?.(speed === RUN); }
    } else { m.anim = "idle"; if (!locked && Math.hypot(this.vel.x, this.vel.z) > 0.25) { m.x += this.vel.x * dt; m.z += this.vel.z * dt; this.collide(m, this.solids()); m.x = Math.max(-r.w / 2 + 0.45, Math.min(r.w / 2 - 0.45, m.x)); m.z = Math.max(-r.d / 2 + 0.45, Math.min(r.d / 2 - 0.45, m.z)); } }
    this.pinT -= dt; if (speed || this.pinT <= 0) this.pinned = null;
    const mine_ = r.b.pose?.(this.live, v.role) ?? null, theirs = r.b.pose?.(this.live, v.role === "A" ? "B" : "A") ?? null;
    if (me) { const o = me.object; o.visible = true; if (mine_) { m.x = mine_.x; m.z = mine_.z; m.ry = mine_.ry; o.position.set(mine_.x, mine_.y, mine_.z); me.anim = this.pinned ?? (mine_.anim as Anim); } else { o.position.set(m.x, 0, m.z); me.anim = this.pinned ?? m.anim; } o.rotation.y = m.ry; }
    if (mate) {
      const p = theirs ? { ...this.mate!, x: theirs.x, z: theirs.z, ry: theirs.ry, anim: theirs.anim } : this.glide()!, here = p.scene === v.pos[v.seat].scene;
      mate.object.visible = here;
      if (here) { const o = mate.object.position, gap = Math.hypot(p.x - o.x, p.z - o.z); if (gap > 5) o.set(p.x, 0, p.z); else { const k = theirs ? 11 : 24; o.x = damp(o.x, p.x, k, dt); o.z = damp(o.z, p.z, k, dt); } mate.object.rotation.y = turn(mate.object.rotation.y, p.ry, 12, dt); o.y = theirs?.y ?? 0; mate.anim = gap > 0.12 && p.anim === "idle" ? "walk" : (p.anim as Anim); this.live.mate = this.live.mate ?? new THREE.Vector3(); this.live.mate.set(o.x, 0, o.z); } else this.live.mate = null;
    }
    // Tuntun keeps whichever of the pair it has chosen company.
    const mine = v.tuntun.near === v.role, seen = v.chapter > 1 || v.stage!.id !== "chime", with_ = mine ? me : mate;
    this.bird.object.visible = seen && !!with_?.object.visible && !!me;
    if (with_ && this.bird.object.visible) { const a = with_.object.rotation.y + 2.3; this.bird.target.set(with_.object.position.x + Math.sin(a) * 0.62, with_.anim === "run" ? 1.35 : 0.98 + Math.sin(l2(this.live.t)) * 0.05, with_.object.position.z + Math.cos(a) * 0.62); this.bird.gaze = this.bird.gaze ?? new THREE.Vector3(); this.bird.gaze.set(this.camera.position.x, 1, this.camera.position.z); }
    /* Tell the server, at most ten times a second and only when something changed. */
    const now = performance.now(), key = `${m.x.toFixed(2)},${m.z.toFixed(2)},${m.ry.toFixed(1)},${m.anim}`;
    if (now - this.sentAt > 100 && key !== this.sentKey && !locked) { this.sentAt = now; this.sentKey = key; this.hooks.moved?.({ x: m.x, z: m.z, ry: m.ry, anim: m.anim }); }
    /* What is in reach? */
    let near: BuiltProp | null = null, nd = mine_ ? 99 : REACH;
    for (const p of this.props.values()) { if (!p.usable) continue; const d = Math.hypot(p.prop.x - m.x, p.prop.z - m.z) - (Math.cos(Math.atan2(p.prop.x - m.x, p.prop.z - m.z) - m.ry) > 0.3 ? 0.35 : 0); if (d < nd) { nd = d; near = p; } }
    this.setFocus(near?.prop.id ?? null);
    if (near) { this.marker.visible = true; this.marker.position.set(near.prop.x, 0, near.prop.z); this.marker.scale.setScalar((near.radius + 0.45) / 0.46 * (1 + Math.sin(this.live.t * 3.2) * 0.03)); } else this.marker.visible = false;
  }
  /** Potions: hair that glows, feet that leave the floor, somebody rather short. */
  private oddities(dt: number) {
    const v = this.view, odd = this.mode === "play" && v?.stage?.kind === "brew" ? ((v.stage.view as { odd?: string | null }).odd ?? null) : null, one = this.actor("B"), k = 1 - Math.exp(-dt * 4);
    if (odd !== this.odd) { this.odd = odd; if (one instanceof Person) one.shine(odd === "hair" ? "#ffd070" : null); if (odd) for (const p of this.people.values()) p.jolt(0.8); }
    this.lift += ((odd === "float" ? 0.75 : 0) - this.lift) * k;
    for (const p of this.people.values()) { const o = p.object, was = (o.userData.size ??= o.scale.x) as number, goal = was * (odd === "small" && p === one ? 0.5 : 1); if (Math.abs(o.scale.x - goal) > 1e-4) o.scale.setScalar(o.scale.x + (goal - o.scale.x) * k); if (this.lift > 0.02 && this.mode === "play") { o.position.y += this.lift + Math.sin(this.live.t * 1.7 + o.position.x) * 0.08 * this.lift; if (this.lift > 0.2) p.anim = "float"; } }
    if ((odd === "bubbles" || odd === "flour") && (this.puffT -= dt) < 0) { this.puffT = odd === "flour" ? 0.5 : 0.35; for (const p of odd === "flour" ? this.people.values() : [one]) if (p) this.bursts.spawn(odd === "flour" ? "steam" : "splash", p.object.position.x, 1.5, p.object.position.z, this.q === "low" ? 3 : 7); }
  }
  private setFocus(id: string | null) { if (id === this.focusId) return; this.focusId = id; if (!id) this.marker.visible = false; this.hooks.focus?.(id ? this.props.get(id)?.prop ?? null : null); }
  private collide(m: { x: number; z: number }, list: Collider[]) {
    const R = GIRTH;
    for (const c of list) {
      if (c.r !== undefined) { if (!c.r) continue; const dx = m.x - c.x, dz = m.z - c.z, d = Math.hypot(dx, dz), min = c.r + R; if (d < min && d > 1e-4) { m.x = c.x + (dx / d) * min; m.z = c.z + (dz / d) * min; } continue; }
      const hx = c.w! / 2 + R, hz = c.d! / 2 + R, dx = m.x - c.x, dz = m.z - c.z;
      if (Math.abs(dx) < hx && Math.abs(dz) < hz) { if (hx - Math.abs(dx) < hz - Math.abs(dz)) m.x = c.x + Math.sign(dx || 1) * hx; else m.z = c.z + Math.sign(dz || 1) * hz; }
    }
  }
  private scenePlay(dt: number) {
    const who = this.view?.cutscene?.line?.who, speaker = who ? this.actor(who) : null;
    // People look at whoever is talking, and the speaker looks at their partner.
    const turnTo = (o: THREE.Object3D, p: THREE.Vector3) => { if (o.position.distanceToSquared(p) > 0.05) o.rotation.y = turn(o.rotation.y, Math.atan2(p.x - o.position.x, p.z - o.position.z) * 0.72, 3.5, dt); };
    const everyone: (Person | Creature)[] = [...this.people.values(), ...this.extras.values(), this.bird], all = everyone.filter((a) => a.object.visible && a !== this.bird), eye = this.shot.eye, at = this.shot.at;
    for (const a of everyone) {
      const p = a.object.position, abx = at.x - eye.x, abz = at.z - eye.z, len = Math.hypot(abx, abz) || 1, along = ((p.x - eye.x) * abx + (p.z - eye.z) * abz) / len, off = Math.abs((p.x - eye.x) * abz - (p.z - eye.z) * abx) / len;
      const blocks = a !== speaker && this.shot.fov === 34 && along > -0.7 && along < len - 0.75 && off < 0.62; for (const c of a.object.children) c.visible = !blocks;
    }
    for (const a of all) { const at = speaker && speaker !== a && speaker.object.visible ? speaker : a === speaker ? all.find((x) => x !== a && x instanceof Person) : null; if (at) turnTo(a.object, V2.copy(at.object.position)); }
  }
  private moveCamera(dt: number) {
    const cam = this.camera, l = this.cur; if (!l) return;
    const c = l.env.cam ?? {}, tall = this.aspect < 1;
    if (this.mode === "play") {
      const dist = (c.dist ?? 8.6) * 0.9 * this.zoom * (tall ? 1.22 : 1), pitch = (c.pitch ?? 0.52) + this.tilt + (tall ? 0.14 : 0);
      // Keep the room in frame: look a little ahead of the player towards its middle.
      const fast = this.prefs.reduceMotion ? 0 : Math.hypot(this.vel.x, this.vel.z) / RUN; V.set(this.me.x * 0.86 + this.vel.x * 0.16, c.y ?? 1.05, this.me.z * 0.8 - 0.35 + this.vel.z * 0.1);
      if (this.snap) { this.look.copy(V); this.lookV.set(0, 0, 0); } else { const n = 2, h = dt / n, w = 6.2; for (let i = 0; i < n; i++) { V2.copy(V).sub(this.look).multiplyScalar(w * w).addScaledVector(this.lookV, -2 * w); this.lookV.addScaledVector(V2, h); this.look.addScaledVector(this.lookV, h); } }
      this.eye.set(this.look.x + Math.sin(this.yaw) * Math.cos(pitch) * dist, this.look.y + Math.sin(pitch) * dist, this.look.z + Math.cos(this.yaw) * Math.cos(pitch) * dist);
      cam.fov = damp(cam.fov, ((c.fov ?? 38) + fast * 2.6) * (tall ? 1.18 : 1), 3.2, dt); if (this.snap) cam.fov = (c.fov ?? 38) * (tall ? 1.18 : 1);
      cam.position.copy(this.eye); cam.lookAt(this.look);
      this.snap = false;
    } else if (this.mode === "scene") {
      const s = this.shot; s.t += dt; const k = this.prefs.reduceMotion ? 0 : Math.min(s.t, 9);
      cam.position.copy(s.eye).addScaledVector(s.drift, k); cam.fov = s.fov * (tall ? 1.15 : 1); cam.lookAt(V.copy(s.at)); this.snap = true;
    } else {
      const m = l.b.marks["eye-title"], at = l.b.marks["at-title"], w = this.prefs.reduceMotion ? 0 : this.live.t;
      if (m && at) { cam.position.set(m[0] + Math.sin(w * 0.09) * 0.7, m[2] + Math.sin(w * 0.13) * 0.15, m[1]); cam.lookAt(at[0], at[2], at[1]); if (this.far > 0.001) { cam.position.x += this.far * 9; cam.position.z += this.far * 17; cam.position.y -= this.far * 1.1; cam.lookAt(at[0] * (1 - this.far), at[2] - this.far * 1.5, at[1]); } } else { cam.position.set(Math.sin(w * 0.06) * 3, 4, l.d * 0.85); cam.lookAt(0, 1.2, 0); }
      cam.fov = tall ? 58 : 40; this.snap = true;
    }
    const r = this.room, k = this.prefs.reduceMotion ? 60 : 7; r.x = damp(r.x, this.inset.x, k, dt); r.y = damp(r.y, this.inset.y, k, dt);
    if (r.x > 0.002 || r.y > 0.002) cam.setViewOffset(1000 * this.aspect, 1000, 500 * this.aspect * r.x, 500 * r.y, 1000 * this.aspect, 1000); else if (cam.view?.enabled) cam.clearViewOffset();
    if (this.shakeP > 0.01) { this.shakeP *= Math.exp(-dt * 3.4); const p = this.shakeP * 0.22, t = this.live.t * 31; cam.position.x += Math.sin(t * 1.3) * p; cam.position.y += Math.sin(t * 1.9) * p * 0.7; cam.rotateZ(Math.sin(t) * p * 0.09); }
    cam.updateProjectionMatrix();
    if (l.b.skyMesh) l.b.skyMesh.position.copy(cam.position);
    this.fill.position.copy(cam.position); this.fill.target.position.copy(this.mode === "play" ? this.look : this.shot.at); this.fill.intensity = this.mode === "scene" ? 1.05 : this.mode === "play" ? 0.4 : 0;
  }
  render() {
    if (this.prefs.blur === false || this.prefs.reduceMotion || this.q === "low" || this.tired) { if (this.film) { this.film.free(); this.film = null; } this.gl.render(this.scene, this.camera); return; }
    this.film ??= new Film(this.gl, this.q);
    const list = [...this.people.values(), this.bird, ...this.extras.values()].filter((a) => a.object.visible);
    list.forEach((a, i) => { const r = (this.runners[i] ??= { now: new THREE.Vector3(), was: new THREE.Vector3(), r: 0.6, h: 2 }); r.was.copy(r.now); r.now.copy(a.object.position); if (r.was.distanceToSquared(r.now) > 1) r.was.copy(r.now); r.r = a === this.bird ? 0.3 : 0.62; r.h = a === this.bird ? 0.8 : 2; });
    this.film.render(this.scene, this.camera, this.runners.slice(0, Math.min(4, list.length)), this.step);
  }
  /** Screen position (0..1) of something in the world, for labels and speech bubbles. */
  screen(p: THREE.Vector3): { x: number; y: number; behind: boolean } { V2.copy(p).project(this.camera); return { x: V2.x * 0.5 + 0.5, y: -V2.y * 0.5 + 0.5, behind: V2.z > 1 }; }
  anchor(who: string): { x: number; y: number; behind: boolean } | null {
    const prop = this.props.get(who); if (prop) return this.screen(V.set(prop.prop.x, prop.height + 0.25, prop.prop.z));
    const a = this.actor(who); if (!a || !a.object.visible) return null;
    return this.screen(a instanceof Person ? a.top(V) : V.copy(a.object.position).setY(a.object.position.y + a.height + 0.2));
  }
  stats() { return { calls: this.gl.info.render.calls, tris: this.gl.info.render.triangles, geometries: this.gl.info.memory.geometries }; }
  free() { this.film?.free(); for (const l of this.loaded.values()) dispose(l.b.root); this.loaded.clear(); this.clearProps(); this.clearExtras(); for (const p of this.people.values()) p.free(); this.bird.free(); }
}
const l2 = (t: number) => t * 2.1;
void blob;
