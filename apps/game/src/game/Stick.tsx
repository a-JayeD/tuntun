import { useMemo } from "react";
import { View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import { useSettings } from "../state/session";
import { C, useSkin } from "../ui/theme";
import { live } from "./live";
import { spoken } from "../lib/words";

/** The thumb pad. A gesture handler rather than a touch responder, so the other thumb stays free. */
export function Stick() {
  const { controls } = useSettings(), s = useSkin(), R = 58 * controls.stickSize, x = useSharedValue(0), y = useSharedValue(0);
  const pan = useMemo(() => {
    const put = (ex: number, ey: number) => { let dx = (ex - R) / (R * 0.8), dy = (ey - R) / (R * 0.8); const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; } x.value = dx; y.value = dy; live.world?.steer(dx, -dy); };
    return Gesture.Pan().runOnJS(true).minDistance(0).onBegin((e) => put(e.x, e.y)).onUpdate((e) => put(e.x, e.y)).onFinalize(() => { x.value = 0; y.value = 0; live.world?.steer(0, 0); });
  }, [R, x, y]);
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * R * 0.52 }, { translateY: y.value * R * 0.52 }] }));
  return (
    <GestureDetector gesture={pan}>
      <View testID="stick" accessibilityLabel={spoken("Movement pad")} style={{ width: R * 2, height: R * 2, borderRadius: R, borderWidth: 2, borderColor: s.line, backgroundColor: "rgba(9,20,31,0.42)", alignItems: "center", justifyContent: "center" }}>
        <Animated.View style={[{ width: R * 0.86, height: R * 0.86, borderRadius: R, backgroundColor: "rgba(255,213,138,0.4)", borderWidth: 2, borderColor: C.lamp }, knob]} />
      </View>
    </GestureDetector>
  );
}
