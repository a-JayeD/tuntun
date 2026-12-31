import { EMOTES } from "@tuntun/protocol";
import { memo, useEffect, useRef, useState } from "react";
import { Animated as RN, Pressable, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { type SharedValue, useAnimatedStyle } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { sound } from "../audio/sound";
import { TOUCH } from "../lib/platform";
import { spoken, tell, words } from "../lib/words";
import { partnerOf, room, useRoom } from "../state/room";
import { useSession, useSettings } from "../state/session";
import { ChatSheet } from "../ui/chat";
import { Journal, Keepsakes } from "../ui/documents";
import { Icon } from "../ui/icons";
import { Btn, IconBtn, Note, Panel, Rise, Row, Sheet, T, Title, plain } from "../ui/kit";
import { Thread } from "../ui/thread";
import { C, SEAT, useSkin, useSpace } from "../ui/theme";
import { TalkButton, VoiceDock } from "../voice/dock";
import { Stick } from "./Stick";
import { gameNow, named, speaker, usable, operate, useHud } from "./live";
import { PanelHost, StripHost, panelWidth, usePanelOpen } from "./panels";
import { cap } from "./panels/parts";

const set = useHud.setState;
export function Hud({ onMenu }: { onMenu(): void }) {
  const view = useRoom((s) => s.view)!, lobby = useRoom((s) => s.lobby), seat = useRoom((s) => s.seat), unread = useRoom((s) => s.unread), me = useSession((s) => s.me)!, i = useSafeAreaInsets(), sp = useSpace(), { controls } = useSettings(), st = view.stage!, panel = useHud((h) => h.panel);
  const mate = partnerOf(lobby, seat), small = Math.min(sp.w, sp.h) < 520, narrow = sp.w < 620, ready = useHint(), seen = useRef(view.journal.length), fresh = view.journal.length > seen.current, lock = !!(st.view as { lockMove?: boolean }).lockMove, side = !!panel && sp.w > sp.h, below = !!panel && !side;
  const right = controls.stick === "right", tools = small ? 40 : 46;
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", left: i.left, right: i.right, top: i.top, bottom: i.bottom }}>
      <Row style={{ position: "absolute", left: 10, right: 10, top: 10, alignItems: "flex-start", justifyContent: "space-between" }} gap={8}>
        <View pointerEvents="box-none" style={{ gap: 7, maxWidth: narrow ? 168 : 250 }}>
          <Panel pad={6} style={{ flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 34, paddingRight: 12, alignSelf: "flex-start" }}><Thread me={{ look: me.look, seat, here: true }} them={mate ? { look: mate.look, seat: mate.seat, here: mate.online } : null} size={small ? 32 : 40} span={small ? 30 : 46} />{narrow ? null : <View style={{ maxWidth: 110 }}><T face="bold" size={14.5} numberOfLines={1}>{mate?.name ?? "Partner"}</T><T size={12.5} color={C.mute} numberOfLines={1}>{!mate?.online ? "Away" : st.partnerScene === st.scene ? "With you" : st.contributed[view.role === "A" ? "B" : "A"] ? "Has pitched in" : "In another room"}</T></View>}</Panel>
          {small ? <VoiceDock compact /> : null}
        </View>
        {narrow || side ? null : <Objective />}
        <Row gap={small ? 5 : 7}>
          <View><IconBtn icon="hint" label="Ask Tuntun for a hint" size={tools} on={ready} onPress={() => set({ sheet: "hints" })} testID="open-hints" />{ready ? <Pulse /> : null}</View>
          <IconBtn icon="book" label="Journal" size={tools} badge={fresh ? view.journal.length - seen.current : 0} onPress={() => { seen.current = view.journal.length; set({ sheet: "journal" }); }} testID="open-journal" />
          <IconBtn icon="bag" label="Shared bag" size={tools} onPress={() => set({ sheet: "bag" })} testID="open-bag" />
          <IconBtn icon="chat" label="Text chat and quick phrases" size={tools} badge={unread} onPress={() => set({ sheet: "chat" })} testID="open-chat" />
          <IconBtn icon="pause" label="Pause" size={tools} onPress={onMenu} testID="open-menu" />
        </Row>
      </Row>
      {narrow ? <View pointerEvents="box-none" style={{ position: "absolute", top: 64, left: 10, right: 10 }}><View pointerEvents="none" style={{ height: 58 }} />{below ? null : <Objective />}</View> : null}
      {side && !small ? <View pointerEvents="box-none" style={{ position: "absolute", top: 10, left: 258, right: panelWidth(sp.w) + 20, alignItems: "center" }}><Objective /></View> : null}
      {side || below ? null : <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, bottom: TOUCH ? (narrow ? 146 : small ? 14 : 82) : small ? 74 : 82, alignItems: "center" }}><Caption /><StripHost /></View>}

      {small ? null : <View style={{ position: "absolute", left: 14, bottom: TOUCH && !right ? 170 : 14 }}><VoiceDock /></View>}
      {TOUCH && !lock && !below ? <View style={{ position: "absolute", bottom: 14, ...(right && !side ? { right: 18 } : { left: 18 }) }}><Stick /></View> : null}
      {below ? null : <View pointerEvents="box-none" style={{ position: "absolute", bottom: TOUCH ? 22 : 16, ...(side ? { left: TOUCH ? 170 : "24%" } : TOUCH ? (right ? { left: 18 } : { right: 18 }) : { left: 0, right: 0, alignItems: "center" as const }), gap: 10, alignItems: TOUCH ? (right ? "flex-start" : "flex-end") : "center" }}>
        {TOUCH ? <Row gap={10}><TalkButton size={62} /><Emotes /></Row> : null}
        <ActionButton />
      </View>}
      {!TOUCH && !side ? <View style={{ position: "absolute", right: 14, bottom: 14 }}><Row><TalkButton size={58} /><Emotes /></Row></View> : null}
      {side || below ? <View pointerEvents="none" style={{ position: "absolute", left: 0, right: side ? panelWidth(sp.w) + 10 : 0, alignItems: "center", ...(below ? { top: 122 } : { bottom: 92 }) }}><Caption /></View> : null}
      <PanelHost />
      <Sheets />
    </View>
  );
}

/* ------------------------------------------------------------- Objective */
const Objective = memo(function Objective() {
  const view = useRoom((s) => s.view)!, st = view.stage!, [open, setOpen] = useState(true), [both, setBoth] = useState(false), sp = useSpace(), small = Math.min(sp.w, sp.h) < 520;
  useEffect(() => { setOpen(true); setBoth(false); if (!small) return; const t = setTimeout(() => setOpen(false), 9000); return () => clearTimeout(t); }, [st.id, small]);
  const mate = speaker(view.role === "A" ? "B" : "A").name;
  return (
    <Pressable testID="objective" accessibilityRole="button" accessibilityLabel={plain(`${words(st.title)}. ${named(st.objective)}`)} accessibilityHint="Shows what your partner is trying to do" onPress={() => { sound.ui("tap"); if (!open) setOpen(true); else if (!both) setBoth(true); else { setBoth(false); if (small) setOpen(false); } }} style={{ flexShrink: 1, alignItems: "center" }}>
      <Panel pad={0} style={{ paddingVertical: 8, paddingHorizontal: 16, maxWidth: 520 }}>
        <T face="display" size={small ? 16 : 18.5} center numberOfLines={1}>{st.title}</T>
        {open ? <T size={small ? 14.5 : 16} center style={{ marginTop: 2 }}>{named(st.objective)}</T> : null}
        {open && both ? <T size={small ? 14 : 15.5} center color={C.tide} style={{ marginTop: 5 }}>{`${mate}: ${named(st.partnerObjective)}`}</T> : null}
        {st.clue && open ? <Row gap={7} style={{ marginTop: 6, justifyContent: "center" }}><Icon name="star" size={15} color={C.lamp} /><T size={14.5} face="foundItalic" color={C.lamp} style={{ flexShrink: 1 }}>{named(st.clue)}</T></Row> : null}
      </Panel>
    </Pressable>
  );
});

/* ------------------------------------------------------------- What is in reach */
const KEYLESS = TOUCH;
function ActionButton() {
  const { w, short } = useSpace(), focus = useHud((h) => h.focus), busy = useHud((h) => h.busy), panel = useHud((h) => h.panel), view = useRoom((s) => s.view)!, s = useSkin(), on = usable(focus, view) && !(panel && focus?.id === panel.id && !focus.act);
  const holding = focus?.act?.type === "hold" && (view.stage?.view as { holding?: string })?.holding === "me", label = holding ? "Let go of the door" : cap(focus?.label ?? "");
  const tap = Gesture.Tap().runOnJS(true).maxDuration(2000).onEnd((_e, ok) => { if (ok) operate(useHud.getState().focus); });
  if (!on || !focus) return null;
  const go = busy?.id === focus.id;
  return (
    <Rise key={focus.id} from={8}>
      <GestureDetector gesture={tap}>
        <View testID="action" accessible accessibilityRole="button" accessibilityLabel={spoken(label)} onAccessibilityAction={() => operate(focus)} accessibilityActions={[{ name: "activate" }]} style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 56, maxWidth: short ? Math.max(170, w * 0.3 - 20) : 300, paddingHorizontal: 18, borderRadius: 28, borderWidth: 2, borderColor: C.lamp, backgroundColor: s.panelSolid, overflow: "hidden" }}>
          {go ? <Fill ms={busy!.ms} /> : null}
          {KEYLESS ? <Icon name={focus.goto ? "right" : focus.act ? "point" : "eye"} size={22} color={C.lamp} /> : <View style={{ minWidth: 26, height: 26, borderRadius: 6, borderWidth: 1.5, borderColor: C.lamp, alignItems: "center", justifyContent: "center" }}><T face="heavy" size={15} color={C.lamp}>E</T></View>}
          <T face="bold" size={17} style={{ flexShrink: 1 }}>{label}</T>
        </View>
      </GestureDetector>
    </Rise>
  );
}
function Fill({ ms }: { ms: number }) { const v = useRef(new RN.Value(0)).current; useEffect(() => { RN.timing(v, { toValue: 1, duration: ms, useNativeDriver: false }).start(); }, [ms, v]); return <RN.View style={{ position: "absolute", left: 0, top: 0, bottom: 0, backgroundColor: "rgba(217,164,65,0.4)", width: v.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) }} />; }
function Emotes() {
  const open = useHud((h) => h.gestures), setOpen = (gestures: boolean) => set({ gestures });
  return <View style={{ alignItems: "flex-end" }}>{open ? <Rise from={8} style={{ position: "absolute", bottom: 54, right: 0 }}><Panel pad={7} style={{ flexDirection: "row", flexWrap: "wrap", width: 162, gap: 6 }}>{EMOTES.map((e) => <IconBtn key={e} icon={e} label={e} size={44} bare onPress={() => { room.emote(e); setOpen(false); }} />)}</Panel></Rise> : null}<IconBtn icon="wave" label="Gestures" size={46} on={open} onPress={() => setOpen(!open)} testID="emotes" /></View>;
}
function Pulse() {
  const v = useRef(new RN.Value(0)).current, { still } = useSkin();
  useEffect(() => { if (still) return; const a = RN.loop(RN.timing(v, { toValue: 1, duration: 1500, useNativeDriver: false })); a.start(); return () => a.stop(); }, [still, v]);
  return <RN.View pointerEvents="none" style={{ position: "absolute", inset: -2, borderRadius: 40, borderWidth: 2, borderColor: C.lamp, opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.8, 0] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.5] }) }] }} />;
}
/** True once the wait is over and there is still something Tuntun can suggest. */
export function useHint() {
  const st = useRoom((s) => s.view?.stage), [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(t); }, []);
  return !!st && !st.solved && st.hintsLeft > 0 && gameNow() >= st.hintReadyAt;
}
function Caption() { const c = useHud((h) => h.caption), s = useSkin(); return c ? <View pointerEvents="none" accessibilityLiveRegion="polite" style={{ backgroundColor: s.panelSolid, borderRadius: 8, paddingVertical: 4, paddingHorizontal: 11, marginBottom: 8 }}><T size={14.5} color={C.mute}>{`[${words(c)}]`}</T></View> : null; }

/* ------------------------------------------------------------- Speech */
export function Bubbles({ spots }: { spots: SharedValue<number[]> }) { const list = useHud((h) => h.bubbles); return <View pointerEvents="none" style={{ position: "absolute", inset: 0 }}>{list.map((b) => <Bubble key={b.id} id={b.id} who={b.who} text={b.text} spots={spots} />)}</View>; }
function Bubble({ id, who, text, spots }: { id: number; who: string; text: string; spots: SharedValue<number[]> }) {
  const { w, h } = useSpace(), sp = speaker(who), side = usePanelOpen() && w > h ? panelWidth(w) + 10 : 0, W = Math.min(270, w * 0.62, w - side - 24);
  const st = useAnimatedStyle(() => { const s = spots.value; let x = 0.5, y = 0.66; for (let i = 0; i < s.length; i += 3) if (s[i] === id) { x = s[i + 1]; y = s[i + 2]; } return { transform: [{ translateX: Math.max(8, Math.min(w - side - W - 8, x * w - W / 2)) }, { translateY: y * h }] }; });
  return (
    <Animated.View style={[{ position: "absolute", left: 0, top: 0, width: W, height: 0, justifyContent: "flex-end", alignItems: "center" }, st]}>
      <Rise from={8}><View accessibilityLiveRegion="polite" style={{ backgroundColor: C.paper, borderRadius: 14, paddingVertical: 8, paddingHorizontal: 13, borderBottomWidth: 3, borderColor: sp.seat ? SEAT[sp.seat] : C.brass }}>{sp.name ? <T size={13} face="bold" color={C.inkSoft}>{sp.name}</T> : null}<T size={16} color={C.ink} raw>{named(text)}</T></View></Rise>
      <View style={{ width: 12, height: 12, backgroundColor: C.paper, transform: [{ rotate: "45deg" }], marginTop: -8, marginBottom: 6 }} />
    </Animated.View>
  );
}

/* ------------------------------------------------------------- Sheets */
function Sheets() {
  const sheet = useHud((h) => h.sheet), view = useRoom((s) => s.view)!, close = () => set({ sheet: null }), st = view.stage!, ready = useHint(), items = Object.entries(view.inv).filter(([, n]) => n > 0), wait = Math.max(0, Math.ceil((st.hintReadyAt - gameNow()) / 1000));
  return (
    <>
      <ChatSheet open={sheet === "chat"} onClose={close} />
      <Sheet open={sheet === "journal"} onClose={close} title="Chapter journal" testID="journal-sheet" width={640}><Journal ids={view.journal} chapter={view.chapter} /></Sheet>
      <Sheet open={sheet === "bag"} onClose={close} title="Shared bag" testID="bag-sheet">
        {items.length ? <Row wrap gap={9}>{items.map(([k, n]) => <Row key={k} gap={9} style={{ borderRadius: 11, borderWidth: 1, borderColor: C.line, paddingVertical: 9, paddingHorizontal: 13 }}><T face="heavy" size={19} color={C.lamp}>{n}</T><T>{k[0].toUpperCase() + k.slice(1)}</T></Row>)}</Row> : <T color={C.mute}>Empty for now. Whatever either of you picks up appears here for both.</T>}
        <Title size={20}>Keepsakes in this chapter</Title><Keepsakes ids={view.keepsakes} chapter={view.chapter} />
      </Sheet>
      <Sheet open={sheet === "hints"} onClose={close} title="Tuntun has an idea" testID="hints-sheet" foot={st.hintsLeft > 0 && !st.solved ? <Btn kind="gold" icon="hint" title={ready ? st.hints.length ? "One more hint" : "Give me a hint" : `Tuntun is thinking, ${wait} s`} disabled={!ready} onPress={() => { sound.ui("hint"); void room.act({ type: "hint" }); }} testID="hint" /> : undefined}>
        <T color={C.mute}>{tell("Hints are only about your half. Your partner has different ones.")}</T>
        {st.hints.map((h, k) => <Panel key={k} pad={14}><T size={18}>{named(h)}</T></Panel>)}
        {!st.hints.length ? <T>{named(st.objective)}</T> : null}
        {st.hintsLeft === 0 ? <Note>{tell("That was the last hint for this part.")}</Note> : null}
      </Sheet>
    </>
  );
}
