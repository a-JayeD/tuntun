import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { installed } from "../lib/fullscreen";
import { spoken, words } from "../lib/words";
import { useSession } from "../state/session";
import { Backdrop } from "../ui/backdrop";
import { BirdMark } from "../ui/icons";
import { Btn, IconBtn, Rise, T } from "../ui/kit";
import { C, useSkin, useSpace } from "../ui/theme";

const OPENING = [
  "Eighteen stations once stood along this coast, and past it.",
  "Every night, one would call into the dark, and another would answer. Still here. Still here.",
  "They called it the Threadway. It never carried anything grand. Mostly it carried people saying goodnight.",
  "Then, forty years ago, all eighteen stopped at once.",
  "The machines still work. Nobody can say why they are silent.",
  "But something small and brass has just woken up.",
];
export default function Landing() {
  const { introSeen, status, me } = useSession(), [line, setLine] = useState(introSeen ? OPENING.length : 0), opening = line < OPENING.length, s = useSkin(), sp = useSpace(), i = useSafeAreaInsets(), go = useRouter();
  const next = () => { if (line + 1 >= OPENING.length) useSession.getState().sawIntro(); setLine(line + 1); };
  const skip = () => { useSession.getState().sawIntro(); setLine(OPENING.length); };
  useEffect(() => { if (!opening) return; const t = setTimeout(next, 2600 + OPENING[line].length * 52); return () => clearTimeout(t); });
  const start = () => { if (status !== "in") go.push("/enter"); else go.push("/map"); };
  const veil = { backgroundColor: "rgba(11,25,38,0.78)" };
  return (
    <View style={{ flex: 1 }}>
      <Backdrop far={opening ? 1 - line / OPENING.length : 0} shade={opening ? 0.3 : 0.12} />
      {opening ? (
        <Pressable testID="opening" accessibilityRole="button" accessibilityLabel={spoken(`${words(OPENING[line])} Continue`)} onPress={next} style={[StyleSheet.absoluteFill, { justifyContent: "flex-end", alignItems: "center", padding: 28, paddingBottom: Math.max(56, sp.h * 0.13) + i.bottom }]}>
          <Rise key={line} from={8}><T face="found" size={sp.w < 600 ? 24 : 32} center lh={1.34} style={{ maxWidth: 760, textShadowColor: "#000", textShadowRadius: 14 }}>{words(OPENING[line])}</T></Rise>
          <Btn title="Skip the opening" kind="quiet" small onPress={skip} testID="skip-opening" style={{ position: "absolute", right: 16 + i.right, top: 14 + i.top }} />
        </Pressable>
      ) : (
        <ScrollView contentContainerStyle={sp.short ? { flexGrow: 1, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingLeft: 28 + i.left, paddingRight: 28 + i.right, paddingVertical: 16, gap: 24 } : { flexGrow: 1, justifyContent: sp.tall ? "space-between" : "center", padding: sp.w < 700 ? 24 : 64, paddingTop: 40 + i.top, paddingBottom: 32 + i.bottom, gap: 26 }}>
          <Rise style={{ maxWidth: 560, flexShrink: 1 }}>
            <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 12 }}><T face="display" size={sp.w < 400 ? 60 : sp.short ? 54 : 86} lh={1.02} accessibilityRole="header" style={st.shadow}>Tuntun</T><View style={{ marginBottom: sp.w < 400 ? 12 : 20 }}><BirdMark size={sp.w < 400 ? 34 : 44} /></View></View>
            <T face="foundItalic" size={sp.w < 400 ? 23 : 29} color={C.lamp} lh={1.25} style={st.shadow}>The Thread Between Us</T>
            <T size={19} lh={1.45} style={[st.shadow, { marginTop: 16, maxWidth: 430 }]}>Two voices. Two perspectives. One unforgettable journey.</T>
          </Rise>
          <Rise delay={140} style={{ maxWidth: 380, width: sp.short ? Math.min(300, sp.w * 0.42) : "100%", gap: sp.short ? 9 : 11, marginTop: sp.short ? 46 : 0 }}>
            <Btn kind="gold" title={status === "in" ? `Continue as ${me?.name}` : "Begin the journey"} onPress={start} testID="begin" />
            {status === "in" ? <Btn title="Replay the opening" icon="replay" onPress={() => setLine(0)} /> : <Btn title="I have an account" style={veil} onPress={() => go.push("/enter?mode=login")} testID="have-account" />}
            {installed() ? null : <Btn icon="download" title="Get the phone app" style={veil} onPress={() => { window.location.href = "/"; }} testID="get-app" />}
            {status === "offline" ? <T size={15.5} color={C.lamp}>We can't reach the network just now. Your journeys are safe.</T> : <T size={15} color={C.text} style={[st.shadow, { opacity: 0.85 }]}>For two players, each on their own phone or computer.</T>}
          </Rise>
          <IconBtn icon="gear" label="Settings" onPress={() => go.push("/settings")} style={{ position: "absolute", right: 16 + i.right, top: 14 + i.top, backgroundColor: s.panel }} />
        </ScrollView>
      )}
    </View>
  );
}
const st = StyleSheet.create({ shadow: { textShadowColor: "rgba(4,10,18,0.85)", textShadowRadius: 12, textShadowOffset: { width: 0, height: 1 } } });
