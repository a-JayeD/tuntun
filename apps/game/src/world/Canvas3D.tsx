import { type ExpoWebGLRenderingContext, GLView } from "expo-gl";
import { useCallback, useEffect, useRef } from "react";
import { PixelRatio, StyleSheet } from "react-native";
import * as THREE from "three";
import { type CanvasProps, type Stage3D } from "./stage";

/** The same stages, drawn into a native GL surface. */
export function Canvas3D<T extends Stage3D>({ make, quality, active = true, onReady, onFrame, onFail }: CanvasProps<T>) {
  const cb = useRef({ onReady, onFrame, onFail }); cb.current = { onReady, onFrame, onFail }; const awake = useRef(active); awake.current = active;
  const stop = useRef<(() => void) | null>(null), size = useRef({ w: 1, h: 1 }), resized = useRef<(() => void) | null>(null);
  const q = quality === "auto" ? "medium" : quality;
  useEffect(() => () => stop.current?.(), []);
  const start = useCallback((ctx: ExpoWebGLRenderingContext) => {
    stop.current?.();
    let gl: THREE.WebGLRenderer;
    // three.js wants a canvas; it only ever asks this one for its size and its context.
    const canvas = { width: ctx.drawingBufferWidth, height: ctx.drawingBufferHeight, clientHeight: ctx.drawingBufferHeight, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => ctx } as unknown as HTMLCanvasElement;
    try { gl = new THREE.WebGLRenderer({ canvas, context: ctx as unknown as WebGL2RenderingContext, antialias: false }); } catch { cb.current.onFail?.(); return; }
    const stage = make(gl, q);
    const fit = () => { gl.setPixelRatio(1); gl.setSize(ctx.drawingBufferWidth, ctx.drawingBufferHeight, false); const d = PixelRatio.get(); stage.resize(size.current.w > 1 ? size.current.w : ctx.drawingBufferWidth / d, size.current.h > 1 ? size.current.h : ctx.drawingBufferHeight / d); };
    fit(); resized.current = fit; cb.current.onReady?.(stage);
    let raf = 0, last = Date.now(), on = true;
    const frame = () => { if (!on) return; raf = requestAnimationFrame(frame); const now = Date.now(), dt = (now - last) / 1000; last = now; if (!awake.current) return; stage.update(dt); stage.render(); ctx.endFrameEXP(); cb.current.onFrame?.(stage, dt); };
    raf = requestAnimationFrame(frame);
    stop.current = () => { on = false; cancelAnimationFrame(raf); stage.free(); gl.dispose(); stop.current = null; };
  }, [make, q]);
  return <GLView key={q} style={StyleSheet.absoluteFill} msaaSamples={q === "low" ? 0 : 4} onContextCreate={start} onLayout={(e) => { size.current = { w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height }; resized.current?.(); }} />;
}
