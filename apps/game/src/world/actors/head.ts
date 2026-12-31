import * as THREE from "three";
import { detail } from "../kit";
import { CLOTH, type Flesh, HAIR, type Pull, SKIN, WET, curve, hump, smooth } from "./flesh";

/** Where the middle of the head is, above the floor, on somebody of ordinary height. */
export const HEAD = { x: 0, y: 1.603, z: 0.012 };
export const EYE = { x: 0.0318, y: 0.004, z: 0.0672, r: 0.0166 };
/** Outline of a head without its face, from the crown down: half its width, how far it comes forward, how far back. */
const WIDE = [[0.12, 0], [0.1165, 0.022], [0.108, 0.04], [0.095, 0.0545], [0.075, 0.0665], [0.05, 0.0738], [0.02, 0.0768], [0, 0.0765], [-0.02, 0.0752], [-0.04, 0.0715], [-0.06, 0.0648], [-0.08, 0.053], [-0.095, 0.0385], [-0.106, 0.0235], [-0.114, 0]] as const;
const FORE = [[0.12, 0], [0.1165, 0.026], [0.108, 0.047], [0.095, 0.064], [0.075, 0.078], [0.05, 0.0868], [0.02, 0.0892], [0, 0.0862], [-0.02, 0.0846], [-0.04, 0.0846], [-0.06, 0.0852], [-0.08, 0.0828], [-0.095, 0.079], [-0.106, 0.063], [-0.114, 0.02]] as const;
const BACK = [[0.12, 0], [0.1165, 0.028], [0.108, 0.052], [0.095, 0.0735], [0.075, 0.0925], [0.05, 0.1035], [0.02, 0.1065], [0, 0.103], [-0.02, 0.0955], [-0.04, 0.083], [-0.06, 0.0665], [-0.08, 0.049], [-0.095, 0.034], [-0.106, 0.018], [-0.114, 0]] as const;
export interface Features { nose: number; jaw: number; brow: number; eye: number; lip: number; cheek: number }
export const FACE: Features[] = [
  { nose: 1, jaw: 1, brow: 1, eye: 1, lip: 1, cheek: 1 }, { nose: 1.18, jaw: 1.05, brow: 1.25, eye: 0.9, lip: 0.8, cheek: 0.7 }, { nose: 0.82, jaw: 0.93, brow: 0.6, eye: 1.1, lip: 1.25, cheek: 1.2 }, { nose: 1.1, jaw: 1.12, brow: 1.5, eye: 0.93, lip: 0.9, cheek: 0.8 },
];
const out = { x: 0, y: 0, z: 0 };
/** A point of the head. `a` is the angle round it, 0 at the nose; `y` the height above its middle. */
export function skull(a: number, y: number, f: Features | null, lift = 0) {
  const s = Math.sin(a), c = Math.cos(a), low = smooth(-0.03, -0.1, y); let w = curve(WIDE, y) * (f ? 1 + (f.jaw - 1) * low : 1); const front = curve(FORE, y), back = curve(BACK, y);
  // Faces are flatter in front than an egg is.
  const sx = Math.sign(s) * Math.abs(s) ** 0.9; let x = sx * w, z = c > 0 ? c ** 0.88 * front : c * back, yy = y;
  if (f && c > 0.05) {
    const k = smooth(0.05, 0.4, c), X = Math.abs(x); let d = 0;
    d -= 0.0125 * hump((X - 0.0315) / 0.0185) * hump((y - 0.003) / 0.0128); // sockets
    d += 0.0046 * f.brow * hump((X - 0.027) / 0.024) * hump((y - 0.0225) / 0.0085); // brow
    const ny = y > -0.031 ? smooth(0.016, -0.031, y) : 1 - smooth(-0.031, -0.0415, y), nw = 0.0058 + 0.0046 * smooth(0.01, -0.03, y);
    d += (0.0035 * hump((y - 0.004) / 0.012) + 0.0238 * ny ** 1.25) * f.nose * Math.exp(-((x / nw) ** 2)); // nose
    d += 0.0092 * f.nose * hump((X - 0.0118) / 0.0052) * hump((y + 0.0335) / 0.0058); // nostrils
    d -= 0.0014 * hump(x / 0.003) * hump((y + 0.0475) / 0.006);
    d += 0.0066 * f.lip * hump((y + 0.0568) / 0.0042) * Math.exp(-((x / 0.0195) ** 4)); d += 0.0078 * f.lip * hump((y + 0.0662) / 0.005) * Math.exp(-((x / 0.0175) ** 4)); // lips
    d -= 0.0046 * hump((y + 0.078) / 0.0055) * hump(x / 0.017); d += 0.0058 * hump((y + 0.0945) / 0.0115) * hump(x / 0.019); // chin
    d += 0.0036 * f.cheek * hump((X - 0.047) / 0.0145) * hump((y + 0.017) / 0.0145); d -= 0.0026 * hump((X - 0.045) / 0.013) * hump((y + 0.052) / 0.016);
    z += d * k; x += Math.sign(x) * 0.0026 * f.cheek * hump((X - 0.05) / 0.016) * hump((y + 0.014) / 0.016) * k; w = 0;
  }
  if (lift) { const nx = s * 1.05, ny = y > 0 ? (y / 0.12) ** 1.6 * 1.2 : 0, nz = c, l = Math.hypot(nx, ny, nz); x += (nx / l) * lift; yy += (ny / l) * lift; z += (nz / l) * lift; }
  out.x = x; out.y = yy; out.z = z; void w; return out;
}
export interface Bones { head: number; jaw: number; smileL: number; smileR: number; eyeL: number; eyeR: number; lidL: number; lidR: number; browL: number; browR: number; hair: number; chest: number; neck: number }
const ROWS = [0.1185, 0.1155, 0.109, 0.099, 0.086, 0.071, 0.056, 0.043, 0.033, 0.026, 0.02, 0.0145, 0.009, 0.0035, -0.002, -0.0075, -0.013, -0.0185, -0.0235, -0.028, -0.032, -0.0355, -0.0395, -0.044, -0.0485, -0.0525, -0.0555, -0.0582, -0.0604, -0.0626, -0.065, -0.068, -0.072, -0.077, -0.083, -0.0895, -0.096, -0.102, -0.1075, -0.112];
const SLIT = 28;

export function face(b: Flesh, B: Bones, skin: string, f: Features, o: { iris: string; ghost?: boolean; child?: boolean; brow: string; freckles?: boolean }) {
  const n = detail.value < 0.7 ? 30 : 46, tone = new THREE.Color(skin), deep = tone.clone().lerp(new THREE.Color("#7a2f2a"), 0.3), lip = tone.clone().lerp(new THREE.Color(o.ghost ? "#4d9a98" : "#a8453f"), 0.45), warm = tone.clone().lerp(new THREE.Color(o.ghost ? "#8fd6cf" : "#dd6a52"), 0.4), dark = new THREE.Color(o.ghost ? "#1f5557" : "#3a1512"), { x: hx, y: hy, z: hz } = HEAD;
  const ids = b.sheet(ROWS.length, n, true, (r, k) => {
    const t = k / n, a = t * Math.PI * 2 - 0.64 * Math.sin(t * Math.PI * 2), y = ROWS[r], p = skull(a, y, f), front = Math.cos(a) > 0.2, x = p.x, X = Math.abs(x), c = tone.clone();
    if (front) {
      c.lerp(warm, 0.55 * hump((X - 0.045) / 0.017) * hump((y + 0.022) / 0.017) + 0.3 * hump(x / 0.012) * hump((y + 0.028) / 0.01)); c.lerp(deep, 0.42 * hump((X - 0.031) / 0.02) * hump((y - 0.006) / 0.012));
      if (r >= SLIT - 3 && r <= SLIT + 4) c.lerp(lip, Math.exp(-((x / 0.0208) ** 6)) * (r === SLIT - 3 || r === SLIT + 4 ? 0.45 : 1));
      if ((r === SLIT || r === SLIT + 1) && X < 0.0205) c.lerp(dark, 0.72);
      c.lerp(dark, 0.75 * hump((X - 0.0068) / 0.0032) * hump((y + 0.0382) / 0.0024));
      if (o.freckles && X > 0.012 && y < -0.004 && y > -0.03 && (r * 7 + k * 13) % 5 === 0) c.lerp(new THREE.Color("#8a4a30"), 0.4);
    }
    // The shadow under the chin.
    c.multiplyScalar(1 - 0.34 * smooth(-0.09, -0.113, y)); c.multiplyScalar(1 - 0.16 * smooth(0.6, -0.2, Math.cos(a)) * smooth(0, -0.06, y));
    const below = r > SLIT ? (1 - smooth(0.5, 1.7, Math.abs(Math.atan2(Math.sin(a), Math.cos(a))))) * (1 - 0.55 * smooth(-0.1, -0.113, y)) : 0, sm = front ? 0.85 * hump(Math.hypot(X - 0.0215, (y + 0.061) * 1.1) / 0.0135) : 0, w: Pull = [[B.head, (1 - below) * (1 - sm)], [B.jaw, below * (1 - sm)], [x > 0 ? B.smileL : B.smileR, sm]];
    return { x: hx + p.x, y: hy + p.y, z: hz + p.z, c, w };
  }, SKIN);
  b.cap(ids[0], { x: hx, y: hy + 0.12, z: hz, c: tone, w: [[B.head, 1]] }, SKIN); b.cap(ids[ids.length - 1], { x: hx, y: hy - 0.112, z: hz + 0.012, c: tone.clone().multiplyScalar(0.62), w: [[B.head, 0.7], [B.jaw, 0.3]] }, SKIN, true);
  /* Eyes: a ball with a coloured iris, a lid that closes over it and one that does not. */
  const white = new THREE.Color(o.ghost ? "#dff6f0" : "#f3ece4"), iris = new THREE.Color(o.iris), R = EYE.r * f.eye * (o.child ? 1.14 : 1), lidTone = tone.clone().lerp(deep, 0.34), lash = new THREE.Color(o.ghost ? "#2b6a6c" : "#1a100d");
  for (const s of [1, -1]) {
    const ex = hx + s * EYE.x, ey = hy + EYE.y, ez = hz + EYE.z, eye = s > 0 ? B.eyeL : B.eyeR, lid = s > 0 ? B.lidL : B.lidR, ring = [0, 0.18, 0.3, 0.33, 0.47, 0.62, 0.67, 0.95, 1.35, 1.9], m = detail.value < 0.7 ? 10 : 16;
    const e = b.sheet(ring.length - 1, m, true, (r, k) => { const v = ring[r + 1], a = (k / m) * Math.PI * 2, c = v < 0.31 ? new THREE.Color("#0d0a0a") : v < 0.56 ? iris.clone().multiplyScalar(v < 0.4 ? 1.25 : 0.95) : v < 0.65 ? iris.clone().multiplyScalar(0.42) : white.clone().lerp(new THREE.Color("#d9a79a"), v > 1 && !o.ghost ? 0.35 : 0); return { x: ex + Math.sin(v) * Math.sin(a) * R, y: ey + Math.sin(v) * Math.cos(a) * R, z: ez + Math.cos(v) * R, c, w: [[eye, 1]] }; }, WET, true);
    b.cap(e[0], { x: ex, y: ey, z: ez + R, c: new THREE.Color("#0d0a0a"), w: [[eye, 1]] }, WET, true);
    const L = R * 1.075, u = detail.value < 0.7 ? 7 : 11;
    const shell = (up: boolean) => b.sheet(5, u, false, (r, k) => { const az = (k / (u - 1) - 0.5) * 2.9, open = (up ? 0.44 : 0.3) * Math.max(0, Math.cos(az * 0.98)) ** 0.8 + (up ? 0.03 : 0.02), el = (up ? 1 : -1) * (open + (1.5 - open) * (1 - r / 4) ** 1.2), edge = r === 4; return { x: ex + Math.cos(el) * Math.sin(az) * L, y: ey + Math.sin(el) * L, z: ez + Math.cos(el) * Math.cos(az) * L * (edge && up ? 1.05 : 1), c: edge && up ? lash : r === 3 && up ? lidTone.clone().lerp(lash, 0.25) : lidTone, w: [[up ? lid : B.head, 1]] }; }, SKIN, !up);
    shell(true); shell(false);
    // Brow hairs, laid along the bone.
    const tint = new THREE.Color(o.brow), bw = f.brow > 1.2 ? 0.0042 : 0.0034, pt = (t: number): [number, number, number] => { const X = 0.013 + t * 0.037, y = 0.0255 + Math.sin(t * 2.3) * 0.0062 - t * 0.0035, q = skull(Math.asin(Math.min(0.99, (X / 0.0768) ** (1 / 0.9))), y, f); return [hx + s * X, hy + y, hz + q.z + 0.0022]; };
    b.strand([pt(0), pt(0.33), pt(0.66), pt(1)], (t) => bw * (0.75 + 0.5 * Math.sin(Math.min(1, t * 1.5) * 1.9)) * (1 - t * 0.55), (t, c) => c.copy(tint).multiplyScalar(0.8 + (t * 13 % 1) * 0.2), () => [[s > 0 ? B.browL : B.browR, 1]], HAIR, { n: 5, flat: 0.55, steps: 7 });
    // Ears.
    const ax = hx + s * 0.0755, ay = hy - 0.006, az0 = hz - 0.008, en = 11, W: Pull = [[B.head, 1]];
    b.sheet(5, en, true, (r, k) => { const a = (k / en) * Math.PI * 2, g = [1, 1.1, 0.86, 0.66, 0.2][r], h = [0, 0.0105, 0.0135, 0.008, 0.0045][r], lobe = Math.sin(a) < 0 ? 0.74 : 1; return { x: ax + s * (h + 0.002 - Math.cos(a) * 0.004), y: ay + Math.sin(a) * 0.0305 * g, z: az0 - Math.cos(a) * 0.0165 * g * lobe - Math.sin(a) * 0.005, c: r > 2 ? deep.clone().multiplyScalar(0.86) : r === 1 ? tone.clone().lerp(warm, 0.35) : tone, w: W }; }, SKIN, s < 0);
  }
}

interface Hairdo { line(a: number): number; thick(s: number, a: number): number }
/** Where hair begins, all the way round: high in front, down past the ears, low at the nape. */
const LINE = [[0, 0.066], [0.45, 0.0655], [0.85, 0.054], [1.15, 0.03], [1.34, -0.004], [1.52, 0.012], [1.75, 0.006], [2.1, -0.03], [2.6, -0.056], [3.1416, -0.06]] as const;
const turnOf = (a: number) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
export function hair(b: Flesh, B: Bones, style: number, color: string, accent: string, skin: string, rand: () => number) {
  const base = new THREE.Color(color), light = base.clone().lerp(new THREE.Color("#ffe2b8"), 0.17), dark = base.clone().multiplyScalar(0.62), tone = new THREE.Color(skin), H: Pull = [[B.head, 1]], q = detail.value < 0.7 ? 0.55 : 1, { x: hx, y: hy, z: hz } = HEAD;
  const at = (a: number, y: number, lift: number): [number, number, number] => { const p = skull(a, y, null, lift); return [hx + p.x, hy + p.y, hz + p.z]; };
  const shell = (d: Hairdo, o: { fade?: number; tint?: THREE.Color; cloth?: boolean; grooves?: number } = {}) => {
    const n = Math.round(56 * (0.4 + q * 0.6)), rows = Math.round(13 * (0.5 + q * 0.5)), c0 = o.tint ?? base;
    const ids = b.sheet(rows, n, true, (r, k) => { const a = (k / n) * Math.PI * 2, s = (r + 1) / rows, yl = d.line(a), y = 0.119 - (0.119 - yl) * s ** 1.45, g = o.cloth ? 1 + 0.1 * Math.sin(a * 5 + s * 9) : 1 + (o.grooves ?? 0.12) * Math.sin(k * 2.4 + Math.sin(k * 1.7) * 2), c = c0.clone().multiplyScalar(o.cloth ? 0.88 + 0.2 * Math.sin(a * 5 + s * 9) : 0.82 + 0.2 * (((k * 7) % 5) / 4)); if (!o.cloth) c.lerp(light, 0.35 * hump((s - 0.42) / 0.2)); if (o.fade && s > 1 - o.fade) c.lerp(tone, 0.55 * smooth(1 - o.fade, 1, s)); const [x, yy, z] = at(a, y, Math.max(0.0008, d.thick(s, a) * g)); return { x, y: yy, z, c, w: H }; }, o.cloth ? CLOTH : HAIR);
    b.cap(ids[0], { x: hx, y: hy + 0.12 + d.thick(0, 0) * 1.05, z: hz - 0.004, c: c0, w: H }, o.cloth ? CLOTH : HAIR);
  };
  const line = (a: number) => curve(LINE, turnOf(a)), flow = (j: number) => (t: number, c: THREE.Color) => { c.copy(dark).lerp(j % 3 === 0 ? light : base, 0.35 + 0.65 * Math.min(1, t * 1.6)); };
  const lock = (pts: [number, number, number][], r: number, j: number, pull: (t: number) => Pull = () => H, flat = 0.55, tip = 0.25) => b.strand(pts, (t) => r * (0.55 + 0.75 * Math.sin(Math.min(1, t * 1.25 + 0.12) * 2.2)) * (1 - (1 - tip) * smooth(0.55, 1, t)), flow(j), pull, HAIR, { n: q < 1 ? 4 : 5, flat, steps: 6 });
  const edge = (t: number) => 1 - smooth(0.72, 1, t);
  switch (style) {
    case 0: // Cropped
      shell({ line, thick: (s) => 0.0085 * edge(s) + 0.003 }, { fade: 0.3 }); for (let i = 0; i < 26 * q; i++) { const a = (i / (26 * q) - 0.5) * 1.7, y = 0.074 + rand() * 0.012; lock([at(a, y + 0.028, 0.008), at(a * 0.98, y + 0.012, 0.016), at(a * 1.02 + 0.08, y - 0.002, 0.0135)], 0.0075, i); } break;
    case 1: { // Curls
      shell({ line, thick: (s) => 0.024 * edge(s) + 0.004 }, { grooves: 0.3 }); const n = Math.round(120 * q); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, a = i * 2.39996, yl = line(a) + 0.006, y = 0.112 - (0.112 - yl) * u ** 0.8, [x, yy, z] = at(a, y, 0.021 + rand() * 0.009), r = 0.0125 + rand() * 0.006, c = base.clone().lerp(i % 4 ? dark : light, 0.25 + rand() * 0.25); b.ball(x, yy, z, [r, r * 0.92, r], c, H, HAIR, 7, 0.45); } break; }
    case 2: case 3: { // Bob, Long
      const long = style === 3, drop = long ? -0.29 : -0.098; shell({ line, thick: (s) => 0.0165 * edge(s) + 0.004 });
      const n = Math.round((long ? 40 : 36) * q); for (let i = 0; i < n; i++) { const u = i / (n - 1), a = 0.98 + u * (Math.PI * 2 - 1.96), side = turnOf(a), y0 = 0.05 - 0.02 * hump((side - 1.2) / 0.5), end = drop + rand() * 0.018 - (long ? 0.03 * hump((side - Math.PI) / 1) : 0), swing = (t: number): Pull => [[B.hair, long ? t * 0.8 : t * 0.45], [B.head, 1 - (long ? t * 0.8 : t * 0.45)]];
        const p0 = at(a, y0 + 0.03, 0.013), p1 = at(a, y0 - 0.03, 0.021), rr = long ? 0.099 : 0.092, X = Math.sin(a) * rr, Z = Math.cos(a) * (Math.cos(a) > 0 ? 0.066 : 0.108); lock([p0, p1, [hx + X * 1.02, hy - 0.05, hz + Z], [hx + X * (long ? 1.05 : 0.93), hy + (long ? -0.17 : end + 0.01), hz + Z * (long ? 1.02 : 0.95)], ...(long ? [[hx + X * 0.86, hy + end, hz + Z * 0.95] as [number, number, number]] : [[hx + X * 0.78, hy + end, hz + Z * 0.8] as [number, number, number]])], long ? 0.0165 : 0.0158, i, swing, 0.5, 0.35); }
      const part = long ? 0.35 : -0.3; for (let i = 0; i < 15 * q; i++) { const s = i / (15 * q - 1) * 2 - 1, to = s * 0.92 + (s > 0 ? 0.12 : -0.12); lock([at(part + s * 0.1, 0.112, 0.014), at((part + to) / 2, 0.088, 0.021), at(to, long ? 0.052 : 0.058, 0.0165), at(to * 1.24, long ? 0.022 : 0.036 - Math.abs(s) * 0.008, 0.0145)], 0.0118, i); } break; }
    case 4: { // Bun
      shell({ line, thick: (s) => 0.0095 * edge(s) + 0.0035 }, { grooves: 0.22 }); const cy = hy + 0.103, cz = hz - 0.092; b.ball(hx, cy, cz, [0.04, 0.037, 0.037], dark, H, HAIR, 12); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, p = (t: number): [number, number, number] => { const v = t * Math.PI * 0.95 + 0.05, w = a + t * 1.5; return [hx + Math.sin(v) * Math.cos(w) * 0.041, cy + Math.sin(v) * Math.sin(w) * 0.038, cz + Math.cos(v) * -0.042]; }; lock([p(0.05), p(0.35), p(0.65), p(0.98)], 0.0095, i); }
      b.sheet(2, 14, true, (r, k) => { const a = (k / 14) * Math.PI * 2; return { x: hx + Math.cos(a) * (0.027 + r * 0.004), y: hy + 0.083 + Math.sin(a) * 0.02 + r * 0.008, z: hz - 0.066 - Math.sin(a) * 0.017 - r * 0.012, c: new THREE.Color(accent), w: H }; }, CLOTH, true); for (const s of [-1, 1]) lock([at(s * 0.95, 0.052, 0.006), at(s * 1.12, 0.015, 0.012), at(s * 1.16, -0.035, 0.012)], 0.0038, 1, (t) => [[B.head, 1 - t * 0.4], [B.hair, t * 0.4]]); break; }
    case 5: // Undercut
      shell({ line, thick: (s, a) => (0.0125 * (1 - smooth(0.5, 0.72, s)) + 0.0022) * (1 - 0.2 * smooth(0.8, 1.6, turnOf(a))) }, { fade: 0.42 }); for (let i = 0; i < 42 * q; i++) { const row = i % 6, k = Math.floor(i / 6) / Math.max(1, Math.floor((42 * q) / 6) - 1), a0 = -0.95 + k * 1.1, back = row * 0.42; const y = 0.108 - Math.abs(a0) * 0.012 - back * 0.012; const p = at(a0 + (row > 3 ? Math.PI * 0.5 : back * 0.4) * Math.sign(a0 || 1) * 0.5, y, 0.01), s = 0.036 + rand() * 0.012; lock([[p[0], p[1], p[2] - back * 0.034], [p[0] + s * 0.6, p[1] + 0.017, p[2] - back * 0.034 + 0.006], [p[0] + s * 1.5, p[1] - 0.004 - k * 0.006, p[2] - back * 0.034 + 0.008]], 0.0118, i); } break;
    case 6: { // Braids
      shell({ line, thick: (s, a) => (0.0085 * edge(s) + 0.0035) * (1 - 0.55 * hump(Math.sin(a) / 0.05) * (Math.cos(a) > 0 || s < 0.4 ? 1 : 0.5)) }, { grooves: 0.35 }); for (const s of [1, -1]) for (let i = 0; i < 11; i++) { const t = i / 10, x = hx + s * (0.083 + Math.sin(t * 3) * 0.011), y = hy - 0.028 - i * 0.0225, z = hz + 0.004 + t * 0.052, w: Pull = [[B.head, 1 - t * 0.85], [B.hair, t * 0.85]], r = 0.0165 - t * 0.0045; if (i === 10) { b.ball(x, y, z, [0.0105, 0.009, 0.0105], new THREE.Color(accent), w, CLOTH, 8); lock([[x, y, z], [x, y - 0.022, z + 0.002], [x, y - 0.042, z]], 0.0075, 2, () => w); } else for (const k of [-1, 1]) b.ball(x + k * r * 0.42, y + (k > 0 ? 0.0105 : 0), z, [r * 0.78, r * 0.9, r * 0.8], (i + (k > 0 ? 1 : 0)) % 2 ? base : light, w, HAIR, 7, 0.4); } break; }
    default: { // Headwrap
      const cloth = new THREE.Color(accent); shell({ line: (a) => line(a) + (turnOf(a) < 1.6 ? -0.012 : 0.008), thick: (s) => 0.0205 - 0.008 * s ** 3 }, { tint: cloth, cloth: true }); for (let i = 0; i < 6; i++) { const y = 0.05 + i * 0.012; b.strand([at(-1.2 + i * 0.1, y - 0.02, 0.019), at(-0.5, y + 0.004, 0.0235), at(0.1, y + 0.016 - i * 0.002, 0.026), at(0.8, y + 0.002, 0.021), at(1.4, y - 0.026, 0.017)], (t) => 0.0075 + Math.sin(t * Math.PI) * 0.003, (t, c) => c.copy(cloth).multiplyScalar(0.8 + 0.25 * Math.sin(t * 9 + i)), () => H, CLOTH, { n: 6, steps: 9 }); }
      const [kx, ky, kz] = at(0.22, 0.088, 0.024); b.ball(kx, ky, kz, [0.024, 0.019, 0.02], cloth, H, CLOTH, 10); for (const s of [-1, 1]) b.strand([[kx, ky, kz], [kx + s * 0.026, ky + 0.022, kz + 0.004], [kx + s * 0.046, ky + 0.018, kz - 0.006]], (t) => 0.0125 * (1 - t * 0.5), (t, c) => c.copy(cloth).multiplyScalar(0.92 - t * 0.2), () => H, CLOTH, { n: 6 }); lock([at(1.18, 0.03, 0.004), at(1.25, 0.004, 0.009), at(1.3, -0.02, 0.008)], 0.006, 1); }
  }
}
export function beard(b: Flesh, B: Bones, color: string, rand: () => number) {
  const base = new THREE.Color(color), dark = base.clone().multiplyScalar(0.7), { x: hx, y: hy, z: hz } = HEAD, n = detail.value < 0.7 ? 34 : 70;
  for (let i = 0; i < n; i++) { const a = -1.32 + (2.64 * (i + 0.5)) / n, row = i % 3, y = -0.05 - row * 0.02 - 0.028 * hump(a / 0.7), side = smooth(0.5, 1.3, Math.abs(a)), y0 = y + 0.046 * side; if (Math.abs(a) < 0.27 && row === 0) continue; const p = skull(a, Math.max(-0.108, y0), null, 0.004), x = p.x, z = p.z, l = 0.03 + rand() * 0.014 + 0.018 * hump(a / 0.5), w: Pull = [[B.jaw, 0.85 * (1 - side)], [B.head, 0.15 + 0.85 * side]]; b.strand([[hx + x, hy + y0, hz + z], [hx + x * 1.06, hy + y0 - l * 0.5, hz + z * 1.07 + 0.004], [hx + x * 0.98, hy + y0 - l, hz + z * 1.02]], (t) => 0.0092 * (1 - t * 0.7), (t, c) => c.copy(dark).lerp(base, 0.3 + t * 0.7), () => w, HAIR, { n: 5, flat: 0.6, steps: 4 }); }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.strand([[hx + s * (0.003 + i * 0.002), hy - 0.0475, hz + 0.0945], [hx + s * (0.016 + i * 0.002), hy - 0.0515 - i * 0.0016, hz + 0.0925], [hx + s * (0.03 + i * 0.002), hy - 0.058 - i * 0.003, hz + 0.079]], (t) => 0.0052 * (1 - t * 0.6), (t, c) => c.copy(dark).lerp(base, 0.4 + t * 0.6), () => [[B.head, 1]], HAIR, { n: 5, steps: 5 });
}
