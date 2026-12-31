import * as THREE from "three";
import { detail } from "../kit";
import { type Quality, uniforms } from "../materials";

/** How much of each bone a point follows. */
export type Pull = readonly (readonly [bone: number, amount: number])[];
/** What a surface is made of: how much it shines, how much light glows through it, how rough its cloth is. */
export interface Stuff { shine: number; blood: number; weave: number }
export const SKIN: Stuff = { shine: 0.085, blood: 1, weave: 0 }, CLOTH: Stuff = { shine: 0.02, blood: 0, weave: 1 }, HAIR: Stuff = { shine: 0.1, blood: 0, weave: 0 }, LEATHER: Stuff = { shine: 0.14, blood: 0, weave: 0.25 }, WET: Stuff = { shine: 0.8, blood: 0, weave: 0 };
export interface Point { x: number; y: number; z: number; c: THREE.Color; w: Pull; m?: Stuff }
export interface Ring { x?: number; y: number; z?: number; rx: number; rz: number; c?: THREE.Color; w: Pull }

const C = new THREE.Color();
export const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const hump = (t: number) => Math.exp(-t * t);
/** Read a table of [position, value] pairs, smoothly. */
export function curve(table: readonly (readonly [number, number])[], at: number) {
  const up = table[0][0] < table[table.length - 1][0], n = table.length; let i = 0;
  while (i < n - 2 && (up ? at > table[i + 1][0] : at < table[i + 1][0])) i++;
  const [a, va] = table[i], [b, vb] = table[i + 1], t = Math.max(0, Math.min(1, (at - a) / (b - a)));
  const s0 = i > 0 ? (vb - table[i - 1][1]) / (b - table[i - 1][0]) : (vb - va) / (b - a), s1 = i < n - 2 ? (table[i + 2][1] - va) / (table[i + 2][0] - a) : (vb - va) / (b - a), h = b - a;
  return va * (1 + 2 * t) * (1 - t) ** 2 + s0 * h * t * (1 - t) ** 2 + vb * t * t * (3 - 2 * t) + s1 * h * t * t * (t - 1);
}

/** Collects skin, cloth and hair whose points can follow several bones at once, so that joints bend instead of breaking. */
export class Flesh {
  private p: number[] = []; private c: number[] = []; private m: number[] = []; private si: number[] = []; private sw: number[] = []; private i: number[] = [];
  put(q: Point, stuff: Stuff) {
    const s = q.m ?? stuff, id = this.p.length / 3; this.p.push(q.x, q.y, q.z); this.c.push(q.c.r, q.c.g, q.c.b); this.m.push(s.shine, s.blood, s.weave);
    let sum = 0; const w = [...q.w].filter((x) => x[1] > 0.001).sort((a, b) => b[1] - a[1]).slice(0, 4); for (const x of w) sum += x[1];
    for (let k = 0; k < 4; k++) { this.si.push(w[k]?.[0] ?? 0); this.sw.push(w[k] ? w[k][1] / sum : 0); }
    return id;
  }
  /** A sheet of points, `cols` across, optionally joined round the back. Rows run downwards. */
  sheet(rows: number, cols: number, round: boolean, f: (r: number, c: number) => Point | null, stuff: Stuff, flip = false) {
    const id: number[][] = []; for (let r = 0; r < rows; r++) { id.push([]); for (let c = 0; c < cols; c++) { const q = f(r, c); id[r].push(q ? this.put(q, stuff) : -1); } }
    for (let r = 0; r < rows - 1; r++) for (let c = 0; c < (round ? cols : cols - 1); c++) { const n = (c + 1) % cols, a = id[r][c], b = id[r][n], d = id[r + 1][c], e = id[r + 1][n]; if (a < 0 || b < 0 || d < 0 || e < 0) continue; if (flip) this.i.push(a, b, d, b, e, d); else this.i.push(a, d, b, b, d, e); }
    return id;
  }
  cap(ring: number[], tip: Point, stuff: Stuff, flip = false) { const t = this.put(tip, stuff); for (let c = 0; c < ring.length; c++) { const n = (c + 1) % ring.length; if (flip) this.i.push(t, ring[n], ring[c]); else this.i.push(t, ring[c], ring[n]); } }
  /** Stacked ovals, top to bottom, closed at both ends unless told otherwise. */
  loft(rings: Ring[], color: THREE.Color, stuff: Stuff, o: { n?: number; square?: number; shape?: (r: number, a: number) => number; tint?: (r: number, a: number, c: THREE.Color) => void; pull?: (r: number, a: number, w: Pull) => Pull; open?: "top" | "bottom" | "both" } = {}) {
    const n = Math.max(8, Math.round((o.n ?? 20) * (0.45 + detail.value * 0.55))), e = 2 / (o.square ?? 2), pw = (v: number) => Math.sign(v) * Math.abs(v) ** e;
    const ids = this.sheet(rings.length, n, true, (r, k) => { const g = rings[r], a = (k / n) * Math.PI * 2, s = o.shape?.(r, a) ?? 1, c = (g.c ?? color).clone(); o.tint?.(r, a, c); return { x: (g.x ?? 0) + pw(Math.sin(a)) * g.rx * s, y: g.y, z: (g.z ?? 0) + pw(Math.cos(a)) * g.rz * s, c, w: o.pull?.(r, a, g.w) ?? g.w }; }, stuff);
    const end = (g: Ring, dy: number): Point => ({ x: g.x ?? 0, y: g.y + dy, z: g.z ?? 0, c: g.c ?? color, w: g.w });
    if (o.open !== "top" && o.open !== "both") this.cap(ids[0], end(rings[0], Math.min(rings[0].rx, rings[0].rz) * 0.25), stuff);
    if (o.open !== "bottom" && o.open !== "both") this.cap(ids[ids.length - 1], end(rings[rings.length - 1], -Math.min(rings[rings.length - 1].rx, rings[rings.length - 1].rz) * 0.25), stuff, true);
    return ids;
  }
  /** A tapering strand through some points: a lock of hair, a finger, a strap. */
  strand(pts: [number, number, number][], r: (t: number) => number, color: (t: number, c: THREE.Color) => void, pull: (t: number) => Pull, stuff: Stuff, o: { n?: number; flat?: number; steps?: number } = {}) {
    const path = pts.length > 2 ? new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)), false, "catmullrom", 0.5) : new THREE.LineCurve3(new THREE.Vector3(...pts[0]), new THREE.Vector3(...pts[pts.length - 1])), n = o.n ?? 5, steps = o.steps ?? Math.max(3, pts.length + 1), flat = o.flat ?? 1;
    const P = new THREE.Vector3(), T = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(), out = new THREE.Vector3(pts[0][0], 0, pts[0][2]).normalize(); if (out.lengthSq() < 0.1) out.set(0, 0, 1);
    const ids = this.sheet(steps, n, true, (q, k) => { const t = q / (steps - 1), a = (k / n) * Math.PI * 2; path.getPoint(t, P); path.getTangent(t, T); side.crossVectors(T, out).normalize(); up.crossVectors(side, T).normalize(); const R = r(t), c = new THREE.Color(); color(t, c); return { x: P.x + side.x * Math.cos(a) * R + up.x * Math.sin(a) * R * flat, y: P.y + side.y * Math.cos(a) * R + up.y * Math.sin(a) * R * flat, z: P.z + side.z * Math.cos(a) * R + up.z * Math.sin(a) * R * flat, c, w: pull(t) }; }, stuff);
    for (const [row, t, flip] of [[0, 0, true], [steps - 1, 1, false]] as const) { path.getPoint(t, P); path.getTangent(t, T); const c = new THREE.Color(); color(t, c); this.cap(ids[row], { x: P.x + T.x * r(t) * (t ? 0.7 : -0.7), y: P.y + T.y * r(t) * (t ? 0.7 : -0.7), z: P.z + T.z * r(t) * (t ? 0.7 : -0.7), c, w: pull(t) }, stuff, flip); }
  }
  ball(x: number, y: number, z: number, r: [number, number, number], color: THREE.Color, w: Pull, stuff: Stuff, n = 9, shade = 0.18) {
    const m = Math.max(4, Math.round(n * 0.6)); const ids = this.sheet(m - 1, n, true, (q, k) => { const v = ((q + 1) / m) * Math.PI, a = (k / n) * Math.PI * 2; return { x: x + Math.sin(v) * Math.sin(a) * r[0], y: y + Math.cos(v) * r[1], z: z + Math.sin(v) * Math.cos(a) * r[2], c: C.copy(color).multiplyScalar(1 - shade * (1 - Math.cos(v)) * 0.5).clone(), w }; }, stuff);
    this.cap(ids[0], { x, y: y + r[1], z, c: color, w }, stuff); this.cap(ids[m - 2], { x, y: y - r[1], z, c: C.copy(color).multiplyScalar(1 - shade).clone(), w }, stuff, true);
  }
  mesh(q: Quality, skeleton: THREE.Skeleton) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute("stuff", new THREE.Float32BufferAttribute(this.m, 3));
    g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(this.sw, 4)); g.setIndex(this.i); g.computeVertexNormals();
    const m = new THREE.SkinnedMesh(g, flesh(q)); m.castShadow = true; m.receiveShadow = false; m.frustumCulled = false; m.bind(skeleton, new THREE.Matrix4()); return m;
  }
}
const cache = new Map<Quality, THREE.MeshPhongMaterial>();
/** One material for a whole person. The points say which parts are skin, cloth or hair. */
function flesh(q: Quality) {
  let m = cache.get(q); if (m) return m;
  m = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 26, specular: "#ffffff" });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 stuff;varying vec3 vStuff;varying vec3 vObj;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvStuff = stuff; vObj = position;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vStuff;varying vec3 vObj;uniform vec3 uRim;uniform float uRimPower;
float hs(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace("#include <color_fragment>", `#include <color_fragment>\n${q === "low" ? "" : "diffuseColor.rgb *= 1. + ((ns(vObj*vec3(26.,9.,26.))-.5)*.2 + (ns(vObj*150.)-.5)*.16)*vStuff.z + (ns(vObj*60.)-.5)*.05*vStuff.y;"}`)
      .replace("#include <specularmap_fragment>", "float specularStrength = vStuff.x;")
      // Light that has passed through skin comes out red, and most where the surface turns away.
      .replace("#include <opaque_fragment>", `float edge = 1. - saturate(dot(normalize(vViewPosition), normal)); outgoingLight += uRim * pow(edge, 3.) * uRimPower * (diffuseColor.rgb*.7+.25) * (1.-vStuff.y*.45); outgoingLight += diffuseColor.rgb * vec3(.24,.055,.03) * vStuff.y * (.35 + edge*.9);\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `flesh${q === "low"}`;
  cache.set(q, m); return m;
}
