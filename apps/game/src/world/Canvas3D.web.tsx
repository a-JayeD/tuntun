import { createElement, useEffect, useRef } from "react";
import * as THREE from "three";
import { type CanvasProps, Pace, type Stage3D } from "./stage";
import type { Quality } from "./materials";

/** Pick a starting point from what the browser tells us; the pace-keeper corrects it from there. */
function guess(): Quality {
  const n = navigator as Navigator & { deviceMemory?: number }, coarse = matchMedia("(pointer: coarse)").matches;
  if ((n.deviceMemory ?? 8) <= 3 || (n.hardwareConcurrency ?? 8) <= 3) return "low";
  return coarse || (n.hardwareConcurrency ?? 8) <= 5 ? "medium" : "high";
}
export function Canvas3D<T extends Stage3D>({ make, quality, onReady, onFrame, onFail }: CanvasProps<T>) {
  const ref = useRef<HTMLCanvasElement | null>(null), cb = useRef({ onReady, onFrame, onFail }); cb.current = { onReady, onFrame, onFail };
  const q = quality === "auto" ? guess() : quality;
  useEffect(() => {
    const canvas = ref.current!; let gl: THREE.WebGLRenderer;
    try { gl = new THREE.WebGLRenderer({ canvas, antialias: q !== "low", powerPreference: "high-performance" }); } catch { cb.current.onFail?.(); return; }
    const stage = make(gl, q), pace = new Pace(Math.min(window.devicePixelRatio || 1, q === "high" ? 2 : q === "medium" ? 1.5 : 1));
    const size = () => { const b = canvas.parentElement!.getBoundingClientRect(); if (!b.width || !b.height) return; gl.setPixelRatio(pace.ratio); gl.setSize(b.width, b.height, false); stage.resize(b.width, b.height); };
    size(); const ro = new ResizeObserver(size); ro.observe(canvas.parentElement!);
    cb.current.onReady?.(stage);
    let raf = 0, last = performance.now(), lost = false;
    const frame = (now: number) => { raf = requestAnimationFrame(frame); if (lost) return; const dt = (now - last) / 1000; last = now; stage.update(dt); stage.render(); cb.current.onFrame?.(stage, dt); if (pace.frame(dt)) size(); };
    raf = requestAnimationFrame(frame);
    const onLost = (e: Event) => { e.preventDefault(); lost = true; }, onBack = () => { lost = false; size(); };
    canvas.addEventListener("webglcontextlost", onLost); canvas.addEventListener("webglcontextrestored", onBack);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); canvas.removeEventListener("webglcontextlost", onLost); canvas.removeEventListener("webglcontextrestored", onBack); stage.free(); gl.dispose(); gl.forceContextLoss(); };
  }, [make, q]);
  // A new canvas whenever the stage or quality changes: a context cannot be given back once it is released.
  return createElement("div", { style: { position: "absolute", inset: 0, overflow: "hidden" } }, createElement("canvas", { key: q, ref, "aria-hidden": true, style: { width: "100%", height: "100%", display: "block", touchAction: "none" } }));
}
