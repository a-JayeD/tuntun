import { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useIsFocused } from "expo-router";
import { useSettings } from "../state/session";
import { Canvas3D } from "../world/Canvas3D";
import type { Quality } from "../world/materials";
import type { WebGLRenderer } from "three";
import { World } from "../world/world";
import { C } from "./theme";

const make = (gl: WebGLRenderer, q: Quality) => { const w = new World(gl, q); w.title("title"); return w; };
/** The lighthouse at night, alive behind the front pages. `far` starts out at sea and drifts home. */
export function Backdrop({ far = 0, shade = 0.25 }: { far?: number; shade?: number }) {
  const { graphics, access } = useSettings(), w = useRef<World | null>(null), goal = useRef(far); goal.current = access.reduceMotion ? 0 : far;
  const [ok, setOk] = useState(true), front = useIsFocused();
  const ready = useCallback((s: World) => { w.current = s; s.prefs.reduceMotion = access.reduceMotion; s.far = goal.current; }, [access.reduceMotion]);
  useEffect(() => { if (w.current) w.current.prefs.reduceMotion = access.reduceMotion; }, [access.reduceMotion]);
  return (
    <View style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" pointerEvents="none">
      {ok ? <Canvas3D active={front} make={make} quality={graphics.quality} onReady={ready} onFail={() => setOk(false)} onFrame={(s, dt) => { s.far += (goal.current - s.far) * (1 - Math.exp(-dt * 0.55)); }} /> : null}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: C.deep, opacity: shade }]} />
    </View>
  );
}
