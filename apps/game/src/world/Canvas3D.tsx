import { type ExpoWebGLRenderingContext, GLView } from "expo-gl";
import { useCallback, useEffect, useRef, useState } from "react";
import { PixelRatio, StyleSheet, View } from "react-native";
import * as THREE from "three";
import type { Quality } from "./materials";
import { type CanvasProps, type Stage3D, Strain } from "./stage";

/** How much to draw, and how many dots for each unit of the layout. Phones have far more dots than they have the power to fill. */
interface Effort { q: Quality; ratio: number }
const STEPS: Effort[] = [{ q: "medium", ratio: 1.5 }, { q: "low", ratio: 1 }, { q: "low", ratio: 0.6 }];
const CHOSEN: Record<Quality, Effort> = { low: STEPS[1], medium: STEPS[0], high: { q: "high", ratio: 2 } };
/** What this phone turned out to manage, so that the next screen starts there. */
let learnt = 0;

/** The same stages, drawn into a native GL surface. */
export function Canvas3D<T extends Stage3D>({ make, quality, active = true, onReady, onFrame, onFail }: CanvasProps<T>) {
  const cb = useRef({ onReady, onFrame, onFail }); cb.current = { onReady, onFrame, onFail }; const awake = useRef(active); awake.current = active;
  const stop = useRef<(() => void) | null>(null), [size, setSize] = useState<{ w: number; h: number } | null>(null), [step, setStep] = useState(learnt);
  const auto = quality === "auto", { q, ratio } = auto ? STEPS[step] : CHOSEN[quality], shrink = Math.min(1, ratio / PixelRatio.get());
  // The surface keeps the size it was made with, so a new size or sharpness means a new surface.
  const key = size ? `${q} ${shrink} ${size.w} ${size.h}` : "";
  useEffect(() => () => stop.current?.(), [key, make]);
  const start = useCallback((ctx: ExpoWebGLRenderingContext) => {
    stop.current?.();
    let gl: THREE.WebGLRenderer;
    // three.js wants a canvas; it only ever asks this one for its size and its context.
    const canvas = { width: ctx.drawingBufferWidth, height: ctx.drawingBufferHeight, clientHeight: ctx.drawingBufferHeight, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => ctx } as unknown as HTMLCanvasElement;
    try { gl = new THREE.WebGLRenderer({ canvas, context: ctx as unknown as WebGL2RenderingContext, antialias: false }); } catch { cb.current.onFail?.(); return; }
    const stage = make(gl, q), strain = new Strain();
    gl.setPixelRatio(1); gl.setSize(ctx.drawingBufferWidth, ctx.drawingBufferHeight, false); stage.resize(size!.w, size!.h);
    cb.current.onReady?.(stage);
    let raf = 0, last = Date.now(), on = true;
    const frame = () => {
      if (!on) return;
      raf = requestAnimationFrame(frame);
      const now = Date.now(), dt = (now - last) / 1000; last = now;
      if (!awake.current) return;
      // Drawing happens on another thread, which takes any number of frames without complaint. Wait for the one before,
      // or a slow phone collects unfinished frames until it runs out of memory.
      ctx.flushEXP();
      stage.update(dt); stage.render(); ctx.endFrameEXP(); cb.current.onFrame?.(stage, dt);
      if (auto && strain.frame(dt) && learnt < STEPS.length - 1) { learnt = Math.max(learnt, step + 1); setStep(learnt); on = false; }
    };
    raf = requestAnimationFrame(frame);
    stop.current = () => { on = false; cancelAnimationFrame(raf); stage.free(); gl.dispose(); stop.current = null; };
  }, [make, key]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <View style={StyleSheet.absoluteFill} onLayout={(e) => { const { width: w, height: h } = e.nativeEvent.layout; if (w > 1 && h > 1) setSize((s) => (s && s.w === w && s.h === h ? s : { w, h })); }}>
      {/* Drawn small, then stretched over the whole view. */}
      {size ? <GLView key={key} msaaSamples={q === "low" ? 0 : 4} onContextCreate={start} style={{ position: "absolute", left: 0, top: 0, width: size.w * shrink, height: size.h * shrink, transformOrigin: "top left", transform: [{ scale: 1 / shrink }] }} /> : null}
    </View>
  );
}
