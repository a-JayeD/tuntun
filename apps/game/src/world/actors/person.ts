import * as THREE from "three";
import { ACCENTS, HAIR_COLOURS, OUTFITS, SKINS, type Look } from "@tuntun/protocol";
import { Kit, dispose } from "../kit";
import { type Quality, blob } from "../materials";

/** Bones, each named for the joint it turns at. */
const BONES = ["root", "hips", "chest", "head", "eyes", "brows", "mouth", "armL", "foreL", "armR", "foreR", "legL", "shinL", "legR", "shinR", "tail"] as const;
type Bone = (typeof BONES)[number];
const PARENT: Record<Bone, Bone | null> = { root: null, hips: "root", chest: "hips", head: "chest", eyes: "head", brows: "head", mouth: "head", armL: "chest", foreL: "armL", armR: "chest", foreR: "armR", legL: "hips", shinL: "legL", legR: "hips", shinR: "legR", tail: "hips" };
export type Anim = "idle" | "walk" | "run" | "use" | "carry" | "sit" | "crank" | "brace" | "wave" | "point" | "cheer" | "shrug" | "dance" | "talk" | "fall" | "crouch";
export type Face = "calm" | "happy" | "worried" | "surprised" | "shy" | "sad" | "cross";

export interface PersonSpec { look: Look; /** Things only townsfolk wear. */ npc?: { apron?: string; beard?: string; hat?: "cap" | "sou" | "kerchief" | "chef" | "captain"; shawl?: string; child?: boolean; ghost?: boolean; top?: string; bottom?: string; trim?: string } }

/** A storybook person: big head, small hands, a coat that swings. One skeleton, two or three draw calls. */
export class Person {
  readonly object = new THREE.Group();
  private bones = {} as Record<Bone, THREE.Bone>;
  private pose = {} as Record<Bone, THREE.Euler>;
  private rest = {} as Record<Bone, THREE.Vector3>;
  private meshes: THREE.SkinnedMesh[] = [];
  private shadow: THREE.Mesh;
  private phase = Math.random() * 10;
  private blinkAt = 2;
  private speed = 0;
  private last = new THREE.Vector3(Number.NaN, 0, 0);
  private drop = 0;
  anim: Anim = "idle";
  face: Face = "calm";
  talking = 0;
  /** A gesture that plays once over whatever else is happening. */
  private gesture: { id: Anim; t: number; len: number } | null = null;
  readonly height: number;
  private skeleton: THREE.Skeleton;

  constructor(readonly spec: PersonSpec, q: Quality) {
    const l = spec.look, n = spec.npc ?? {};
    const k = new Kit(l.skin * 31 + l.hair * 7 + 3);
    const o = OUTFITS.find((x) => x.id === l.outfit) ?? OUTFITS[0];
    const c = { top: n.top ?? o.top, bottom: n.bottom ?? o.bottom, trim: n.trim ?? o.trim, boots: o.boots };
    const skin = n.ghost ? "#a9d8d3" : SKINS[l.skin] ?? SKINS[0], hair = HAIR_COLOURS[l.hairColour] ?? HAIR_COLOURS[0], accent = ACCENTS[l.accent] ?? ACCENTS[0];
    const w = [0.9, 1, 1.14][l.build] ?? 1;
    const scale = (n.child ? 0.68 : 1) * ([0.93, 1, 1.07][l.height] ?? 1);
    this.height = 1.68 * scale;

    const at: Record<Bone, [number, number, number]> = {
      root: [0, 0, 0], hips: [0, 0.6, 0], chest: [0, 0.2, 0], head: [0, 0.38, 0.01], eyes: [0, 0.27, 0.205], brows: [0, 0.355, 0.212], mouth: [0, 0.155, 0.226],
      armL: [0.2 * w, 0.265, 0], foreL: [0.02, -0.215, 0], armR: [-0.2 * w, 0.265, 0], foreR: [-0.02, -0.215, 0],
      legL: [0.095 * w, 0, 0], shinL: [0, -0.28, 0], legR: [-0.095 * w, 0, 0], shinR: [0, -0.28, 0], tail: [0, 0.06, -0.05],
    };
    const world = {} as Record<Bone, THREE.Vector3>;
    const list = BONES.map((b) => {
      const bone = new THREE.Bone();
      const p = PARENT[b];
      bone.position.set(...at[b]);
      this.rest[b] = bone.position.clone();
      this.pose[b] = new THREE.Euler();
      world[b] = new THREE.Vector3(...at[b]).add(p ? world[p] : new THREE.Vector3());
      this.bones[b] = bone;
      if (p) this.bones[p].add(bone);
      return bone;
    });
    /** Build in the bone's own space. */
    const on = (b: Bone, f: () => void) => { k.bone = BONES.indexOf(b); k.at({ x: world[b].x, y: world[b].y, z: world[b].z }, f); };
    const S = { l: "skin" as const, j: 0, g: 0.12 };

    /* Legs */
    for (const side of ["L", "R"] as const) {
      on(`leg${side}`, () => k.turn([[0.001, -0.31], [0.075 * w, -0.3], [0.092 * w, -0.1], [0.098 * w, 0.03], [0.001, 0.06]], c.bottom, { ...S, n: 10 }));
      on(`shin${side}`, () => {
        k.turn([[0.062, -0.26], [0.07 * w, -0.12], [0.078 * w, 0.03], [0.001, 0.05]], c.bottom, { ...S, n: 10 });
        k.turn([[0.078, -0.3], [0.082, -0.2], [0.088, -0.12], [0.075, -0.115]], c.boots, { ...S, n: 10 });
        k.ball(0.085, c.boots, { ...S, y: -0.265, z: 0.045, sy: 0.62, sz: 1.35, n: 10 });
        k.ball(0.09, "#15110f", { ...S, y: -0.302, z: 0.045, sy: 0.2, sz: 1.35, n: 10 });
      });
    }
    /* Trunk */
    const long = o.cut === "coat" || o.cut === "raincoat" || o.cut === "smock";
    on("hips", () => k.turn([[0.001, -0.06], [0.15 * w, -0.05], [0.172 * w, 0.06], [0.16 * w, 0.2], [0.001, 0.21]], long ? c.top : c.bottom, { ...S, n: 14, sz: 0.78 }));
    if (long) on("tail", () => { k.turn([[0.21 * w, -0.27], [0.218 * w, -0.25], [0.178 * w, 0.02], [0.15 * w, 0.05]], c.top, { ...S, n: 16, sz: 0.8, z: 0.05 }); k.turn([[0.222 * w, -0.272], [0.224 * w, -0.25], [0.213 * w, -0.235]], c.trim, { ...S, n: 16, sz: 0.8, z: 0.05 }); });
    on("chest", () => {
      k.turn([[0.001, -0.075], [0.183 * w, -0.07], [0.186 * w, -0.05], [0.18 * w, 0.03], [0.192 * w, 0.2], [0.175 * w, 0.29], [0.09, 0.355], [0.05, 0.37], [0.001, 0.371]], c.top, { ...S, n: 16, sz: 0.76 });
      k.cyl(0.055, 0.052, 0.1, skin, { ...S, y: 0.33, z: 0.005, n: 10 });
      if (o.cut === "waistcoat") { if (!n.apron) k.box(0.1, 0.2, 0.03, "#efe6d2", { ...S, y: 0.12, z: 0.135 * w, rx: -0.03 }); k.turn([[0.19 * w, -0.065], [0.193 * w, -0.05], [0.188 * w, -0.03]], c.trim, { ...S, n: 16, sz: 0.76 }); }
      if (o.cut === "jumper") for (let i = 0; i < 3; i++) k.turn([[0.178 * w + i * 0.005, 0.06 + i * 0.05], [0.19 * w + i * 0.004, 0.072 + i * 0.05], [0.18 * w + i * 0.005, 0.084 + i * 0.05]], i === 1 ? c.trim : c.top, { ...S, n: 16, sz: 0.77 });
      if (o.cut === "coat" || o.cut === "jacket" || o.cut === "raincoat") {
        for (let i = 0; i < 4; i++) for (const s of o.cut === "coat" ? [-1, 1] : [0]) k.ball(0.014, c.trim, { ...S, x: s * 0.048, y: 0.02 + i * 0.065, z: 0.127 + i * 0.004, sz: 0.6, n: 6 });
        for (const s of [-1, 1]) k.cut([[0, 0], [0.09, 0.02], [0.055, 0.12], [0, 0.085]], 0.016, c.trim, { ...S, x: s * 0.012, y: 0.225, z: 0.128, rx: -0.42, sx: s });
      }
      if (o.cut === "smock") k.ring(0.075, 0.022, c.trim, { ...S, y: 0.345, rx: Math.PI / 2, n: 14 });
      if (o.cut !== "smock") k.ring(0.066, 0.024, c.top, { ...S, y: 0.348, rx: Math.PI / 2 + 0.2, n: 14 });
      if (l.extra === 2) { k.ring(0.075, 0.036, accent, { ...S, y: 0.35, rx: Math.PI / 2, n: 14 }); k.box(0.075, 0.23, 0.03, accent, { ...S, x: 0.06, y: 0.11, z: 0.15, rx: -0.06, rz: 0.08 }); }
      if (l.extra === 3) { k.bar([0.12, 0.34, 0.03], [-0.19 * w, -0.08, 0.06], 0.012, "#6b4a30", S); k.bar([0.12, 0.34, -0.05], [-0.19 * w, -0.08, -0.05], 0.012, "#6b4a30", S); k.box(0.07, 0.16, 0.19, "#7b5637", { ...S, x: -0.215 * w, y: -0.2 }); k.box(0.076, 0.07, 0.2, accent, { ...S, x: -0.215 * w, y: -0.11 }); }
      if (n.shawl) k.turn([[0.225 * w, 0.12], [0.232 * w, 0.14], [0.15, 0.31], [0.07, 0.36]], n.shawl, { ...S, n: 16, sz: 0.85 });
      if (n.apron) k.box(0.2 * w, 0.25, 0.03, n.apron, { ...S, y: -0.01, z: 0.142 * w + 0.002, rx: 0.02 });
    });
    if (n.apron) on("tail", () => k.box(0.27, 0.3, 0.02, n.apron!, { ...S, y: -0.24, z: 0.215, rx: 0.1 }));
    /* Arms */
    for (const side of ["L", "R"] as const) {
      const s = side === "L" ? 1 : -1;
      on(`arm${side}`, () => k.at({ rz: s * 0.06 }, () => k.turn([[0.05, -0.23], [0.06, -0.12], [0.071, 0], [0.056, 0.05], [0.001, 0.07]], c.top, { ...S, n: 10 })));
      on(`fore${side}`, () => {
        k.turn([[0.05, -0.17], [0.054, -0.08], [0.052, 0.02], [0.001, 0.045]], o.cut === "waistcoat" ? "#efe6d2" : c.top, { ...S, n: 9 });
        k.turn([[0.001, -0.182], [0.062, -0.18], [0.064, -0.165], [0.061, -0.135], [0.05, -0.13]], c.trim, { ...S, n: 9 });
        k.ball(0.047, skin, { ...S, y: -0.205, sx: 0.85, n: 9 });
        k.ball(0.02, skin, { ...S, y: -0.195, z: 0.036, x: -s * 0.012, sy: 1.5, n: 6 });
      });
    }
    /* Head */
    on("head", () => {
      k.ball(0.225, skin, { ...S, y: 0.235, sy: 1.04, sz: 0.98, sx: 0.99, n: 22 });
      k.ball(0.036, skin, { ...S, y: 0.215, z: 0.224, sy: 0.9, n: 8 });
      for (const s of [-1, 1]) {
        k.ball(0.045, skin, { ...S, x: s * 0.215, y: 0.235, sx: 0.55, n: 8 });
        k.ball(0.04, mix(skin, "#e0654f", 0.32), { ...S, x: s * 0.122, y: 0.178, z: 0.172, sz: 0.2, sy: 0.66, ry: s * 0.6, n: 10 });
      }
      this.hair(k, l.hair, hair, accent, S);
      if (n.beard) { k.ball(0.17, n.beard, { ...S, y: 0.1, z: 0.09, sy: 0.85, sz: 0.85, n: 12 }); for (const s of [-1, 1]) k.ball(0.055, n.beard, { ...S, x: s * 0.045, y: 0.178, z: 0.212, sx: 1.2, sy: 0.45, sz: 0.5, n: 8 }); }
      if (l.extra === 4 || n.hat === "cap") { const h = n.hat ? "#4a4038" : accent; k.dome(0.24, h, { ...S, y: 0.3, sy: 0.62, sz: 1.05, n: 16 }); k.cyl(0.245, 0.24, 0.02, h, { ...S, y: 0.295, n: 16 }); k.ball(0.13, h, { ...S, y: 0.3, z: 0.2, sy: 0.14, n: 12 }); }
      if (n.hat === "sou") { k.dome(0.245, "#d79a2b", { ...S, y: 0.3, sy: 0.8, n: 16 }); k.cyl(0.34, 0.24, 0.05, "#d79a2b", { ...S, y: 0.27, n: 18, rx: -0.12 }); }
      if (n.hat === "chef") { k.cyl(0.19, 0.2, 0.14, "#f4efe4", { ...S, y: 0.39, n: 14 }); k.ball(0.22, "#f4efe4", { ...S, y: 0.57, sy: 0.55, n: 14 }); }
      if (n.hat === "captain") { k.cyl(0.22, 0.27, 0.12, "#23334a", { ...S, y: 0.36, n: 16 }); k.cyl(0.225, 0.225, 0.03, "#e1b95c", { ...S, y: 0.36, n: 16 }); k.ball(0.14, "#12161d", { ...S, y: 0.36, z: 0.19, sy: 0.12, n: 12 }); }
      if (n.hat === "kerchief") { k.dome(0.254, accent, { ...S, y: 0.245, sy: 0.98, n: 16 }); k.ball(0.05, accent, { ...S, y: 0.2, z: -0.235, n: 8 }); }
      if (l.extra === 5) for (let i = 0; i < 5; i++) k.ball(0.028, accent, { ...S, x: 0.165 + Math.cos(i * 1.257) * 0.035, y: 0.375 + Math.sin(i * 1.257) * 0.035, z: 0.11, sz: 0.5, n: 6 });
      if (l.extra === 5) k.ball(0.02, "#f6df93", { ...S, x: 0.165, y: 0.375, z: 0.125, n: 6 });
      if (l.extra === 1) for (const s of [-1, 1]) { k.ring(0.052, 0.0075, "#c9a14a", { ...S, x: s * 0.082, y: 0.265, z: 0.232, n: 18, ry: s * 0.18 }); k.bar([s * 0.13, 0.27, 0.218], [s * 0.215, 0.27, 0.03], 0.006, "#c9a14a", S); }
      if (l.extra === 1) k.bar([-0.03, 0.27, 0.24], [0.03, 0.27, 0.24], 0.006, "#c9a14a", S);
    });
    const eye = n.ghost ? "#2b6a6c" : "#231a18", ex = [1, 0.92, 1.06, 0.94][l.face] ?? 1;
    on("eyes", () => { for (const s of [-1, 1]) { k.ball(0.03, eye, { ...S, x: s * 0.082, sy: 1.32 * ex, sz: 0.55, ry: s * 0.3, n: 10 }); k.ball(0.0095, "#fffaf0", { l: "glow", x: s * 0.082 + 0.009, y: 0.015, z: 0.018, n: 6 }); } });
    on("brows", () => { for (const s of [-1, 1]) k.bar([s * 0.052, 0, 0.004], [s * 0.118, [-0.002, 0.006, -0.008, -0.004][l.face] ?? 0, -0.02], 0.0085, mix(hair, "#1b1412", 0.35), S); });
    // Corners that turn up: scaled wide they beam, turned over they droop.
    on("mouth", () => { k.ball(0.022, "#7b3230", { ...S, y: -0.004, sy: 0.32, sz: 0.3, n: 8 }); for (const s of [-1, 1]) k.bar([s * 0.014, -0.004, 0], [s * 0.036, 0.0105, -0.006], 0.0058, "#7b3230", S); });

    this.skeleton = new THREE.Skeleton(list, list.map((_, i) => new THREE.Matrix4().makeTranslation(-world[BONES[i]].x, -world[BONES[i]].y, -world[BONES[i]].z)));
    this.object.add(this.bones.root);
    this.meshes = k.rig(q, this.skeleton);
    for (const m of this.meshes) {
      if (n.ghost) { const mat = (m.material as THREE.Material).clone() as THREE.MeshLambertMaterial; mat.transparent = true; mat.opacity = 0.62; if (mat.emissive) { mat.emissive.set("#2f7f86"); mat.emissiveIntensity = 0.7; } m.material = mat; m.castShadow = false; }
      this.object.add(m);
    }
    this.shadow = blob(0.42, 0.5);
    this.object.add(this.shadow);
    this.object.scale.setScalar(scale);
    this.update(0.016);
  }
  private hair(k: Kit, style: number, c: string, accent: string, S: { l: "skin"; j: number; g: number }) {
    const cap = (r = 0.236, y = 0.25, back = 0) => { k.dome(r, c, { ...S, y, z: -0.022, rx: -0.42 - back, n: 18 }); };
    const lock = (x: number, y: number, z: number, r: number, sy = 1) => k.ball(r, c, { ...S, x, y, z, sy, n: 9 });
    switch (style) {
      case 0: cap(0.232); lock(0.06, 0.43, 0.13, 0.055, 0.6); break;
      case 1: cap(0.238); for (let i = 0; i < 17; i++) { const a = i * 2.4, r = 0.215 * Math.sqrt((i + 1) / 17); const z = Math.sin(a) * r - 0.045, up = Math.max(0, z); lock(Math.cos(a) * r, 0.44 - r * 0.42 + up * 0.55, z - up * 0.12, 0.078 - up * 0.09); } break;
      case 2: cap(0.243); for (let i = 0; i < 9; i++) { const a = -0.35 + (i / 8) * (Math.PI + 0.7); lock(Math.cos(a) * 0.205, 0.17, -Math.sin(a) * 0.19, 0.082, 1.75); } lock(0.09, 0.4, 0.165, 0.075, 0.55); lock(-0.05, 0.41, 0.17, 0.07, 0.5); break;
      case 3: cap(0.243); for (let i = 0; i < 9; i++) { const a = -0.25 + (i / 8) * (Math.PI + 0.5); lock(Math.cos(a) * 0.2, 0.1, -Math.sin(a) * 0.19, 0.085, 2.7); } lock(0.1, 0.39, 0.16, 0.08, 0.6); break;
      case 4: cap(0.238); k.ball(0.098, c, { ...S, y: 0.485, z: -0.12, n: 12 }); k.ring(0.06, 0.014, accent, { ...S, y: 0.43, z: -0.09, rx: 1.1, n: 12 }); lock(-0.13, 0.36, 0.15, 0.045, 1.3); break;
      case 5: cap(0.231); for (let i = 0; i < 6; i++) k.ball(0.075, c, { ...S, x: 0.05 - i * 0.012, y: 0.44 + Math.sin(i) * 0.012, z: 0.15 - i * 0.055, sx: 1.6, sy: 0.75, rz: 0.35, n: 9 }); break;
      case 6: cap(0.238); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) k.ball(0.044 - i * 0.002, i === 5 ? accent : c, { ...S, x: s * (0.19 + i * 0.004), y: 0.19 - i * 0.062, z: 0.045, n: 8 }); lock(0, 0.44, 0.1, 0.075, 0.5); break;
      case 7: k.dome(0.25, accent, { ...S, y: 0.27, sy: 1.02, rx: -0.2, n: 18 }); k.ring(0.232, 0.03, accent, { ...S, y: 0.315, rx: Math.PI / 2 - 0.2, n: 18 }); k.ball(0.085, accent, { ...S, x: 0.03, y: 0.47, z: 0.12, sy: 0.75, n: 10 }); lock(0.1, 0.33, 0.19, 0.034); break;
    }
  }
  play(id: Anim, len = 1.6) { this.gesture = { id, t: 0, len }; }
  say(seconds: number) { this.talking = seconds; }

  update(dt: number) {
    const p = this.object.position;
    if (!Number.isNaN(this.last.x) && dt > 0) this.speed += (Math.hypot(p.x - this.last.x, p.z - this.last.z) / dt - this.speed) * Math.min(1, dt * 12);
    this.last.copy(p);
    const moving = this.anim === "walk" || this.anim === "run" || (this.anim === "carry" && this.speed > 0.4);
    // The stride follows real ground speed, so feet do not skate.
    this.phase += dt * (moving ? Math.max(5, Math.min(13, this.speed * 2.6)) : 1.5);
    this.talking = Math.max(0, this.talking - dt);
    const t = this.phase, P = this.pose, s = Math.sin(t), c2 = Math.cos(t);
    for (const b of BONES) P[b].set(0, 0, 0);
    let bob: number, sink = 0;
    const arms = (lx: number, lz: number, le: number, rx: number, rz: number, re: number) => { P.armL.set(lx, 0, lz); P.foreL.set(le, 0, 0); P.armR.set(rx, 0, -rz); P.foreR.set(re, 0, 0); };
    if (moving) {
      const run = this.anim === "run" ? 1 : 0.62;
      P.legL.x = s * 0.95 * run; P.legR.x = -s * 0.95 * run;
      P.shinL.x = Math.max(0, -Math.cos(t)) * 1.25 * run + 0.1; P.shinR.x = Math.max(0, Math.cos(t)) * 1.25 * run + 0.1;
      if (this.anim === "carry") arms(-1.15, -0.12, -0.7, -1.15, -0.12, -0.7);
      else arms(-s * 0.85 * run, 0.1, -0.35 - 0.75 * run, s * 0.85 * run, 0.1, -0.35 - 0.75 * run);
      P.chest.set(0.12 * run, s * 0.13 * run, 0); P.head.set(-0.06, -s * 0.08 * run, 0); P.hips.z = c2 * 0.04 * run;
      P.tail.x = 0.25 * run + Math.abs(s) * 0.12; bob = Math.abs(c2) * 0.05 * run;
    } else {
      P.chest.set(Math.sin(t) * 0.018, 0, Math.sin(t * 0.37) * 0.02); P.head.set(Math.sin(t * 0.61) * 0.035, Math.sin(t * 0.29) * 0.16, 0);
      arms(Math.sin(t) * 0.03, 0.1, -0.16, Math.sin(t + 0.6) * 0.03, 0.1, -0.16);
      bob = Math.sin(t) * 0.006; P.tail.x = Math.sin(t * 0.8) * 0.02;
    }
    const g = this.gesture;
    if (g && (g.t += dt) > g.len) this.gesture = null;
    const q = g ? Math.min(1, Math.min(g.t, g.len - g.t) * 6) : 1;
    const act = g?.id ?? this.anim, w = t * 5;
    switch (act) {
      case "use": arms(-1.25 + Math.sin(w) * 0.1, -0.1, -0.35, -1.25 - Math.sin(w) * 0.1, -0.1, -0.35); P.chest.x = 0.14; P.head.x = 0.12; break;
      case "carry": if (!moving) arms(-1.15, -0.12, -0.7, -1.15, -0.12, -0.7); break;
      case "crank": arms(-1.2 + Math.sin(w * 0.8) * 0.45, -0.1, -0.5 - Math.cos(w * 0.8) * 0.35, -1.2 + Math.sin(w * 0.8 + 0.6) * 0.45, -0.1, -0.5); P.chest.x = 0.2 + Math.sin(w * 0.8) * 0.13; bob = -0.03; break;
      case "sit": P.legL.x = P.legR.x = -1.5; P.shinL.x = P.shinR.x = 1.45; sink = 0.27; arms(-0.45, 0.02, -0.7, -0.45, 0.02, -0.7); break;
      case "crouch": case "brace": P.legL.x = P.legR.x = -1.05; P.shinL.x = P.shinR.x = 1.7; sink = 0.2; P.chest.x = 0.5; arms(-1.5, 0.12, -0.7, -1.5, 0.12, -0.7); P.head.x = -0.35; break;
      case "wave": P.armR.set(-0.2 * q, 0, -2.6 * q); P.foreR.set(0, 0, Math.sin(w * 1.7) * 0.45 * q); P.head.z = -0.08 * q; break;
      case "point": P.armR.set(-1.5 * q, 0.15, -0.05); P.foreR.set(-0.05, 0, 0); P.chest.y = 0.15 * q; break;
      case "cheer": arms(-0.2, 2.75 * q, -0.25, -0.2, 2.75 * q, -0.25); bob += Math.abs(Math.sin(w * 0.9)) * 0.13 * q; P.head.x = -0.2 * q; break;
      case "shrug": arms(-0.45 * q, 0.55 * q, -1.35 * q, -0.45 * q, 0.55 * q, -1.35 * q); P.head.z = 0.2 * q; P.chest.x = -0.05; break;
      case "dance": { const d = Math.sin(w * 0.55); arms(-1.2, 0.5 + d * 0.3, -0.7, -1.2, 0.5 - d * 0.3, -0.7); P.hips.set(0, d * 0.4, d * 0.1); P.head.z = -d * 0.12; P.legL.x = Math.max(0, d) * -0.5; P.shinL.x = Math.max(0, d) * 0.8; P.legR.x = Math.max(0, -d) * -0.5; P.shinR.x = Math.max(0, -d) * 0.8; bob = Math.abs(d) * 0.04; break; }
      case "fall": arms(-2.4 + Math.sin(w * 2) * 0.4, 0.8, -0.3, -2.4 - Math.sin(w * 2) * 0.4, 0.8, -0.3); P.legL.x = Math.sin(w * 2) * 0.6; P.legR.x = -Math.sin(w * 2) * 0.6; break;
    }
    if (this.talking > 0) { P.head.x += Math.sin(t * 6.1) * 0.05; P.head.z += Math.sin(t * 3.3) * 0.04; if (act === "idle" || act === "talk") { P.armR.x -= 0.35 + Math.sin(t * 3.1) * 0.25; P.foreR.x -= 0.55 + Math.sin(t * 4.3) * 0.25; } }
    /* Face */
    this.blinkAt -= dt;
    if (this.blinkAt < -0.13) this.blinkAt = 1.6 + Math.random() * 3.5;
    const f = this.face, lid = this.blinkAt < 0 ? 0.08 : f === "surprised" ? 1.28 : f === "happy" ? 0.72 : f === "sad" || f === "shy" ? 0.8 : 1;
    this.bones.eyes.scale.y += (lid - this.bones.eyes.scale.y) * Math.min(1, dt * 30);
    const brow = { calm: 0, happy: 0.012, worried: 0.012, surprised: 0.034, shy: 0.006, sad: 0.004, cross: -0.018 }[f];
    this.bones.brows.position.y += (this.rest.brows.y + brow - this.bones.brows.position.y) * Math.min(1, dt * 14);
    const open = this.talking > 0 ? 1 + Math.abs(Math.sin(t * 9.7) + Math.sin(t * 6.3)) * 1.35 : f === "surprised" ? 2.6 : f === "worried" || f === "sad" ? -0.9 : f === "cross" ? -0.35 : f === "happy" ? 1.35 : 1;
    const wide = f === "happy" ? 1.45 : f === "surprised" ? 0.7 : f === "worried" || f === "sad" ? 0.85 : 1;
    this.bones.mouth.scale.set(wide, this.bones.mouth.scale.y + (open - this.bones.mouth.scale.y) * Math.min(1, dt * 24), 1);
    if (f === "worried" || f === "sad" || f === "shy") P.head.x += 0.1;
    /* Ease towards the pose, and let the springy parts lag. */
    const e = Math.min(1, dt * (moving ? 20 : 11));
    for (const b of BONES) {
      const r = this.bones[b].rotation, v = P[b], k = b === "tail" ? e * 0.5 : e;
      r.set(r.x + (v.x - r.x) * k, r.y + (v.y - r.y) * k, r.z + (v.z - r.z) * k);
    }
    this.drop += (sink - this.drop) * e;
    this.bones.root.position.y = bob - this.drop;
    this.shadow.position.y = 0.02 - p.y / this.object.scale.x + 0;
  }
  /** Where to float a name or a speech bubble. */
  top(out = new THREE.Vector3()) { return out.copy(this.object.position).setY(this.object.position.y + this.height + 0.22 - this.drop); }
  headAt(out = new THREE.Vector3()) { return this.bones.eyes.getWorldPosition(out); }
  free() { dispose(this.object); this.skeleton.dispose(); }
}
const A = new THREE.Color(), B = new THREE.Color();
export const mix = (a: string, b: string, t: number) => `#${A.set(a).lerp(B.set(b), t).getHexString()}`;
