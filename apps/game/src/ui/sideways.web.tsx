import { useEffect, useRef, useState } from "react";
import { Animated, View, useWindowDimensions } from "react-native";
import { createPortal } from "react-dom";
import { canFill, fill } from "../lib/fullscreen";
import { tell } from "../lib/words";
import { useSettings } from "../state/session";
import { Btn, T, Title } from "./kit";
import { C, useSkin } from "./theme";

/** A phone, not a tablet or a narrow window on a computer. */
const PHONE = window.matchMedia("(pointer: coarse)").matches && Math.min(window.screen.width, window.screen.height) < 600;

/** The game is made for a phone held sideways. Held upright, this covers everything, dialogs included, until it is turned. */
export function Sideways() {
  const { width, height } = useWindowDimensions();
  useSettings();
  return PHONE && height > width ? createPortal(<Ask />, document.body) : null;
}
function Ask() {
  const { still } = useSkin(), turn = useRef(new Animated.Value(0)).current, [stuck, setStuck] = useState(false), can = canFill() && !stuck;
  useEffect(() => { if (still) return turn.setValue(1); const a = Animated.loop(Animated.sequence([Animated.delay(500), Animated.timing(turn, { toValue: 1, duration: 700, useNativeDriver: false }), Animated.delay(1300), Animated.timing(turn, { toValue: 0, duration: 300, useNativeDriver: false })])); a.start(); return () => a.stop(); }, [still, turn]);
  return (
    <View testID="turn-phone" accessibilityViewIsModal style={{ position: "fixed" as never, inset: 0, zIndex: 100000, backgroundColor: C.deep, alignItems: "center", justifyContent: "center", padding: 28, gap: 18 }}>
      <Animated.View style={{ width: 74, height: 130, marginBottom: 18, borderRadius: 14, borderWidth: 4, borderColor: C.lamp, alignItems: "center", justifyContent: "flex-end", paddingBottom: 8, transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "90deg"] }) }] }}><View style={{ width: 24, height: 4, borderRadius: 2, backgroundColor: C.lamp }} /></Animated.View>
      <Title size={28} center>{tell("Turn your phone sideways")}</Title>
      <T size={18} center color={C.mute}>{tell("Tuntun is played with the phone held sideways.")}</T>
      {can ? <Btn kind="gold" title="Play full screen" onPress={() => void fill().then((ok) => setStuck(!ok))} testID="fill" /> : <T size={16} center color={C.mute}>{tell("If the picture does not turn, switch off the rotation lock.")}</T>}
    </View>
  );
}
