import type * as THREE from "three";
import type { Quality } from "./materials";

/** Anything a canvas can show. */
export interface Stage3D { resize(w: number, h: number): void; update(dt: number): void; render(): void; free(): void }
export type MakeStage<T extends Stage3D> = (gl: THREE.WebGLRenderer, q: Quality) => T;
export interface CanvasProps<T extends Stage3D> { make: MakeStage<T>; quality: "auto" | Quality; /** False while another screen covers this one: keeps the scene, stops drawing it. */ active?: boolean; onReady?(s: T): void; /** After every drawn frame. */ onFrame?(s: T, dt: number): void; onFail?(): void }
/** Watches how long frames take and trades sharpness for smoothness, a step at a time. */
export class Pace {
  ratio: number; private sum = 0; private n = 0; private good = 0;
  constructor(readonly max: number, readonly min = 0.55) { this.ratio = max; }
  /** Returns true when the resolution should change. */
  frame(dt: number) {
    if (dt > 0.4) return false; this.sum += dt; this.n++; if (this.sum < 1.2) return false;
    const ms = (this.sum / this.n) * 1000; this.sum = this.n = 0;
    if (ms > 25 && this.ratio > this.min) { this.ratio = Math.max(this.min, this.ratio * (ms > 45 ? 0.62 : 0.82)); this.good = 0; return true; }
    if (ms < 17.5 && this.ratio < this.max && ++this.good > 6) { this.ratio = Math.min(this.max, this.ratio * 1.12); this.good = 0; return true; }
    return false;
  }
}
