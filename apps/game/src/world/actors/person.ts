import * as THREE from "three";
import { ACCENTS, HAIR_COLOURS, OUTFITS, SKINS, type Look } from "@tuntun/protocol";
import { Kit, detail, dispose } from "../kit";
import { type Quality, blob } from "../materials";
import { CLOTH, Flesh, LEATHER, type Pull, type Ring, SKIN, hump, smooth } from "./flesh";
import { EYE, FACE, HEAD, beard, face as faceOf, hair as hairOf } from "./head";

/** Bones, each named for the joint it turns at. */
const BONES = ["root", "hips", "spine", "chest", "neck", "head", "jaw", "smileL", "smileR", "eyeL", "eyeR", "lidL", "lidR", "browL", "browR", "hair", "armL", "foreL", "handL", "armR", "foreR", "handR", "legL", "shinL", "footL", "legR", "shinR", "footR", "skirt"] as const;
type Bone = (typeof BONES)[number];
const PARENT: Record<Bone, Bone | null> = { root: null, hips: "root", spine: "hips", chest: "spine", neck: "chest", head: "neck", jaw: "head", smileL: "head", smileR: "head", eyeL: "head", eyeR: "head", lidL: "head", lidR: "head", browL: "head", browR: "head", hair: "head", armL: "chest", foreL: "armL", handL: "foreL", armR: "chest", foreR: "armR", handR: "foreR", legL: "hips", shinL: "legL", footL: "shinL", legR: "hips", shinR: "legR", footR: "shinR", skirt: "hips" };
const N = Object.fromEntries(BONES.map((b, i) => [b, i])) as Record<Bone, number>;
export type Anim = "idle" | "walk" | "run" | "use" | "carry" | "sit" | "crank" | "brace" | "wave" | "point" | "cheer" | "shrug" | "dance" | "talk" | "fall" | "crouch" | "sneak" | "swim" | "float" | "drive";
export type Face = "calm" | "happy" | "worried" | "surprised" | "shy" | "sad" | "cross";
export type Hat = "cap" | "sou" | "kerchief" | "chef" | "captain" | "conductor" | "straw" | "hood";
export interface PersonSpec { look: Look; /** Things only townsfolk wear. */ npc?: { apron?: string; beard?: string; hat?: Hat; shawl?: string; child?: boolean; ghost?: boolean | "gold"; top?: string; bottom?: string; trim?: string } }

/**
 * How each joint hangs: pull towards the pose, and how much of its swing it loses on the way. Little loss means it
 * wobbles. This is where the comedy is: legs do as they are told, arms and heads arrive late and overshoot.
 */
const HANG: Partial<Record<Bone, [pull: number, loss: number]>> = {
  hips: [170, 17], spine: [120, 10], chest: [115, 8.5], neck: [120, 9], head: [95, 7], armL: [66, 5.2], armR: [66, 5.2], foreL: [58, 4.4], foreR: [58, 4.4], handL: [52, 3.6], handR: [52, 3.6], legL: [720, 40], legR: [720, 40], shinL: [720, 38], shinR: [720, 38], footL: [230, 20], footR: [230, 20], skirt: [60, 6], hair: [48, 5],
};
const SPRUNG = Object.keys(HANG) as Bone[];
const L1 = 0.405, L2 = 0.405, SOLE = 0.09, HIP = 0.9;
/** Small things people do when nobody has asked them to do anything. */
const FIDGETS = ["stretch", "hands", "teapot", "wobble", "scratch", "knees", "look"] as const;
type Fidget = (typeof FIDGETS)[number];

/** A person: a sculpted head, real clothes and a very loose set of joints. One skeleton, two or three draw calls. */
export class Person {
  readonly object = new THREE.Group();
  private bones = {} as Record<Bone, THREE.Bone>;
  private pose = {} as Record<Bone, THREE.Euler>;
  private vel = {} as Record<Bone, THREE.Vector3>;
  private rest = {} as Record<Bone, THREE.Vector3>;
  private meshes: THREE.SkinnedMesh[] = [];
  private shadow: THREE.Mesh;
  private phase = Math.random() * 10; private clock = Math.random() * 20;
  private blinkAt = 2; private glance = { x: 0, y: 0, at: 0 };
  private speed = 0; private going = new THREE.Vector3(); private turning = 0; private heading = Number.NaN;
  private last = new THREE.Vector3(Number.NaN, 0, 0);
  private drop = 0; private squash = 0; private squashV = 0; private jaw = 0; private smile = 0; private lid = 0;
  anim: Anim = "idle"; face: Face = "calm"; talking = 0;
  /** Glows or bubbles after an unwise drink. */
  private halo: THREE.Mesh | null = null;
  /** A gesture that plays once over whatever else is happening. */
  private gesture: { id: Anim; t: number; len: number } | null = null;
  private fidget: { id: Fidget; t: number; len: number; side: number } | null = null; private boredom = 3 + Math.random() * 6;
  readonly height: number;
  private skeleton: THREE.Skeleton;

  constructor(readonly spec: PersonSpec, q: Quality) {
    const l = spec.look, n = spec.npc ?? {}, k = new Kit(l.skin * 31 + l.hair * 7 + 3), b = new Flesh();
    const o = OUTFITS.find((x) => x.id === l.outfit) ?? OUTFITS[0], c = { top: n.top ?? o.top, bottom: n.bottom ?? o.bottom, trim: n.trim ?? o.trim, boots: o.boots };
    const skin = n.ghost === "gold" ? "#f2d2a0" : n.ghost ? "#a9d8d3" : SKINS[l.skin] ?? SKINS[0], hair = n.ghost === "gold" ? "#fff0cc" : n.ghost ? "#d5f0ea" : HAIR_COLOURS[l.hairColour] ?? HAIR_COLOURS[0], accent = ACCENTS[l.accent] ?? ACCENTS[0], w = [0.92, 1, 1.12][l.build] ?? 1, scale = (n.child ? 0.7 : 1) * 0.975 * ([0.94, 1, 1.06][l.height] ?? 1);
    this.height = 1.72 * scale;
    const { x: hx, y: hy, z: hz } = HEAD, at: Record<Bone, [number, number, number]> = {
      root: [0, 0, 0], hips: [0, 0.94, 0], spine: [0, 1.04, -0.004], chest: [0, 1.18, -0.01], neck: [0, 1.425, -0.018], head: [0, 1.5, -0.006], jaw: [0, hy - 0.022, hz + 0.004], smileL: [0.0215, hy - 0.061, hz + 0.082], smileR: [-0.0215, hy - 0.061, hz + 0.082],
      eyeL: [EYE.x, hy + EYE.y, hz + EYE.z], eyeR: [-EYE.x, hy + EYE.y, hz + EYE.z], lidL: [EYE.x, hy + EYE.y, hz + EYE.z], lidR: [-EYE.x, hy + EYE.y, hz + EYE.z], browL: [0.03, hy + 0.027, hz + 0.09], browR: [-0.03, hy + 0.027, hz + 0.09], hair: [hx, hy - 0.01, hz - 0.05],
      armL: [0.172 * w, 1.362, -0.012], foreL: [0.203 * w, 1.098, -0.016], handL: [0.214 * w, 0.862, 0.006], armR: [-0.172 * w, 1.362, -0.012], foreR: [-0.203 * w, 1.098, -0.016], handR: [-0.214 * w, 0.862, 0.006],
      legL: [0.088 * w, HIP, 0], shinL: [0.092 * w, HIP - L1, 0.006], footL: [0.094 * w, SOLE, -0.01], legR: [-0.088 * w, HIP, 0], shinR: [-0.092 * w, HIP - L1, 0.006], footR: [-0.094 * w, SOLE, -0.01], skirt: [0, 1.0, 0],
    };
    const list = BONES.map((x) => { const bone = new THREE.Bone(), p = PARENT[x], a = at[x], z = p ? at[p] : [0, 0, 0]; bone.position.set(a[0] - z[0], a[1] - z[1], a[2] - z[2]); this.rest[x] = bone.position.clone(); this.pose[x] = new THREE.Euler(); this.vel[x] = new THREE.Vector3(); this.bones[x] = bone; if (p) this.bones[p].add(bone); return bone; });
    /** Hard things, built in place and pinned to one bone. */
    const on = (x: Bone, f: () => void) => { k.bone = N[x]; f(); }, S = { l: "skin" as const, j: 0, g: 0.12 }, T = (s: string) => new THREE.Color(s);
    this.dress(b, k, on, S, { c, skin, accent, w, cut: o.cut, extra: l.extra, n });

    faceOf(b, { head: N.head, jaw: N.jaw, smileL: N.smileL, smileR: N.smileR, eyeL: N.eyeL, eyeR: N.eyeR, lidL: N.lidL, lidR: N.lidR, browL: N.browL, browR: N.browR, hair: N.hair, chest: N.chest, neck: N.neck }, skin, FACE[l.face] ?? FACE[0], { iris: n.ghost ? "#3f9c9a" : ["#5a3a22", "#3f6f8a", "#5d7a45", "#6d5a3a", "#3a2a20"][(l.skin * 2 + l.hairColour + l.face) % 5], ghost: !!n.ghost, child: n.child, brow: mix(hair, "#1b1412", 0.4), freckles: l.face === 2 && l.skin < 4 });
    const B2 = { head: N.head, jaw: N.jaw, smileL: 0, smileR: 0, eyeL: 0, eyeR: 0, lidL: 0, lidR: 0, browL: 0, browR: 0, hair: N.hair, chest: N.chest, neck: N.neck }, covered = n.hat && n.hat !== "cap" && l.hair !== 3 && l.hair !== 2;
    hairOf(b, B2, covered && l.hair !== 6 ? 0 : l.hair, hair, accent, skin, () => k.rand()); if (n.beard) beard(b, B2, n.beard, () => k.rand());
    /* Hats, glasses and flowers */
    on("head", () => {
      const lid = (r: number, y: number, sy: number, col: string, z = -0.006) => k.dome(r, col, { ...S, x: hx, y: hy + y, z: hz + z, sy, sx: 0.88, n: 20 }), tall = l.hair === 1 ? 1.13 : 1;
      for (const s of [-1, 1]) k.ball(0.0021, "#fffdf6", { l: "glow", x: hx + s * EYE.x + 0.0045, y: hy + EYE.y + 0.0058, z: hz + EYE.z + EYE.r * 0.955, n: 6 });
      if (l.extra === 4 || n.hat === "cap") { const h = n.hat ? "#4a4038" : accent; lid(0.124 * tall, 0.045, 0.82, h); k.cyl(0.122 * tall, 0.124 * tall, 0.016, h, { ...S, x: hx, y: hy + 0.036, z: hz - 0.006, sx: 0.88, n: 20 }); k.ball(0.074, h, { ...S, x: hx, y: hy + 0.042, z: hz + 0.112 * tall, sy: 0.12, sz: 0.72, rx: 0.16, n: 14 }); }
      if (n.hat === "sou") { lid(0.126, 0.04, 0.9, "#d79a2b"); k.cyl(0.178, 0.122, 0.03, "#d79a2b", { ...S, x: hx, y: hy + 0.024, z: hz - 0.012, rx: -0.14, n: 20 }); }
      if (n.hat === "straw") { lid(0.122, 0.05, 0.72, "#d9bd7a"); k.cyl(0.215, 0.12, 0.026, "#d9bd7a", { ...S, x: hx, y: hy + 0.034, z: hz - 0.006, n: 24 }); k.cyl(0.121, 0.121, 0.02, accent, { ...S, x: hx, y: hy + 0.056, z: hz - 0.006, n: 20 }); }
      if (n.hat === "chef") { k.cyl(0.104, 0.108, 0.075, "#f4efe4", { ...S, x: hx, y: hy + 0.062, z: hz - 0.006, sx: 0.9, n: 18 }); for (let i = 0; i < 7; i++) k.ball(0.062, "#f4efe4", { ...S, x: hx + Math.cos(i * 0.9) * 0.062, y: hy + 0.158 + (i % 2) * 0.012, z: hz + Math.sin(i * 0.9) * 0.062, n: 10 }); }
      if (n.hat === "captain" || n.hat === "conductor") { const cc = n.hat === "captain" ? "#23334a" : "#3b2f3d", h = n.hat === "captain" ? 0.05 : 0.075; k.cyl(0.113, n.hat === "captain" ? 0.138 : 0.115, h, cc, { ...S, x: hx, y: hy + 0.06, z: hz - 0.006, sx: 0.9, n: 20 }); k.cyl(0.1145, 0.1145, 0.017, "#e1b95c", { ...S, x: hx, y: hy + 0.06, z: hz - 0.006, sx: 0.9, n: 20 }); k.ball(0.075, "#12161d", { ...S, x: hx, y: hy + 0.058, z: hz + 0.096, sy: 0.1, sz: 0.62, rx: 0.3, n: 14 }); k.ball(0.011, "#f3d98c", { ...S, x: hx, y: hy + 0.088, z: hz + 0.106, sz: 0.5, n: 8 }); }
      if (n.hat === "kerchief") { k.dome(0.126, accent, { ...S, x: hx, y: hy + 0.022, z: hz - 0.012, sx: 0.88, sy: 0.98, rx: -0.2, n: 20 }); k.ball(0.022, accent, { ...S, x: hx, y: hy - 0.012, z: hz - 0.122, n: 8 }); }
      if (n.hat === "hood") { k.dome(0.142, c.top, { ...S, x: hx, y: hy - 0.01, z: hz - 0.026, sx: 0.9, sy: 1.06, rx: -0.42, n: 20 }); k.ring(0.108, 0.02, c.top, { ...S, x: hx, y: hy - 0.004, z: hz - 0.012, sx: 0.88, sy: 1.18, rx: -0.12, n: 22 }); }
      if (l.extra === 5) { for (let i = 0; i < 5; i++) k.ball(0.0135, accent, { ...S, x: hx + 0.086 + Math.cos(i * 1.257) * 0.0055, y: hy + 0.045 + Math.sin(i * 1.257) * 0.0165, z: hz + 0.03 + Math.cos(i * 1.257) * 0.016, sx: 0.5, n: 7 }); k.ball(0.009, "#f6df93", { ...S, x: hx + 0.093, y: hy + 0.045, z: hz + 0.031, n: 7 }); }
      if (l.extra === 1) { for (const s of [-1, 1]) { k.ring(0.0245, 0.0021, "#c9a14a", { ...S, x: hx + s * 0.0325, y: hy + 0.0015, z: hz + 0.0985, n: 22, ry: s * 0.14 }); k.bar([hx + s * 0.056, hy + 0.005, hz + 0.0935], [hx + s * 0.0805, hy + 0.006, hz - 0.004], 0.0018, "#c9a14a", S); } k.bar([hx - 0.0085, hy + 0.005, hz + 0.1005], [hx + 0.0085, hy + 0.005, hz + 0.1005], 0.0019, "#c9a14a", S); }
    });
    void T;
    this.skeleton = new THREE.Skeleton(list, list.map((_, i) => new THREE.Matrix4().makeTranslation(...(at[BONES[i]].map((v) => -v) as [number, number, number]))));
    this.object.add(this.bones.root);
    this.meshes = [b.mesh(q, this.skeleton), ...k.rig(q, this.skeleton)];
    for (const m of this.meshes) {
      if (n.ghost) { const old = m.material as THREE.MeshPhongMaterial, mat = old.clone(); mat.onBeforeCompile = old.onBeforeCompile; mat.customProgramCacheKey = old.customProgramCacheKey; mat.transparent = true; mat.opacity = 0.62; if (mat.emissive) { mat.emissive.set(n.ghost === "gold" ? "#a8742a" : "#2f7f86"); mat.emissiveIntensity = n.ghost === "gold" ? 0.55 : 0.7; } m.material = mat; m.castShadow = false; }
      this.object.add(m);
    }
    // A little larger than life, so that faces read on a small screen.
    this.bones.head.scale.setScalar(n.child ? 1.34 : 1.12);
    this.shadow = blob(0.42, 0.5); this.object.add(this.shadow); this.object.scale.setScalar(scale);
    for (let i = 0; i < 40; i++) this.update(0.03);
  }

  private dress(b: Flesh, k: Kit, on: (x: Bone, f: () => void) => void, S: object, d: { c: { top: string; bottom: string; trim: string; boots: string }; skin: string; accent: string; w: number; cut: string; extra: number; n: NonNullable<PersonSpec["npc"]> }) {
    const { c, w, cut, n } = d, top = new THREE.Color(c.top), low = new THREE.Color(c.bottom), trim = new THREE.Color(c.trim), boot = new THREE.Color(c.boots), tone = new THREE.Color(d.skin), shirt = new THREE.Color("#ece3d0"), long = cut === "coat" || cut === "raincoat" || cut === "smock", tmp = new THREE.Color();
    const mixW = (x: Bone, y: Bone, t: number): Pull => [[N[x], 1 - t], [N[y], t]];
    /* Neck */
    b.loft([1.545, 1.51, 1.475, 1.44, 1.4, 1.36].map((y, i): Ring => ({ y, z: [-0.002, -0.006, -0.012, -0.016, -0.018, -0.02][i], rx: [0.052, 0.0535, 0.0535, 0.056, 0.066, 0.082][i], rz: [0.057, 0.057, 0.056, 0.057, 0.06, 0.062][i], w: i < 2 ? mixW("head", "neck", i * 0.5) : i < 4 ? mixW("neck", "chest", (i - 2) * 0.4) : [[N.chest, 1]] })), tone, SKIN, { n: 16, open: "both", tint: (r, a, q) => { q.multiplyScalar(r < 2 ? 0.74 : 0.9); void a; } });
    /* Trousers: seat and legs */
    const thick = n.child ? 0.95 : 1;
    b.loft([[1.045, 0.142, 0.1], [1.0, 0.15, 0.106], [0.95, 0.158, 0.112], [0.9, 0.156, 0.112], [0.855, 0.12, 0.095], [0.83, 0.06, 0.07]].map(([y, rx, rz], i): Ring => ({ y, rx: rx * w, rz: rz * (0.6 + w * 0.4), z: -0.002, w: i < 2 ? mixW("hips", "spine", 0.45 - i * 0.35) : [[N.hips, 1]] })), low, CLOTH, { n: 22, square: 2.3, pull: (r, a, p) => (r < 3 ? p : [[N.hips, 0.5], [Math.sin(a) > 0 ? N.legL : N.legR, 0.5]]) });
    for (const s of [1, -1] as const) {
      const leg: Bone = s > 0 ? "legL" : "legR", shin: Bone = s > 0 ? "shinL" : "shinR", foot: Bone = s > 0 ? "footL" : "footR", X = s * w;
      const rows = [[0.965, 0.074, 0.088, 0.075], [0.92, 0.083, 0.096, 0.081], [0.86, 0.086, 0.095, 0.086], [0.77, 0.08, 0.088, 0.089], [0.68, 0.0735, 0.081, 0.09], [0.6, 0.0675, 0.074, 0.0915], [0.545, 0.0635, 0.07, 0.092], [0.51, 0.063, 0.069, 0.092], [0.475, 0.0625, 0.0675, 0.0925], [0.43, 0.06, 0.0665, 0.093], [0.35, 0.0595, 0.0665, 0.0935], [0.27, 0.0565, 0.062, 0.094], [0.19, 0.054, 0.0585, 0.094], [0.145, 0.0565, 0.062, 0.094], [0.125, 0.0555, 0.061, 0.094]];
      b.loft(rows.map(([y, rx, rz, x]): Ring => ({ x: X * x, y, z: 0.004 - 0.012 * smooth(0.5, 0.15, y), rx: rx * (0.45 + w * 0.55) * thick, rz: rz * (0.5 + w * 0.5) * thick, w: y > 0.9 ? mixW(leg, "hips", smooth(0.9, 0.98, y) * 0.75) : mixW(leg, shin, smooth(0.56, 0.44, y)) })), low, CLOTH, { n: 16, square: 2.15, shape: (r, a) => 1 + 0.028 * Math.sin(a * 3 + r * 2.1) * (r > 5 && r < 9 ? 1.7 : r > 10 ? 1.3 : 0.5), tint: (r, a, q) => { q.multiplyScalar(0.93 + 0.09 * Math.sin(a * 3 + r * 2.1) - (Math.sin(a) * s < -0.3 ? 0.14 * smooth(6, 0, r) : 0)); } });
      /* Boots: a shaft, then a foot laid along the ground. */
      b.loft([[0.235, 0.0535, 0.058], [0.225, 0.057, 0.0625], [0.16, 0.0535, 0.0585], [0.105, 0.049, 0.058], [0.07, 0.0475, 0.06]].map(([y, rx, rz]): Ring => ({ x: X * 0.094, y, z: -0.01, rx, rz, w: mixW(shin, foot, smooth(0.13, 0.075, y)) })), boot, LEATHER, { n: 14, open: "bottom", tint: (r, _a, q) => { if (r < 2) q.lerp(trim, 0.25); } });
      const n2 = Math.max(9, Math.round(13 * detail.value)), sole = boot.clone().multiplyScalar(0.42), prof = [[-0.082, 0.022, 0.05], [-0.068, 0.039, 0.082], [-0.03, 0.043, 0.1], [0.015, 0.0425, 0.098], [0.055, 0.046, 0.076], [0.1, 0.0495, 0.06], [0.135, 0.044, 0.05], [0.158, 0.029, 0.04], [0.168, 0.01, 0.026]];
      const ids = b.sheet(prof.length, n2 + 3, true, (r, i) => { const [z, hw, h] = prof[r]; let x: number, y: number, col = boot; if (i < n2) { const a = (i / (n2 - 1)) * Math.PI; x = Math.cos(a) * hw; y = 0.017 + Math.max(0, Math.sin(a)) ** 0.75 * (h - 0.017); if (i === 0 || i === n2 - 1) col = sole; } else { x = -hw * [1.05, 0, -1.05][i - n2]; y = 0; col = sole; } return { x: X * 0.094 + x + s * 0.006 * smooth(0, 0.16, z), y, z: z - 0.002, c: tmp.copy(col).multiplyScalar(0.86 + 0.2 * smooth(0, 0.09, y)).clone(), w: [[N[foot], 1]] }; }, LEATHER);
      b.cap(ids[0], { x: X * 0.094, y: 0.026, z: -0.088, c: boot, w: [[N[foot], 1]] }, LEATHER); b.cap(ids[prof.length - 1], { x: X * 0.094 + s * 0.006, y: 0.014, z: 0.172, c: boot, w: [[N[foot], 1]] }, LEATHER, true);
    }
    /* Trunk */
    const vest = cut === "waistcoat", knit = cut === "jumper", hem = long ? 1.0 : knit ? 0.925 : 0.945, puff = knit ? 1.06 : cut === "raincoat" ? 1.09 : cut === "smock" ? 1.05 : 1;
    const trunk: [number, number, number, number][] = [[1.458, 0.0655, 0.0665, -0.016], [1.444, 0.074, 0.069, -0.018], [1.428, 0.1, 0.075, -0.02], [1.412, 0.136, 0.082, -0.021], [1.388, 0.17, 0.09, -0.02], [1.345, 0.187, 0.103, -0.015], [1.29, 0.176, 0.116, -0.01], [1.24, 0.172, 0.119, -0.008], [1.18, 0.162, 0.115, -0.007], [1.12, 0.152, 0.109, -0.005], [1.065, 0.15, 0.107, -0.003], [1.01, 0.158, 0.112, -0.001], [hem + 0.022, 0.166, 0.118, 0], [hem, knit ? 0.156 : 0.168, knit ? 0.111 : 0.119, 0]];
    b.loft(trunk.map(([y, rx, rz, z]): Ring => ({ y, z, rx: rx * w * puff, rz: rz * (0.55 + w * 0.45) * puff, w: y > 1.4 ? mixW("chest", "neck", 0.3 * smooth(1.4, 1.45, y)) : y > 1.2 ? [[N.chest, 1]] : y > 1.07 ? mixW("chest", "spine", smooth(1.2, 1.08, y)) : mixW("spine", "hips", smooth(1.07, 0.96, y)) })), top, CLOTH, { n: 30, square: 2.35, open: "both",
      shape: (r, a) => 1 + (knit ? 0.012 * Math.sin(a * 22) * (r > 11 ? 1 : 0.35) : 0.016 * Math.sin(a * 4 + r * 1.7) * smooth(6, 11, r)) + 0.03 * hump((a - 0.55) / 0.35) * hump((r - 6) / 2) + 0.03 * hump((a - Math.PI * 2 + 0.55) / 0.35) * hump((r - 6) / 2),
      tint: (r, a, q) => { const f = Math.cos(a), arm = Math.abs(Math.sin(a)); if (vest && !n.apron) { if (arm > 0.86 && r < 6) q.copy(shirt); } if (knit && r >= 8 - 3 && r <= 7) q.lerp(trim, r === 6 ? 0.85 : 0.25); if (knit && r > 11) q.multiplyScalar(0.84 + 0.12 * Math.sin(a * 22)); q.multiplyScalar(1 - 0.2 * smooth(0.8, 1, arm) * smooth(3, 7, r) + 0.03 * Math.sin(a * 4 + r * 1.7)); void f; } });
    if (long) {
      const len = cut === "smock" ? 0.68 : cut === "raincoat" ? 0.6 : 0.56, rows = 8;
      b.loft(Array.from({ length: rows }, (_, i): Ring => { const t = i / (rows - 1), y = 1.03 - (1.03 - len) * t; return { y, rx: (0.162 + 0.052 * t) * w * puff, rz: (0.114 + 0.056 * t) * (0.55 + w * 0.45) * puff, z: 0.002, w: [[N.hips, 1]] }; }), top, CLOTH, { n: 32, square: 2.2, open: "both", shape: (r, a) => (1 + 0.05 * (r / rows) * Math.sin(a * 7 + 0.6)) * (cut !== "smock" && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.12 ? 1 - 0.05 * (r / rows) : 1), tint: (r, a, q) => { q.multiplyScalar(0.95 + 0.11 * Math.sin(a * 7 + 0.6) * (r / rows)); if (r === rows - 1) q.lerp(trim, cut === "smock" ? 0.8 : 0.35); if (cut !== "smock" && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.13) q.multiplyScalar(0.72); },
        pull: (r, a) => { const t = r / (rows - 1), side = Math.sin(a), front = Math.cos(a), g = t * (0.34 + 0.22 * Math.abs(front)); return [[N.hips, 1 - t * 0.95], [N.skirt, t * 0.95 - g], [side > 0 ? N.legL : N.legR, g * smooth(0.02, 0.45, Math.abs(side))], [N.skirt, g * (1 - smooth(0.02, 0.45, Math.abs(side)))]]; } });
      on("spine", () => { if (cut !== "smock") { k.cyl(0.158 * w * puff, 0.156 * w * puff, 0.034, mix(c.top, "#1a1410", 0.45), { ...S, y: 1.045, z: -0.003, sz: 0.725, n: 24 }); k.box(0.04, 0.042, 0.012, "#c9a14a", { ...S, y: 1.041, z: 0.112 * (0.55 + w * 0.45) * puff }); } });
    } else on("hips", () => { if (!knit) k.cyl(0.152 * w, 0.151 * w, 0.03, "#33251b", { ...S, y: 0.985, z: 0, sz: 0.73, n: 22 }); });
    /* Sleeves, and hands with fingers */
    const slim = knit ? 1.1 : cut === "raincoat" ? 1.12 : 1, sleeve = vest ? shirt : top;
    for (const s of [1, -1] as const) {
      const arm: Bone = s > 0 ? "armL" : "armR", fore: Bone = s > 0 ? "foreL" : "foreR", hand: Bone = s > 0 ? "handL" : "handR", hanging: Pull = [[N[hand], 1]];
      const rows: [number, number, number, number, number][] = [[1.405, 0.135, -0.02, 0.03, 0.05], [1.392, 0.15, -0.019, 0.047, 0.061], [1.358, 0.1645, -0.015, 0.0525, 0.0635], [1.31, 0.175, -0.013, 0.0525, 0.061], [1.24, 0.186, -0.014, 0.0515, 0.057], [1.165, 0.195, -0.015, 0.048, 0.0525], [1.125, 0.2, -0.0175, 0.0475, 0.0525], [1.098, 0.203, -0.018, 0.0485, 0.053], [1.07, 0.205, -0.016, 0.0475, 0.0515], [1.02, 0.208, -0.01, 0.0455, 0.05], [0.96, 0.211, -0.004, 0.041, 0.045], [0.908, 0.213, 0.002, 0.0375, 0.0415], [0.89, 0.213, 0.003, 0.0385, 0.043], [0.872, 0.214, 0.004, 0.037, 0.0415]];
      b.loft(rows.map(([y, x, z, rx, rz], i): Ring => ({ x: s * x * w, y, z, rx: rx * slim * (0.6 + 0.4 * w), rz: rz * slim * (0.6 + 0.4 * w), c: i >= 11 && !vest ? sleeve.clone().lerp(trim, i === 11 ? 0.2 : 0.75) : undefined, w: i < 2 ? mixW("chest", arm, 0.35 + i * 0.4) : mixW(arm, fore, smooth(1.15, 1.04, y)) })), sleeve, CLOTH, { n: 14, open: "bottom", shape: (r, a) => 1 + 0.035 * Math.sin(a * 2 + r * 2.3) * (r > 4 && r < 10 ? 1.5 : 0.5), tint: (r, a, q) => { q.multiplyScalar(0.95 + 0.09 * Math.sin(a * 2 + r * 2.3) - (Math.sin(a) * s < -0.4 ? 0.13 : 0)); } });
      const px = s * 0.2145 * w, pink = tone.clone().lerp(new THREE.Color("#d9715c"), n.ghost ? 0 : 0.22), nail = tone.clone().lerp(new THREE.Color("#ffe9dc"), 0.4);
      b.loft([[0.885, 0.019, 0.0255, 0.003], [0.862, 0.0185, 0.026, 0.006], [0.838, 0.0185, 0.034, 0.01], [0.808, 0.0175, 0.0385, 0.012], [0.782, 0.0145, 0.037, 0.012]].map(([y, rx, rz, z]): Ring => ({ x: px, y, z, rx, rz, w: mixW(hand, fore, smooth(0.86, 0.885, y) * 0.6) })), tone, SKIN, { n: 12, square: 2.4, tint: (r, a, q) => { if (Math.sin(a) * s < -0.2) q.lerp(pink, 0.5); void r; } });
      for (const [i, [z, len, r]] of ([[0.039, 0.064, 0.0088], [0.0205, 0.074, 0.0092], [0.002, 0.07, 0.0088], [-0.0155, 0.054, 0.0078]] as const).entries()) { const y0 = 0.79 - (i === 3 ? -0.006 : 0); b.strand([[px, y0, z], [px + s * 0.003, y0 - len * 0.4, z + (0.012 - i * 0.004) * 0.35], [px - s * 0.002, y0 - len * 0.75, z + (0.012 - i * 0.004) * 0.5], [px - s * 0.012, y0 - len, z + (0.012 - i * 0.004) * 0.55]], (t) => r * (1.05 - 0.28 * t + 0.1 * hump((t - 0.45) / 0.12)), (t, q) => { q.copy(tone).lerp(pink, t > 0.8 ? 0.35 : hump((t - 0.45) / 0.1) * 0.35); if (t > 0.93) q.lerp(nail, 0.4); }, () => hanging, SKIN, { n: 6, steps: 7 }); }
      b.strand([[px - s * 0.002, 0.842, 0.032], [px - s * 0.008, 0.818, 0.054], [px - s * 0.012, 0.79, 0.066], [px - s * 0.014, 0.768, 0.069]], (t) => 0.0118 * (1.05 - 0.36 * t), (t, q) => { q.copy(tone).lerp(pink, t * 0.35); }, () => hanging, SKIN, { n: 7, steps: 6 });
    }
    /* What makes each outfit itself */
    const F = (y: number) => (y > 1.36 ? 0.075 : y > 1.3 ? 0.098 : y > 1.2 ? 0.108 : 0.103) * (0.55 + w * 0.45) * puff;
    on("chest", () => {
      if (cut === "coat" || cut === "jacket" || cut === "raincoat") {
        k.cut([[-0.03, 0.0], [0.03, 0.0], [0.05, 0.135], [0, 0.15], [-0.05, 0.135]], 0.012, "#ece3d0", { ...S, y: 1.262, z: 0.122 * (0.55 + w * 0.45) * puff, rx: -0.34 });
        for (const s of [-1, 1]) { k.cut([[0, -0.11], [0.012, -0.112], [0.06, 0.03], [0.074, 0.085], [0.03, 0.1], [0.012, 0.02]], 0.014, mix(mix(c.top, c.trim, 0.16), "#000000", 0.12), { ...S, x: s * 0.012, y: 1.3, z: F(1.29) + 0.016, rx: -0.3, sx: s }); k.box(0.07, 0.008, 0.012, mix(c.top, "#000000", 0.35), { ...S, x: s * 0.09 * w, y: 1.115, z: F(1.12) - 0.012, ry: s * 0.45 }); }
        for (let i = 0; i < 4; i++) for (const s of cut === "coat" ? [-1, 1] : [1]) k.ball(0.0105, c.trim, { ...S, x: s * (cut === "coat" ? 0.04 : 0.008), y: 1.21 - i * 0.05, z: F(1.2 - i * 0.05) + 0.002, sz: 0.55, n: 8 });
      }
      if (vest) { if (!n.apron) { k.cut([[-0.034, 0], [0.034, 0], [0.05, 0.12], [0, 0.14], [-0.05, 0.12]], 0.012, "#ece3d0", { ...S, y: 1.255, z: 0.101 * (0.55 + w * 0.45), rx: -0.34 }); k.cut([[-0.012, 0], [0.012, 0], [0.02, -0.1], [0, -0.13], [-0.02, -0.1]], 0.01, d.accent, { ...S, y: 1.385, z: 0.094 * (0.55 + w * 0.45), rx: -0.3 }); for (let i = 0; i < 4; i++) k.ball(0.0085, c.trim, { ...S, y: 1.225 - i * 0.045, z: F(1.2) + 0.006, sz: 0.55, n: 8 }); } k.pipe([[0.01, 1.13, 0.108], [0.05, 1.105, 0.112], [0.09, 1.125, 0.095]], 0.0028, "#e0b04e", { ...S, n: 5 }); }
      if (cut === "smock" || knit) k.ring(0.066, knit ? 0.0165 : 0.012, knit ? c.top : c.trim, { ...S, y: 1.438, z: -0.018, rx: Math.PI / 2 + 0.18, sy: 0.92, n: 20 }); else k.ring(0.07, 0.0155, mix(c.top, c.trim, 0.15), { ...S, y: 1.436, z: -0.018, rx: Math.PI / 2 + 0.28, sy: 0.9, n: 20 });
      if (d.extra === 2) { k.ring(0.072, 0.0265, d.accent, { ...S, y: 1.448, z: -0.012, rx: Math.PI / 2 + 0.14, sy: 0.95, n: 20 }); k.ring(0.076, 0.022, mix(d.accent, "#ffffff", 0.12), { ...S, y: 1.42, z: -0.008, rx: Math.PI / 2 + 0.26, sy: 0.95, n: 20 }); }
      if (d.extra === 3) { for (const z of [0.108, -0.115]) k.pipe([[0.095, 1.415, z * 0.45], [0.03, 1.3, z * 1.04], [-0.07 * w, 1.16, z * 1.02], [-0.165 * w, 1.0, z * 0.5]], 0.009, "#6b4a30", { ...S, n: 6 }); }
      if (n.apron) k.cut([[-0.082 * w, 0], [0.082 * w, 0], [0.068 * w, 0.22], [-0.068 * w, 0.22]], 0.014, n.apron, { ...S, y: 1.1, z: F(1.2) + 0.008, rx: -0.03 });
    });
    if (d.extra === 2) b.strand([[0.03, 1.435, 0.066], [0.042, 1.36, 0.112], [0.045, 1.26, 0.128], [0.04, 1.15, 0.124]], (t) => 0.024 + t * 0.006, (t, q) => { q.set(d.accent).multiplyScalar(0.86 + 0.14 * Math.sin(t * 60)); }, (t) => [[N.chest, 1 - t * 0.5], [N.skirt, t * 0.5]], CLOTH, { n: 7, flat: 0.32, steps: 8 });
    if (d.extra === 3) on("hips", () => { k.box(0.055, 0.15, 0.17, "#7b5637", { ...S, x: -0.196 * w, y: 0.86, b: 0.018 }); k.box(0.06, 0.07, 0.176, d.accent, { ...S, x: -0.197 * w, y: 0.945, b: 0.014 }); k.box(0.01, 0.024, 0.02, "#d9b26a", { ...S, x: -0.23 * w, y: 0.935 }); });
    if (n.apron) b.sheet(7, 9, false, (r, i) => { const t = r / 6, u = (i / 8 - 0.5) * 2; return { x: u * (0.125 + 0.028 * t) * w, y: 1.115 - 0.44 * t, z: (0.128 + 0.055 * t) * (0.55 + w * 0.45) * (1 - 0.3 * u * u) + 0.006 * Math.sin(u * 6) * t, c: tmp.set(n.apron!).multiplyScalar(0.93 + 0.07 * Math.sin(u * 6)).clone(), w: [[N.hips, 1 - t * 0.9], [N.skirt, t * 0.55], [u > 0 ? N.legL : N.legR, t * 0.35]] }; }, CLOTH);
    if (n.shawl) b.loft([[1.45, 0.075, 0.068], [1.425, 0.112, 0.092], [1.385, 0.17, 0.118], [1.32, 0.212, 0.138], [1.25, 0.236, 0.152], [1.2, 0.244, 0.158]].map(([y, rx, rz], i): Ring => ({ y, z: -0.012, rx: rx * w, rz, w: [[N.chest, 1 - i * 0.05], [N.skirt, i * 0.05]] })), new THREE.Color(n.shawl), CLOTH, { n: 26, open: "both", shape: (r, a) => 1 + 0.04 * Math.sin(a * 8) * (r / 5), tint: (r, a, q) => { q.multiplyScalar(0.9 + 0.12 * Math.sin(a * 8)); if (r === 5) q.lerp(trim, 0.6); } });
  }

  play(id: Anim, len = 1.6) { this.gesture = { id, t: 0, len }; this.fidget = null; }
  say(seconds: number) { this.talking = seconds; }
  /** A shove, felt by every loose joint. */
  jolt(power: number) { for (const b of SPRUNG) if (!b.startsWith("leg") && !b.startsWith("shin") && !b.startsWith("foot")) { this.vel[b].x += (Math.random() - 0.5) * power * 14; this.vel[b].z += (Math.random() - 0.5) * power * 14; } this.squashV -= power * 1.6; }
  /** Hair that glows, for as long as the potion lasts. */
  shine(color: string | null) { if (this.halo) { this.object.remove(this.halo); this.halo.geometry.dispose(); (this.halo.material as THREE.Material).dispose(); this.halo = null; } if (color) { this.halo = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.38, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); this.object.add(this.halo); } }

  update(dt: number) {
    const p = this.object.position, P = this.pose; dt = Math.max(0, Math.min(dt || 0, 0.06)); this.clock += dt; const now = this.clock;
    /* How we are really moving: the joints feel changes of speed and direction. */
    let kick = 0, side = 0;
    if (!Number.isNaN(this.last.x) && dt > 0) {
      const vx = (p.x - this.last.x) / dt, vz = (p.z - this.last.z) / dt, real = Math.hypot(vx, vz), k = Math.min(1, dt * 12), ry = this.object.rotation.y;
      if (real < 14) { const ox = this.going.x, oz = this.going.z; this.going.x += (vx - ox) * k; this.going.z += (vz - oz) * k; const ax = this.going.x - ox, az = this.going.z - oz; kick = ax * Math.sin(ry) + az * Math.cos(ry); side = ax * Math.cos(ry) - az * Math.sin(ry); }
      this.speed = Math.hypot(this.going.x, this.going.z);
      if (!Number.isNaN(this.heading)) { const d = Math.atan2(Math.sin(ry - this.heading), Math.cos(ry - this.heading)) / dt; this.turning += (Math.max(-9, Math.min(9, d)) - this.turning) * k; } this.heading = ry;
    }
    this.last.copy(p);
    const moving = this.anim === "walk" || this.anim === "run" || this.anim === "sneak" || (this.anim === "carry" && this.speed > 0.4), run = this.anim === "run";
    // The stride follows real ground speed, so feet do not skate.
    this.phase += dt * (moving ? (this.anim === "sneak" ? Math.max(2.5, this.speed * 3) : Math.max(5.5, Math.min(13.5, this.speed * 2.55))) : 1.5);
    this.talking = Math.max(0, this.talking - dt);
    const t = this.phase, s = Math.sin(t), c2 = Math.cos(t); for (const b of BONES) P[b].set(0, 0, 0);
    let sink = 0, hop = 0, plant = true;
    const arms = (lx: number, lz: number, le: number, rx: number, rz: number, re: number) => { P.armL.set(lx, 0, lz); P.foreL.set(le, 0, 0); P.armR.set(rx, 0, -rz); P.foreR.set(re, 0, 0); };
    const legs = (la: number, lb: number, ra: number, rb: number) => { P.legL.x = la; P.shinL.x = lb; P.footL.x = -(la + lb) * 0.75; P.legR.x = ra; P.shinR.x = rb; P.footR.x = -(ra + rb) * 0.75; };
    const act0 = this.gesture?.id ?? this.anim;
    if (this.anim === "sneak") {
      // On tiptoe, knees to the chin, like a burglar in a cartoon.
      const u = Math.max(0, s), v = Math.max(0, -s); legs(-0.35 - u * 1.15, 0.7 + u * 1.1, -0.35 - v * 1.15, 0.7 + v * 1.1); arms(-1.0 - v * 0.35, 0.22, -1.7, -1.0 - u * 0.35, 0.22, -1.7); P.handL.x = P.handR.x = 1.1; P.spine.x = 0.3; P.chest.set(0.25, s * 0.12, 0); P.head.x = -0.4; P.head.y = Math.sin(now * 1.7) * 0.5;
    } else if (moving) {
      const g = run ? 1 : 0.66, up = run ? 1.18 : 0.72;
      // Knees too high, hips from side to side, and the arms are only along for the ride.
      legs(-0.42 * g - s * up, Math.max(0.12, 0.5 * g + Math.max(-0.25, Math.sin(t + 0.5)) * 1.35 * g), -0.42 * g + s * up, Math.max(0.12, 0.5 * g + Math.max(-0.25, -Math.sin(t + 0.5)) * 1.35 * g));
      if (this.anim === "carry") arms(-1.05 + s * 0.06, -0.1, -0.75, -1.05 - s * 0.06, -0.1, -0.75);
      else if (run) { const v = Math.sin(t * 2 + 0.4), z = Math.sin(t * 0.5); arms(0.25 + s * 1.25, 1.25 + v * 0.62 + z * 0.25, -0.5 - Math.max(0, c2) * 1.1, 0.25 - s * 1.25, 1.25 - v * 0.62 - z * 0.25, -0.5 - Math.max(0, -c2) * 1.1); P.foreL.z = -0.35 - v * 0.7; P.foreR.z = 0.35 - v * 0.7; P.handL.set(c2 * 1.1, 0, -v * 1.1); P.handR.set(-c2 * 1.1, 0, -v * 1.1); }
      else { arms(s * 0.85, 0.34 + c2 * 0.12, -0.3 - Math.max(0, -s) * 0.4, -s * 0.72, 0.2 - c2 * 0.05, -0.3 - Math.max(0, s) * 0.4); P.handL.x = c2 * 0.4; P.handR.x = -c2 * 0.4; }
      P.hips.set(run ? -0.1 : -0.04, s * 0.32 * g, c2 * 0.24 * g); P.spine.set(run ? -0.12 : 0.03, -s * 0.2 * g, -c2 * 0.26 * g); P.chest.set((run ? -0.08 : 0.06) + Math.abs(s) * 0.12 * g, -s * 0.38 * g, -c2 * 0.16 * g); P.neck.x = 0.1 * g; P.head.set((run ? 0.2 : 0.02) + Math.sin(t * 2) * 0.24 * g, s * 0.2 * g, c2 * 0.3 * g); P.skirt.x = 0.28 * g + Math.abs(s) * 0.15; P.hair.x = -0.3 * g; hop = run ? Math.max(0, Math.sin(t * 2 + 0.6)) * 0.1 : Math.max(0, Math.sin(t * 2 + 0.6)) * 0.025;
    } else {
      const sway = Math.sin(now * 0.8); legs(-0.035, 0.07, -0.035 + 0.02 * sway, 0.07); P.legL.z = 0.035; P.legR.z = -0.035; P.hips.set(0, sway * 0.03, sway * 0.035); P.spine.set(0.02 + Math.sin(t) * 0.02, 0, -sway * 0.03); P.chest.set(Math.sin(t) * 0.022, 0, -sway * 0.02); P.head.set(Math.sin(t * 0.61) * 0.035, Math.sin(now * 0.43) * 0.2, sway * 0.03);
      arms(0.03 + Math.sin(t) * 0.03, 0.1, -0.24, 0.03 + Math.sin(t + 0.6) * 0.03, 0.1, -0.24); P.handL.x = P.handR.x = -0.1;
    }
    this.idleBusiness(dt, act0 === "idle" && !moving && this.talking <= 0, legs, arms);
    const g = this.gesture; if (g && (g.t += dt) > g.len) this.gesture = null;
    const q = g ? Math.min(1, Math.min(g.t, g.len - g.t) * 6) : 1, act = g?.id ?? this.anim, w = now * 7.5;
    switch (act) {
      case "use": arms(-1.2 + Math.sin(w) * 0.22, -0.06, -0.55 - Math.sin(w) * 0.2, -1.2 - Math.sin(w) * 0.22, -0.06, -0.55 + Math.sin(w) * 0.2); P.spine.x = 0.16; P.chest.x = 0.12; P.head.x = 0.16; P.handL.x = Math.sin(w * 1.3) * 0.5; P.handR.x = -Math.sin(w * 1.3) * 0.5; break;
      case "carry": if (!moving) arms(-1.05, -0.1, -0.75, -1.05, -0.1, -0.75); P.spine.x -= 0.1; break;
      case "crank": { const u = w * 0.8; arms(-1.15 + Math.sin(u) * 0.5, -0.08, -0.6 - Math.cos(u) * 0.4, -1.15 + Math.sin(u + 0.6) * 0.5, -0.08, -0.6); P.spine.x = 0.22 + Math.sin(u) * 0.2; P.chest.x = 0.12 + Math.sin(u) * 0.1; P.hips.z = Math.sin(u) * 0.12; P.head.z = Math.cos(u) * 0.15; legs(-0.3, 0.55, -0.1, 0.3); break; }
      case "sit": legs(-1.5, 1.48, -1.5, 1.48); plant = false; sink = 0.42; arms(-0.62, 0.04, -0.75, -0.62, 0.04, -0.75); P.spine.x = 0.06 + Math.sin(now) * 0.03; break;
      case "drive": legs(-1.35, 1.0, -1.35, 1.0); plant = false; sink = 0.46; { const u = Math.sin(now * 1.3) * 0.25; arms(-1.25 - u, -0.05, -0.45, -1.25 + u, -0.05, -0.45); P.chest.z = u * 0.3; P.head.z = Math.sin(now * 9) * 0.03; } break;
      case "crouch": case "brace": legs(-1.45, 2.05, -1.2, 1.85); P.spine.x = 0.35; P.chest.x = 0.22; arms(-1.35 + (act === "brace" ? Math.sin(w * 3) * 0.05 : 0), 0.12, -0.7, -1.35, 0.12, -0.7); P.head.x = -0.4; if (act === "brace") { P.chest.z = Math.sin(w * 3.1) * 0.05; P.head.z = Math.sin(w * 2.7) * 0.08; } break;
      case "wave": P.armR.set(-0.25 * q, 0, -2.5 * q); P.foreR.set(0, 0, Math.sin(w * 1.5) * 0.75 * q); P.handR.z = Math.sin(w * 1.5 - 0.9) * 0.9 * q; P.chest.z = 0.1 * q + Math.sin(w * 1.5) * 0.05; P.head.z = -0.14 * q; P.hips.z = -0.07 * q; break;
      case "point": P.armR.set(-1.52 * q, 0.15, -0.05); P.foreR.set(-0.05, 0, 0); P.handR.set(-0.1, 0, 0); P.chest.y = 0.2 * q; P.armL.set(0.3 * q, 0, 0.5 * q); P.foreL.x = -1.6 * q; break;
      case "cheer": { const u = Math.abs(Math.sin(w * 0.85)); arms(-0.2, (2.55 + Math.sin(w * 1.7) * 0.3) * q, -0.3, -0.2, (2.55 - Math.sin(w * 1.7) * 0.3) * q, -0.3); P.handL.z = Math.sin(w * 2) * 0.8; P.handR.z = Math.sin(w * 2 + 1) * 0.8; hop = u * 0.2 * q; legs(-0.5 * u * q, 0.9 * u * q, -0.2 * u * q, 0.55 * u * q); P.head.x = -0.25 * q; P.hips.z = Math.sin(w * 0.85) * 0.14 * q; break; }
      case "shrug": arms(-0.4 * q, 0.62 * q, -1.5 * q, -0.4 * q, 0.62 * q, -1.5 * q); P.handL.set(0, 0, 1.2 * q); P.handR.set(0, 0, -1.2 * q); P.head.set(0, 0, 0.3 * q); P.neck.x = -0.12 * q; P.spine.x = -0.08; break;
      case "dance": { const d = Math.sin(w * 0.62), e = Math.cos(w * 0.62), h = Math.sin(w * 1.24); arms(-1.0 + e * 0.8, 0.7 + d * 0.55, -1.0, -1.0 - e * 0.8, 0.7 - d * 0.55, -1.0); P.handL.x = h * 0.9; P.handR.x = -h * 0.9; P.hips.set(0, d * 0.55, d * 0.28); P.spine.z = -d * 0.24; P.chest.set(h * 0.1, -d * 0.4, -d * 0.2); P.head.set(Math.abs(h) * 0.24, 0, d * 0.28); legs(-Math.max(0, d) * 0.95 - 0.12, Math.max(0, d) * 1.35 + 0.25, -Math.max(0, -d) * 0.95 - 0.12, Math.max(0, -d) * 1.35 + 0.25); hop = Math.abs(d) * 0.035; break; }
      case "fall": arms(-2.4 + Math.sin(w * 2) * 0.8, 0.9, -0.4 + Math.sin(w * 2.6) * 0.5, -2.4 - Math.sin(w * 2) * 0.8, 0.9, -0.4 - Math.sin(w * 2.6) * 0.5); legs(Math.sin(w * 2) * 0.95 - 0.3, 0.9, -Math.sin(w * 2) * 0.95 - 0.3, 0.9); plant = false; P.head.z = Math.sin(w * 3) * 0.2; break;
      case "swim": case "float": { const u = now * (act === "swim" ? 3.2 : 1.3); arms(-1.2 + Math.sin(u) * 0.9, 0.7 + Math.cos(u) * 0.5, -0.5, -1.2 + Math.sin(u) * 0.9, 0.7 + Math.cos(u) * 0.5, -0.5); legs(-0.2 + Math.sin(u * 1.6) * 0.45, 0.5, -0.2 - Math.sin(u * 1.6) * 0.45, 0.5); plant = false; hop = 0.12 + Math.sin(u * 0.7) * 0.07; P.spine.x = act === "swim" ? 0.35 : 0.05; P.head.x = -0.2; P.hips.z = Math.sin(u * 0.5) * 0.14; break; }
    }
    if (this.talking > 0) { P.head.x += Math.sin(now * 8.1) * 0.06; P.head.y += Math.sin(now * 2.3) * 0.14; P.head.z += Math.sin(now * 4.3) * 0.07; if (act === "idle" || act === "talk") { P.armR.x -= 0.5 + Math.sin(now * 4.1) * 0.4; P.foreR.x -= 0.8 + Math.sin(now * 5.3) * 0.45; P.handR.z = -0.4 + Math.sin(now * 6.1) * 0.5; P.armL.x -= 0.2 + Math.sin(now * 3.3) * 0.2; P.foreL.x -= 0.4 + Math.sin(now * 3.9) * 0.3; P.chest.y += Math.sin(now * 2.1) * 0.08; } }
    this.expression(dt, now);
    const f = this.face; if (f === "worried" || f === "sad" || f === "shy") { P.head.x += 0.13; P.neck.x += 0.05; }
    /* Speeding up leaves the top half behind; stopping throws it forward; turning swings the arms out. */
    const V = this.vel, sh = Math.max(-1.6, Math.min(1.6, kick)), sd = Math.max(-1.6, Math.min(1.6, side)), spin = this.turning;
    V.spine.x -= sh * 1.5; V.chest.x -= sh * 1.9; V.head.x -= sh * 2.8; V.armL.x += sh * 5.2; V.armR.x += sh * 5.2; V.foreL.x -= Math.abs(sh) * 2.4; V.foreR.x -= Math.abs(sh) * 2.4; V.chest.z += sd * 1.5; V.head.z += sd * 2.1; V.hair.x += sh * 4; V.skirt.x += sh * 3.2;
    P.armL.z += Math.abs(spin) * 0.075; P.armR.z -= Math.abs(spin) * 0.075; P.chest.y -= spin * 0.035; P.head.y += spin * 0.04; P.chest.z -= spin * 0.018; P.hair.z += spin * 0.05;
    /* Every joint is a small spring. */
    const steps = Math.max(1, Math.ceil(dt / 0.012)), h = dt / steps;
    for (const b of SPRUNG) { const r = this.bones[b].rotation, v = V[b], a = P[b], [k, l] = HANG[b]!; for (let i = 0; i < steps; i++) { v.x += ((a.x - r.x) * k - v.x * l) * h; v.y += ((a.y - r.y) * k - v.y * l) * h; v.z += ((a.z - r.z) * k - v.z * l) * h; r.x += v.x * h; r.y += v.y * h; r.z += v.z * h; } if (!(Math.abs(r.x) + Math.abs(r.y) + Math.abs(r.z) < 11)) { r.set(a.x, a.y, a.z); v.set(0, 0, 0); } /* whatever happened there, begin again */ }
    this.bones.shinL.rotation.x = Math.max(0.01, this.bones.shinL.rotation.x); this.bones.shinR.rotation.x = Math.max(0.01, this.bones.shinR.rotation.x);
    /* Stand on whichever foot is lowest. */
    const reach = (a: Bone, k: Bone, ft: Bone) => { const u = this.bones[a].rotation.x + this.bones.hips.rotation.x, v = u + this.bones[k].rotation.x, tilt = v + this.bones[ft].rotation.x; return Math.cos(u) * L1 + Math.cos(v) * L2 + SOLE * Math.cos(tilt) + Math.max(0, Math.sin(tilt)) * 0.14 + Math.max(0, -Math.sin(tilt)) * 0.06; };
    const down = plant ? Math.max(reach("legL", "shinL", "footL"), reach("legR", "shinR", "footR")) - HIP : -sink; this.drop += (down - this.drop) * Math.min(1, dt * (moving ? 40 : 18));
    const wantSquash = moving ? (Math.abs(c2) - 0.5) * (run ? 0.1 : 0.05) : Math.sin(t) * 0.004; this.squashV += ((wantSquash - this.squash) * 260 - this.squashV * 15) * dt; this.squash += this.squashV * dt; const sq = Math.max(-0.12, Math.min(0.12, this.squash));
    this.bones.root.position.y = this.drop + hop; this.bones.hips.scale.set(1 - sq * 0.5, 1 + sq, 1 - sq * 0.5);
    this.shadow.position.y = 0.02 - p.y / this.object.scale.x; this.shadow.scale.setScalar(1 - Math.min(0.5, hop * 1.6));
    if (this.halo) { this.bones.head.getWorldPosition(this.halo.position); this.object.worldToLocal(this.halo.position); this.halo.position.y += 0.15; this.halo.scale.setScalar(1.1 + Math.sin(now * 5) * 0.08); }
  }
  private idleBusiness(dt: number, free: boolean, legs: (a: number, b: number, c: number, d: number) => void, arms: (a: number, b: number, c: number, d: number, e: number, f: number) => void) {
    if (!free) { this.fidget = null; this.boredom = 3 + Math.random() * 5; return; }
    if (!this.fidget) { this.boredom -= dt; if (this.boredom < 0) { this.fidget = { id: FIDGETS[Math.floor(Math.random() * FIDGETS.length)], t: 0, len: 2.4 + Math.random() * 1.4, side: Math.random() < 0.5 ? 1 : -1 }; this.boredom = 4 + Math.random() * 8; } return; }
    const f = this.fidget, P = this.pose; if ((f.t += dt) > f.len) { this.fidget = null; return; }
    const q = Math.min(1, Math.min(f.t, f.len - f.t) * 4), t = f.t, A = f.side > 0 ? "L" : "R", Z = f.side > 0 ? "R" : "L", s = f.side;
    switch (f.id) {
      case "stretch": arms(-2.9 * q, 0.25 * q, -0.3, -2.9 * q, 0.25 * q, -0.3); P.spine.set(-0.22 * q, 0, Math.sin(t * 2.4) * 0.28 * q); P.head.x = -0.3 * q; break;
      case "hands": arms(-1.15 * q, -0.12, -1.0 * q, -1.15 * q, -0.12, -1.0 * q); P.handL.set(Math.sin(t * 9) * 0.6 * q, Math.sin(t * 5) * q, 0); P.handR.set(-Math.sin(t * 9) * 0.6 * q, Math.sin(t * 5) * q, 0); P.head.x = 0.42 * q; break;
      case "teapot": P[`arm${A}`].set(-0.1, 0, s * 1.1 * q); P[`fore${A}`].set(0, 0, -s * 2.05 * q); P[`arm${Z}`].set(-0.3 * q, 0, -s * 1.5 * q); P[`fore${Z}`].set(0, 0, -s * 0.8 * q); P[`hand${Z}`].z = -s * 1.1 * q; P.spine.z = -s * 0.32 * smooth(0.8, 1.5, t) * q; P.head.z = -s * 0.2 * q; break;
      case "wobble": P.hips.z = Math.sin(t * 11) * 0.16 * q; P.spine.z = -Math.sin(t * 11 - 0.7) * 0.22 * q; P.chest.z = Math.sin(t * 11 - 1.4) * 0.2 * q; P.head.z = -Math.sin(t * 11 - 2.1) * 0.3 * q; arms(0.1, 0.3 + Math.sin(t * 11) * 0.3 * q, -0.3, 0.1, 0.3 - Math.sin(t * 11) * 0.3 * q, -0.3); break;
      case "scratch": P[`arm${A}`].set(-0.5 * q, 0, s * 2.35 * q); P[`fore${A}`].set(-0.5 * q, 0, s * 1.35 * q); P[`hand${A}`].x = Math.sin(t * 22) * 0.6 * q; P.head.set(0.1, 0, s * 0.24 * q); break;
      case "knees": { const u = Math.abs(Math.sin(t * 4)); legs(-1.25 * u * q, 1.7 * u * q, -0.05, 0.1); arms(0.2, 0.75 * q, -0.4, 0.2, 0.75 * q, -0.4); P.spine.z = 0.12 * u * q; break; }
      case "look": P.head.y = Math.sin(t * 2.6) * 0.95 * q; P.neck.y = Math.sin(t * 2.6) * 0.3 * q; P.spine.x = 0.12 * q; P[`arm${A}`].set(-1.5 * q, 0, s * 0.75 * q); P[`fore${A}`].set(-1.9 * q, 0, 0); break;
    }
  }
  private expression(dt: number, now: number) {
    const f = this.face, B = this.bones, talk = this.talking > 0; this.blinkAt -= dt; if (this.blinkAt < -0.12) this.blinkAt = 1.4 + Math.random() * 3.6;
    const lid = this.blinkAt < 0 ? 0.98 : { calm: 0.03, happy: 0.24, worried: 0.02, surprised: -0.24, shy: 0.34, sad: 0.34, cross: 0.2 }[f]; this.lid += (lid - this.lid) * Math.min(1, dt * 32); B.lidL.rotation.x = B.lidR.rotation.x = this.lid;
    if (now > this.glance.at) this.glance = { x: (Math.random() - 0.5) * (talk ? 0.2 : 0.5), y: (Math.random() - 0.5) * 0.2 + (f === "shy" || f === "sad" ? 0.2 : 0), at: now + 0.5 + Math.random() * 2.2 }; const e = Math.min(1, dt * 26); for (const b of [B.eyeL, B.eyeR]) { b.rotation.y += (this.glance.x - b.rotation.y) * e; b.rotation.x += (this.glance.y - b.rotation.x) * e; }
    const [up, tilt] = ({ calm: [0, 0], happy: [0.004, 0.02], worried: [0.005, 0.32], surprised: [0.0115, 0.05], shy: [0.003, 0.2], sad: [0.001, 0.36], cross: [-0.0055, -0.36] } as Record<Face, [number, number]>)[f], k = Math.min(1, dt * 14); for (const [b, s] of [["browL", 1], ["browR", -1]] as const) { const o = B[b]; o.position.y += (this.rest[b].y + up + (talk ? Math.sin(now * 5.1) * 0.0016 : 0) - o.position.y) * k; o.rotation.z += (-s * tilt - o.rotation.z) * k; }
    const jaw = talk ? 0.05 + Math.abs(Math.sin(now * 13.7) + Math.sin(now * 8.3)) * 0.085 : f === "surprised" ? 0.24 : f === "happy" ? 0.055 : 0; this.jaw += (jaw - this.jaw) * Math.min(1, dt * 26); B.jaw.rotation.x = this.jaw;
    const smile = { calm: 0.22, happy: 1, worried: -0.55, surprised: -0.15, shy: 0.35, sad: -0.8, cross: -0.55 }[f]; this.smile += (smile - this.smile) * Math.min(1, dt * 12); for (const [b, s] of [["smileL", 1], ["smileR", -1]] as const) B[b].position.set(this.rest[b].x + s * 0.0042 * Math.max(-0.3, this.smile), this.rest[b].y + 0.0064 * this.smile - this.jaw * 0.022, this.rest[b].z - 0.0026 * Math.max(0, this.smile));
  }
  /** Where to float a name or a speech bubble. */
  top(out = new THREE.Vector3()) { return out.copy(this.object.position).setY(this.object.position.y + this.height + 0.2 + Math.min(0, this.drop) * this.object.scale.x); }
  headAt(out = new THREE.Vector3()) { return this.bones.eyeL.getWorldPosition(out); }
  free() { this.shine(null); dispose(this.object); this.skeleton.dispose(); }
}
const A = new THREE.Color(), B = new THREE.Color();
export const mix = (a: string, b: string, t: number) => `#${A.set(a).lerp(B.set(b), t).getHexString()}`;
