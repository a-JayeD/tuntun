import { ACHIEVEMENTS, CHAPTER_REGISTRY, CHAPTERS } from "@tuntun/content";
import type { ChapterCard } from "@tuntun/protocol";
import { useIsFocused, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import Animated, { type SharedValue, useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { WebGLRenderer } from "three";
import { sound } from "../audio/sound";
import { words } from "../lib/words";
import { TOUCH } from "../lib/platform";
import { partnerOf, room, useRoom } from "../state/room";
import { useSession, useSettings } from "../state/session";
import { useTogether } from "../state/together";
import { Icon } from "../ui/icons";
import { Btn, IconBtn, Note, Panel, Rise, Row, T, Title, useTask } from "../ui/kit";
import { Thread } from "../ui/thread";
import { JoinByCode, NewJourney, clock } from "../ui/together";
import { C, SEAT, useSkin, useSpace } from "../ui/theme";
import { VoiceDock } from "../voice/dock";
import { Atlas } from "../world/atlas";
import { Canvas3D } from "../world/Canvas3D";
import type { Quality } from "../world/materials";

const make = (gl: WebGLRenderer, q: Quality) => new Atlas(gl, q);
const FRESH: ChapterCard[] = CHAPTER_REGISTRY.map((c) => ({ number: c.number, status: c.status === "upcoming" ? "upcoming" : c.number === 1 ? "unlocked" : "locked", stage: null, completions: 0, bestMs: null, mistakes: null }));

export default function MapScreen() {
  const go = useRouter(), sp = useSpace(), i = useSafeAreaInsets(), front = useIsFocused(), { graphics, access } = useSettings(), me = useSession((x) => x.me)!, { active, campaign, duos, invites, load, loaded } = useTogether(), { lobby, seat, link, problem } = useRoom(), task = useTask();
  const cards = campaign?.chapters ?? FRESH, atlas = useRef<Atlas | null>(null), pos = useSharedValue<number[]>([]), duo = duos.find((d) => d.id === active) ?? null, partner = partnerOf(lobby, seat);
  const next = useMemo(() => cards.find((c) => c.status === "in-progress") ?? cards.find((c) => c.status === "unlocked") ?? cards.filter((c) => c.status === "complete").at(-1) ?? cards[0], [cards]);
  const [picked, setPicked] = useState<number | null>(null), n = picked ?? next.number, card = cards[n - 1], entry = CHAPTER_REGISTRY[n - 1], [sheet, setSheet] = useState(true);
  useEffect(() => { void task.run(load); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const beside = sp.wide || (sp.short && sp.w > 640);
  const inset = beside ? { x: 0.38, y: 0 } : { x: 0, y: sheet ? 0.42 : 0.06 };
  const sync = () => { const a = atlas.current; if (!a) return; a.still = access.reduceMotion; a.set(cards); a.inset = inset; if (a.picked !== n) a.pick(n); };
  useEffect(sync);
  const ready = useCallback((a: Atlas) => { atlas.current = a; a.picked = 0; sync(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const size = useRef({ w: 1, h: 1 }), g = useRef({ x: 0, y: 0, moved: 0, pinch: 0 });
  const choose = (k: number) => { sound.ui("open"); setPicked(k); setSheet(true); };
  const alone = loaded && !duos.length;
  const c = CHAPTERS.find((x) => x.number === n);
  // The one thing to do here. On a small screen it comes first, so that nobody has to scroll to find it.
  const open = card.status !== "locked" && card.status !== "upcoming", act = duo ? <Btn kind="gold" testID="to-lobby" title={lobby?.phase === "playing" ? "Return to the story" : card.status === "in-progress" ? "Carry on together" : duo.partner ? "Meet in the lobby" : "Invite your partner"} onPress={() => { if (lobby?.phase === "playing") return go.push("/play"); room.select({ chapter: n }); go.push("/lobby"); }} /> : <Btn kind="gold" title="Choose who to travel with" onPress={() => go.push("/together")} />;
  return (
    <View style={{ flex: 1, backgroundColor: C.deep }}>
      <Canvas3D active={front} make={make} quality={graphics.quality} onReady={ready} onFrame={(a) => { pos.value = a.labels().flatMap((l) => [l.x, l.y, l.behind ? 0 : 1]); }} />
      <View testID="atlas" style={StyleSheet.absoluteFill} onLayout={(e) => { size.current = { w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height }; }} onStartShouldSetResponder={() => true}
        onResponderGrant={(e) => { g.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY, moved: 0, pinch: 0 }; }}
        onResponderMove={(e) => { const t = e.nativeEvent.touches; if (t.length > 1) { const d = Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY); if (g.current.pinch) atlas.current?.dolly(g.current.pinch / d); g.current.pinch = d; g.current.moved = 99; return; } const x = e.nativeEvent.pageX, y = e.nativeEvent.pageY, dx = x - g.current.x, dy = y - g.current.y; g.current.moved += Math.abs(dx) + Math.abs(dy); if (g.current.moved > 6) atlas.current?.drag(dx / size.current.w, dy / size.current.h); g.current.x = x; g.current.y = y; }}
        onResponderRelease={(e) => { if (g.current.moved > 6) return; const k = atlas.current?.hit((e.nativeEvent.locationX / size.current.w) * 2 - 1, -(e.nativeEvent.locationY / size.current.h) * 2 + 1); if (k) choose(k); }}
        {...(TOUCH ? {} : { onWheel: (e: any) => atlas.current?.dolly(e.deltaY > 0 ? 1.07 : 0.935) } as object)} />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: "hidden" }]}>{CHAPTER_REGISTRY.map((x, k) => <Pin key={x.number} i={k} pos={pos} on={x.number === n} name={x.number === n || sp.w > 700 ? x.station.name : ""} card={cards[k]} />)}</View>

      <Row style={{ position: "absolute", top: 10 + i.top, left: 12 + i.left, right: 12 + i.right, justifyContent: "space-between", alignItems: "flex-start" }}>
        <Panel pad={8} style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingRight: 12, borderRadius: 40 }}>
          <Thread me={{ look: me.look, seat, here: true }} them={partner ? { look: partner.look, seat: partner.seat, here: partner.online } : null} size={sp.w < 420 ? 38 : 44} span={sp.w < 420 ? 40 : 66} />
          {sp.w > 520 ? <View style={{ maxWidth: 190 }}><T face="bold" size={15.5} numberOfLines={1}>{partner ? partner.name : duo ? "Waiting for your partner" : "Travelling alone"}</T><T size={13.5} color={C.mute}>{partner ? partner.online ? "Here now" : "Away" : duo ? "They haven't joined yet" : "This story takes two"}</T></View> : null}
          <IconBtn icon="user" label="Who you travel with" size={38} bare badge={invites.length} onPress={() => go.push("/together")} testID="open-together" />
        </Panel>
        <Row gap={8}><IconBtn icon="album" label="Shared album" onPress={() => go.push("/album")} testID="open-album" /><IconBtn icon="flag" label="Your progress" onPress={() => go.push("/progress")} testID="open-progress" /><IconBtn icon="gear" label="Settings" onPress={() => go.push("/settings")} testID="open-settings" /></Row>
      </Row>
      {duo?.partner ? <View style={{ position: "absolute", left: 12 + i.left, top: 80 + i.top }}><VoiceDock compact={!sp.wide} /></View> : null}
      {link === "reconnecting" || link === "replaced" || link === "failed" ? <Rise style={{ position: "absolute", top: 80 + i.top, alignSelf: "center", maxWidth: 420 }}><Note tone={link === "reconnecting" ? "info" : "bad"}>{link === "reconnecting" ? "Finding your way back to your journey." : problem}</Note>{link !== "reconnecting" && active ? <Btn small title="Reconnect here" style={{ marginTop: 8 }} onPress={() => room.join(active)} /> : null}</Rise> : null}

      <View pointerEvents="box-none" style={beside ? { position: "absolute", right: 16 + i.right, top: (sp.short ? 62 : 72) + i.top, bottom: (sp.short ? 10 : 16) + i.bottom, width: Math.min(400, sp.w * 0.48), justifyContent: "center" } : { position: "absolute", left: 10, right: 10, bottom: 10 + i.bottom, maxHeight: sp.h * 0.56 }}>
        {!sheet ? <Btn title={`${n}. ${entry.title}`} icon="up" onPress={() => setSheet(true)} /> : (
          <Rise key={alone ? "alone" : n}><Panel pad={0} style={{ maxHeight: beside ? sp.h - (sp.short ? 74 : 100) - i.top - i.bottom : sp.h * 0.56, overflow: "hidden" }} testID="chapter-sheet">
            <ScrollView contentContainerStyle={sp.short ? { padding: 14, gap: 9 } : { padding: 20, gap: 12 }}>
              {alone ? <>
                <Title size={sp.short ? 20 : 25}>Who's on the other end?</Title>
                {sp.short ? null : <T color={C.mute}>Every chapter needs two people, each on their own screen, each knowing half of what is going on.</T>}
                <NewJourney onMade={() => go.push("/together")} /><JoinByCode />
              </> : <>
                <Row style={{ justifyContent: "space-between" }}><T face="bold" size={14.5} color={C.lamp} style={{ flex: 1 }}>{entry.station.name}</T><Row gap={2}><IconBtn icon="left" label="Previous chapter" size={36} bare onPress={() => setPicked(n > 1 ? n - 1 : cards.length)} testID="chapter-prev" /><IconBtn icon="right" label="Next chapter" size={36} bare onPress={() => setPicked(n < cards.length ? n + 1 : 1)} testID="chapter-next" />{sp.wide ? null : <IconBtn icon="down" label="Hide details" size={36} bare onPress={() => setSheet(false)} />}</Row></Row>
                <Title size={sp.short ? 22 : 27}>{entry.title}</Title>
                <T face="medium" size={15.5} color={C.mute}>{`Chapter ${n} · ${entry.category}`}</T>
                {sp.short && open ? act : null}
                <T size={17}>{entry.premise}</T>
                {card.status === "upcoming" ? <View style={{ gap: 8 }}><Note>This chapter is planned, not built yet. It can't be played.</Note><T size={15.5} color={C.mute}>{entry.connection}</T></View>
                  : card.status === "locked" ? <Row gap={9}><Icon name="lock" size={19} color={C.mute} /><T color={C.mute} style={{ flex: 1 }}>{`This station answers once you have finished chapter ${entry.unlock.requires}.`}</T></Row>
                  : <>
                    {card.status === "complete" ? <Row gap={14} wrap><Fact icon="check" text={card.completions > 1 ? `Finished ${card.completions} times` : "Finished"} />{card.bestMs ? <Fact icon="clock" text={`Best ${clock(card.bestMs)}`} /> : null}</Row> : null}
                    {c ? <View style={{ gap: 7 }}>{(["A", "B"] as const).map((r) => <Row key={r} gap={9} style={{ alignItems: "flex-start" }}><View style={{ width: 9, height: 9, borderRadius: 5, marginTop: 7, backgroundColor: r === "A" ? SEAT.p1 : SEAT.p2 }} /><T size={16} style={{ flex: 1 }}><T face="bold" size={16}>{c.roles[r].name}. </T>{words(c.roles[r].blurb)}</T></Row>)}</View> : null}
                    {sp.short ? null : act}
                  </>}
              </>}
              {task.error ? <Note tone="bad">{task.error}</Note> : null}
            </ScrollView>
          </Panel></Rise>)}
      </View>
    </View>
  );
}
const Fact = ({ icon, text }: { icon: string; text: string }) => <Row gap={6}><Icon name={icon} size={17} color={C.leaf} /><T size={15.5}>{text}</T></Row>;
/** A nameplate that follows its island. Moves on the UI thread, outside React. */
function Pin({ i, pos, on, name, card }: { i: number; pos: SharedValue<number[]>; on: boolean; name: string; card: ChapterCard }) {
  const { w, h } = useSpace(), s = useSkin(), open = card.status !== "locked" && card.status !== "upcoming";
  const st = useAnimatedStyle(() => { const p = pos.value, x = p[i * 3] ?? -1, y = p[i * 3 + 1] ?? -1; return { opacity: p[i * 3 + 2] && x > 0.01 && x < 0.99 && y > 0.05 && y < 0.98 ? 1 : 0, transform: [{ translateX: x * w - 80 }, { translateY: y * h }] }; });
  return (
    <Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[{ position: "absolute", left: 0, top: 0, width: 160, alignItems: "center" }, st]}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 7, paddingVertical: 3, paddingLeft: 4, paddingRight: name ? 11 : 4, borderRadius: 16, borderWidth: 1, borderColor: on ? C.brass : "transparent", backgroundColor: on ? s.panelSolid : open ? "rgba(9,20,31,0.82)" : "rgba(9,20,31,0.5)" }}>
        <View style={{ width: 23, height: 23, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: card.status === "complete" ? C.brass : open ? "#2b5163" : "#1b2f3c" }}><T face="heavy" size={13} color={card.status === "complete" ? "#231705" : open ? C.text : C.dim}>{card.number}</T></View>
        {name ? <T size={14} face="bold" color={open ? C.text : C.dim} numberOfLines={1}>{name}</T> : null}
      </View>
    </Animated.View>
  );
}
void ACHIEVEMENTS;
