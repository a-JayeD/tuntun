import { cut } from "@tuntun/content";
import { useCallback, useEffect, useState } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { sound } from "../audio/sound";
import { tell, words } from "../lib/words";
import { room, useRoom } from "../state/room";
import { useSettings } from "../state/session";
import { Icon } from "../ui/icons";
import { Btn, Rise, Row, T, Title, plain } from "../ui/kit";
import { C, SEAT, useSkin, useSpace } from "../ui/theme";
import { VoiceDock } from "../voice/dock";
import { named, speaker } from "./live";

/** Letterbox, one line at a time. Either of you can move it on; skipping needs you both. */
export function Cutscene({ onMenu }: { onMenu(): void }) {
  const view = useRoom((s) => s.view)!, c = view.cutscene!, i = useSafeAreaInsets(), sp = useSpace(), s = useSkin(), { access } = useSettings(), other = view.seat === "p1" ? "p2" : "p1";
  const line = c.line, text = line ? named(line.text) : "", who = line ? speaker(line.who) : null, fast = access.textSpeed >= 3 || access.reduceMotion, [n, setN] = useState(0), done = fast || n >= text.length, narr = line?.who === "narrator", at = cut(text, n);
  useEffect(() => { setN(0); if (!text || fast) return; let k = 0; const t = setInterval(() => { k += 1.7 * access.textSpeed; setN(Math.floor(k)); if (k >= text.length) clearInterval(t); }, 33); return () => clearInterval(t); }, [text, c.index, fast, access.textSpeed]);
  const next = useCallback(() => { const v = useRoom.getState().view?.cutscene; if (!v?.line) return; if (!done) return setN(9999); sound.ui("tap"); void room.advance(v.index); }, [done]);
  useEffect(() => { if (Platform.OS !== "web") return; const f = (e: KeyboardEvent) => { if (document.querySelector('[aria-modal="true"]') || (document.activeElement?.getAttribute("role") === "button" && e.code !== "KeyE")) return; if (["Space", "Enter", "KeyE"].includes(e.code) && !e.repeat) { e.preventDefault(); next(); } }; window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); }, [next]);
  const bar = sp.short ? 34 : Math.min(74, sp.h * 0.09), mate = speaker(view.role === "A" ? "B" : "A").name;
  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill} testID="cutscene">
      <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, height: bar + i.top, backgroundColor: "#050b11" }} />
      <Pressable accessibilityElementsHidden importantForAccessibility="no" style={StyleSheet.absoluteFill} onPress={next} {...(Platform.OS === "web" ? { tabIndex: -1 } as object : {})} />
      <Row style={{ position: "absolute", top: i.top + 6, left: 10 + i.left, right: 10 + i.right, justifyContent: "space-between" }}><VoiceDock compact={sp.w < 700} />
        <Row gap={6}>{c.choice ? null : <Btn small kind="quiet" title={c.skip[view.seat] ? `Waiting for ${mate}` : c.skip[other] ? `Skip too (${mate} wants to)` : "Skip scene"} disabled={c.skip[view.seat]} onPress={() => void room.skip()} testID="skip" />}<Btn small kind="quiet" icon="pause" title="Pause" onPress={onMenu} /></Row></Row>
      {c.title && c.index === 0 ? <Rise style={{ position: "absolute", top: bar + i.top + 22, left: 0, right: 0, alignItems: "center" }}><Title size={sp.w < 600 || sp.short ? 27 : 38} center style={{ textShadowColor: "#000a", textShadowRadius: 14 }}>{c.title}</Title></Rise> : null}
      {line ? (
        <Pressable testID="next-line" accessibilityRole="button" accessibilityLabel={plain(`${who?.name ? `${who.name}: ` : ""}${text}`)} accessibilityHint="Continues the story for both of you" onPress={next} style={{ position: "absolute", left: 0, right: 0, bottom: 0, minHeight: Math.max(sp.short ? 112 : 158, bar) + i.bottom, paddingBottom: i.bottom + 14, paddingTop: 16, paddingHorizontal: Math.max(20, (sp.w - 780) / 2), backgroundColor: "rgba(5,11,17,0.93)", borderTopWidth: 2, borderColor: who?.seat ? SEAT[who.seat] : narr ? "transparent" : C.brass }}>
          {who?.name ? <T face="display" size={19} color={who.seat ? SEAT[who.seat] : C.lamp} style={{ marginBottom: 3 }}>{who.name}</T> : null}
          <T face={narr ? "foundItalic" : line.who === "recording" ? "found" : "body"} size={sp.w < 600 ? 19 : 22} lh={1.36} accessibilityLiveRegion="polite" center={narr} raw>{done ? text : text.slice(0, at)}{done ? null : <T face={narr ? "foundItalic" : line.who === "recording" ? "found" : "body"} size={sp.w < 600 ? 19 : 22} color="transparent" raw>{text.slice(at)}</T>}</T>
          <View style={{ position: "absolute", right: 18, bottom: i.bottom + 12, opacity: done ? 1 : 0.25 }}><Icon name="right" size={20} color={C.lamp} /></View>
        </Pressable>
      ) : c.choice ? (
        <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, paddingBottom: i.bottom + 18, paddingTop: 18, paddingHorizontal: Math.max(16, (sp.w - 720) / 2), gap: 11, backgroundColor: "rgba(5,11,17,0.93)", borderTopWidth: 2, borderColor: C.brass }} testID="choice">
          <Title size={23} center>{named(c.choice.prompt)}</Title>
          {c.choice.options.map((o) => { const mine = c.choice!.mine === o.id, theirs = c.choice!.partner === o.id; return (
            <Pressable key={o.id} testID={`choose-${o.id}`} accessibilityRole="radio" accessibilityState={{ checked: mine }} accessibilityLabel={[words(named(o.label)), theirs && words(`${mate} chose this.`)].filter(Boolean).join(". ")} onPress={() => { sound.ui("tap"); void room.choose(o.id); }} style={({ hovered, focused }: any) => ({ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 54, paddingHorizontal: 16, paddingVertical: 9, borderRadius: 12, borderWidth: focused ? 2 : 1, borderColor: mine ? SEAT[view.seat] : focused ? "#ffe9b0" : s.line, backgroundColor: mine ? "rgba(255,213,138,0.13)" : hovered ? "rgba(214,226,232,0.08)" : "transparent" })}>
              <T size={18} style={{ flex: 1 }}>{named(o.label)}</T>{mine ? <Tag text="You" seat={view.seat} /> : null}{theirs ? <Tag text={mate} seat={other} /> : null}
            </Pressable>); })}
          <T size={15} color={C.mute} center>{c.choice.mine && c.choice.partner && c.choice.mine !== c.choice.partner ? tell("You picked different things. Talk it over, and agree.") : c.choice.mine ? `Waiting for ${mate} to agree.` : tell("This only happens if you both choose the same.")}</T>
        </View>
      ) : null}
    </View>
  );
}
const Tag = ({ text, seat }: { text: string; seat: "p1" | "p2" }) => <View style={{ borderRadius: 9, paddingHorizontal: 9, paddingVertical: 2, backgroundColor: SEAT[seat] }}><T size={14} face="bold" color="#0c1a22">{text}</T></View>;
