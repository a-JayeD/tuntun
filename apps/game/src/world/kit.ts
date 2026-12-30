import * as THREE from "three";
import { type Quality, materials } from "./materials";

export type Layer = "solid" | "flat" | "glow" | "glass" | "wall" | "skin";
export interface At { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number; s?: number; sx?: number; sy?: number; sz?: number }
interface Opts extends At { l?: Layer; /** Darken towards the bottom, 0..1. */ g?: number; /** Colour variation, 0..1. */ j?: number; top?: string }
interface Bucket { p: number[]; n: number[]; c: number[]; i: number[]; b: number[] }

const tmpM = new THREE.Matrix4(), tmpV = new THREE.Vector3(), tmpN = new THREE.Vector3(), nm = new THREE.Matrix3(), tmpC = new THREE.Color(), tmpT = new THREE.Color();
const E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3();
export function matrixOf(a: At, out = new THREE.Matrix4()) {
  E.set(a.rx ?? 0, a.ry ?? 0, a.rz ?? 0, "YXZ");
  const s = a.s ?? 1;
  return out.compose(P.set(a.x ?? 0, a.y ?? 0, a.z ?? 0), Q.setFromEuler(E), S.set((a.sx ?? 1) * s, (a.sy ?? 1) * s, (a.sz ?? 1) * s));
}
const shapes = new Map<string, THREE.BufferGeometry>();
const shape = (key: string, make: () => THREE.BufferGeometry) => { let g = shapes.get(key); if (!g) shapes.set(key, (g = make())); return g; };

/** A box with its edges planed off, so every one catches the light. */
function chamfer(w: number, h: number, d: number, b: number) {
  const pos: number[] = [], idx: number[] = [];
  const X = w / 2, Y = h / 2, Z = d / 2, face = (...v: number[][]) => { const o = pos.length / 3; for (const q of v) pos.push(...q); idx.push(o, o + 1, o + 2); if (v.length === 4) idx.push(o, o + 2, o + 3); };
  const x = X - b, y = Y - b, z = Z - b;
  face([-x, -y, Z], [x, -y, Z], [x, y, Z], [-x, y, Z]); face([x, -y, -Z], [-x, -y, -Z], [-x, y, -Z], [x, y, -Z]);
  face([X, -y, z], [X, -y, -z], [X, y, -z], [X, y, z]); face([-X, -y, -z], [-X, -y, z], [-X, y, z], [-X, y, -z]);
  face([-x, Y, z], [x, Y, z], [x, Y, -z], [-x, Y, -z]); face([-x, -Y, -z], [x, -Y, -z], [x, -Y, z], [-x, -Y, z]);
  for (const s of [1, -1]) for (const t of [1, -1]) {
    const f = (a: number[], bb: number[], c: number[], dd: number[], flip: boolean) => (flip ? face(a, dd, c, bb) : face(a, bb, c, dd));
    f([s * x, t * Y, z], [s * X, t * y, z], [s * X, t * y, -z], [s * x, t * Y, -z], s * t < 0);
    f([-x, s * Y, t * z], [-x, s * y, t * Z], [x, s * y, t * Z], [x, s * Y, t * z], s * t < 0);
    f([s * X, -y, t * z], [s * X, y, t * z], [s * x, y, t * Z], [s * x, -y, t * Z], s * t < 0);
    for (const u of [1, -1]) { const v = [[s * X, t * y, u * z], [s * x, t * Y, u * z], [s * x, t * y, u * Z]]; if (s * t * u < 0) v.reverse(); face(...v); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/**
 * Builds models out of coloured primitives and bakes them into one mesh per material, so a whole furnished room is a
 * handful of draw calls. All randomness is seeded: a scene looks the same on every device and every visit.
 */
/** How finely round things are cut: 1 on fast machines, less on small ones. Set once, before building. */
export const detail = { value: 1 };
const seg = (n: number) => Math.max(5, Math.round(n * detail.value));

export class Kit {
  private buckets = new Map<Layer, Bucket>();
  private stack: THREE.Matrix4[] = [new THREE.Matrix4()];
  private seed: number;
  /** Which bone new shapes hang from, when building something that moves. */
  bone = 0;
  constructor(seed = 1) { this.seed = seed; }
  rand() { this.seed = (this.seed + 0x6d2b79f5) | 0; let t = Math.imul(this.seed ^ (this.seed >>> 15), 1 | this.seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  range(a: number, b: number) { return a + (b - a) * this.rand(); }
  pick<T>(xs: readonly T[]): T { return xs[Math.floor(this.rand() * xs.length)]; }
  /** Everything built inside `f` is placed relative to `a`. */
  at(a: At, f: () => void) { this.stack.push(this.stack[this.stack.length - 1].clone().multiply(matrixOf(a, tmpM))); f(); this.stack.pop(); return this; }

  add(g: THREE.BufferGeometry, color: string, o: Opts = {}) {
    const layer = o.l ?? "solid";
    let b = this.buckets.get(layer);
    if (!b) this.buckets.set(layer, (b = { p: [], n: [], c: [], i: [], b: [] }));
    const m = this.stack[this.stack.length - 1].clone().multiply(matrixOf(o, tmpM));
    nm.getNormalMatrix(m);
    const flip = m.determinant() < 0;
    const pos = g.getAttribute("position"), nor = g.getAttribute("normal"), base = b.p.length / 3;
    if (!g.boundingBox) g.computeBoundingBox();
    const { min, max } = g.boundingBox!, span = Math.max(1e-4, max.y - min.y);
    const j = (o.j ?? 0.06) * (this.rand() - 0.5) * 2, shade = o.g ?? (layer === "glow" || layer === "glass" ? 0 : 0.22);
    tmpC.set(color); if (o.top) tmpT.set(o.top);
    for (let k = 0; k < pos.count; k++) {
      const t = (pos.getY(k) - min.y) / span;
      tmpV.fromBufferAttribute(pos, k).applyMatrix4(m); b.p.push(tmpV.x, tmpV.y, tmpV.z);
      tmpN.fromBufferAttribute(nor, k).applyMatrix3(nm).normalize(); b.n.push(tmpN.x, tmpN.y, tmpN.z);
      b.b.push(this.bone);
      const f = (1 - shade * (1 - t)) * (1 + j);
      if (o.top) b.c.push((tmpC.r + (tmpT.r - tmpC.r) * t) * f, (tmpC.g + (tmpT.g - tmpC.g) * t) * f, (tmpC.b + (tmpT.b - tmpC.b) * t) * f);
      else b.c.push(tmpC.r * f, tmpC.g * f, tmpC.b * f);
    }
    const ix = g.getIndex();
    const n = ix ? ix.count : pos.count;
    for (let k = 0; k < n; k += 3) { const [p, q, r] = ix ? [ix.getX(k), ix.getX(k + 1), ix.getX(k + 2)] : [k, k + 1, k + 2]; if (flip) b.i.push(base + p, base + r, base + q); else b.i.push(base + p, base + q, base + r); }
    return this;
  }
  /** Boxes stand on their base unless `mid` is set through a y offset. */
  box(w: number, h: number, d: number, c: string, o: Opts & { b?: number } = {}) {
    const bev = detail.value < 0.7 && Math.max(w, h, d) < 0.9 ? 0 : o.b ?? Math.min(0.04, Math.min(w, h, d) * 0.18);
    return this.add(bev > 0.004 ? shape(`c${w.toFixed(3)},${h.toFixed(3)},${d.toFixed(3)},${bev.toFixed(3)}`, () => chamfer(w, h, d, bev).translate(0, h / 2, 0)) : shape(`b${w.toFixed(3)},${h.toFixed(3)},${d.toFixed(3)}`, () => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0)), c, o);
  }
  cyl(r0: number, r1: number, h: number, c: string, o: Opts & { n?: number; open?: boolean } = {}) {
    const n = seg(o.n ?? 14);
    return this.add(shape(`y${r0},${r1},${h},${n},${o.open}`, () => new THREE.CylinderGeometry(r1, r0, h, n, 1, !!o.open).translate(0, h / 2, 0)), c, o);
  }
  ball(r: number, c: string, o: Opts & { n?: number } = {}) { const n = seg(o.n ?? 14); return this.add(shape(`s${r},${n}`, () => new THREE.SphereGeometry(r, n, Math.max(6, Math.round(n * 0.7)))), c, o); }
  dome(r: number, c: string, o: Opts & { n?: number } = {}) { const n = seg(o.n ?? 16); return this.add(shape(`d${r},${n}`, () => new THREE.SphereGeometry(r, n, Math.round(n / 2), 0, Math.PI * 2, 0, Math.PI / 2)), c, o); }
  rock(r: number, c: string, o: Opts & { d?: number } = {}) { return this.add(shape(`r${r},${o.d ?? 1}`, () => { const g = new THREE.IcosahedronGeometry(r, o.d ?? 1); const p = g.getAttribute("position"); for (let i = 0; i < p.count; i++) { const h = Math.sin(p.getX(i) * 12.9 + p.getY(i) * 78.2 + p.getZ(i) * 37.7) * 43758.5; const f = 0.84 + (h - Math.floor(h)) * 0.28; p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); } g.computeVertexNormals(); return g; }), c, { l: "flat", ...o }); }
  ring(r: number, t: number, c: string, o: Opts & { n?: number; arc?: number } = {}) { return this.add(shape(`t${r},${t},${seg(o.n ?? 24)},${o.arc}`, () => new THREE.TorusGeometry(r, t, detail.value < 0.9 ? 5 : 7, seg(o.n ?? 24), o.arc)), c, o); }
  /** Lying flat, facing up. */
  disc(r: number, c: string, o: Opts & { n?: number } = {}) { return this.add(shape(`k${r},${o.n ?? 24}`, () => new THREE.CircleGeometry(r, o.n ?? 24).rotateX(-Math.PI / 2)), c, { g: 0, ...o }); }
  plane(w: number, d: number, c: string, o: Opts = {}) { return this.add(shape(`p${w},${d}`, () => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2)), c, { g: 0, ...o }); }
  /** Standing upright, facing +z. */
  card(w: number, h: number, c: string, o: Opts = {}) { return this.add(shape(`q${w},${h}`, () => new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0)), c, { g: 0, ...o }); }
  /** Spin a profile of [radius, height] points around the vertical axis. */
  turn(points: [number, number][], c: string, o: Opts & { n?: number } = {}) { return this.add(shape(`l${points.join("|")},${o.n}`, () => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), o.n ?? 16)), c, o); }
  /** A round bar between two points. */
  bar(a: [number, number, number], b: [number, number, number], r: number, c: string, o: Opts & { n?: number } = {}) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    const g = new THREE.CylinderGeometry(r, r, len, o.n ?? 7, 1).translate(0, len / 2, 0).applyQuaternion(q).translate(...a);
    return this.add(g, c, { g: 0.08, ...o });
  }
  /** A pipe or cable through several points. */
  pipe(pts: [number, number, number][], r: number, c: string, o: Opts & { n?: number; seg?: number } = {}) {
    return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "catmullrom", 0.2), o.seg ?? pts.length * 8, r, o.n ?? 7), c, { g: 0.05, ...o });
  }
  /** An extruded outline in the x/y plane. */
  cut(points: [number, number][], depth: number, c: string, o: Opts = {}) {
    return this.add(shape(`e${points.join("|")},${depth}`, () => { const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))); return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2); }), c, o);
  }
  /** Bake into skinned meshes in which every shape follows exactly one bone. */
  rig(q: Quality, skeleton: THREE.Skeleton): THREE.SkinnedMesh[] {
    const mats = materials(q), out: THREE.SkinnedMesh[] = [];
    for (const [layer, b] of this.buckets) {
      const g = new THREE.BufferGeometry(), n = b.b.length;
      g.setAttribute("position", new THREE.Float32BufferAttribute(b.p, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(b.n, 3));
      g.setAttribute("color", new THREE.Float32BufferAttribute(b.c, 3));
      const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) { si[i * 4] = b.b[i]; sw[i * 4] = 1; }
      g.setAttribute("skinIndex", new THREE.BufferAttribute(si, 4));
      g.setAttribute("skinWeight", new THREE.BufferAttribute(sw, 4));
      g.setIndex(b.i);
      const m = new THREE.SkinnedMesh(g, mats[layer]);
      m.castShadow = layer !== "glow" && layer !== "glass";
      m.receiveShadow = false; m.frustumCulled = false;
      m.bind(skeleton, new THREE.Matrix4());
      out.push(m);
    }
    this.buckets.clear();
    return out;
  }
  /** Bake what has been built so far into meshes, and start again. */
  build(q: Quality, shadow = true): THREE.Group {
    const out = new THREE.Group(), mats = materials(q);
    for (const [layer, b] of this.buckets) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(b.p, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(b.n, 3));
      g.setAttribute("color", new THREE.Float32BufferAttribute(b.c, 3));
      g.setIndex(b.i);
      const mesh = new THREE.Mesh(g, mats[layer]);
      mesh.castShadow = shadow && layer !== "glow" && layer !== "glass" && layer !== "wall";
      mesh.receiveShadow = layer !== "glow" && layer !== "glass";
      if (layer === "glass") mesh.renderOrder = 3;
      out.add(mesh);
    }
    this.buckets.clear();
    return out;
  }
}
/** Free the GPU memory of a subtree. Materials and shapes in the caches are shared and stay. */
export function dispose(o: THREE.Object3D) {
  o.traverse((x) => {
    const m = x as THREE.Mesh;
    m.geometry?.dispose();
    const mat = m.material as THREE.Material | undefined;
    if (mat && ((mat as THREE.SpriteMaterial).isSpriteMaterial || (mat as THREE.ShaderMaterial).isShaderMaterial || (mat as THREE.PointsMaterial).isPointsMaterial)) mat.dispose();
  });
}
