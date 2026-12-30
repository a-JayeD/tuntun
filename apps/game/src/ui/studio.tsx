import { useCallback, useEffect, useRef } from "react";
import { StyleSheet, View } from "react-native";
import { useIsFocused } from "expo-router";
import type { WebGLRenderer } from "three";
import { useSettings } from "../state/session";
import { Canvas3D } from "../world/Canvas3D";
import type { Quality } from "../world/materials";
import { type Posed, Studio } from "../world/studio";

const make = (gl: WebGLRenderer, q: Quality) => new Studio(gl, q);
/** Live 3D characters on the pier. Drag to turn. */
export function StudioView({ people, close = 0, inset, onStage }: { people: (Posed | null)[]; close?: number; inset?: { x: number; y: number }; onStage?(s: Studio): void }) {
  const { graphics, access } = useSettings(), st = useRef<Studio | null>(null), px = useRef(0), latest = useRef({ people, close, inset, still: access.reduceMotion }); latest.current = { people, close, inset, still: access.reduceMotion };
  const apply = () => { const s = st.current, l = latest.current; if (!s) return; s.set(l.people); s.close = l.close; s.still = l.still; if (l.inset) s.inset = l.inset; };
  useEffect(apply);
  const ready = useCallback((s: Studio) => { st.current = s; apply(); onStage?.(s); }, [onStage]);
  return (
    <View style={StyleSheet.absoluteFill}>
      <Canvas3D active={useIsFocused()} make={make} quality={graphics.quality} onReady={ready} />
      <View style={StyleSheet.absoluteFill} onStartShouldSetResponder={() => true} onResponderGrant={(e) => { px.current = e.nativeEvent.pageX; }} onResponderMove={(e) => { const x = e.nativeEvent.pageX; st.current?.turn((x - px.current) / 400); px.current = x; }} />
    </View>
  );
}
