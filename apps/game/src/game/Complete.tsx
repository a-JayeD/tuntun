import { ACHIEVEMENTS, CHAPTER_REGISTRY, CHAPTERS, KEEPSAKES } from "@tuntun/content";
import { useRouter } from "expo-router";
import { useEffect, useRef } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { sound } from "../audio/sound";
import { partnerOf, room, useRoom } from "../state/room";
import { useSession } from "../state/session";
import { useTogether } from "../state/together";
import { Balance } from "../ui/balance";
import { choiceText } from "../ui/documents";
import { Icon } from "../ui/icons";
import { Btn, Panel, Rise, Row, T, Title } from "../ui/kit";
import { StudioView } from "../ui/studio";
import { clock, unquoted } from "../ui/together";
import { C, useSpace } from "../ui/theme";
import { VoiceDock } from "../voice/dock";
import type { Studio } from "../world/studio";

export function Complete() {
  const { result: r, lobby, seat, view } = useRoom(), go = useRouter(), sp = useSpace(), i = useSafeAreaInsets(), stage = useRef<Studio | null>(null), load = useTogether((t) => t.load), wide = sp.wide || (sp.w > sp.h && sp.w > 640), mate = partnerOf(lobby, seat), me = useSession((s) => s.me);
  useEffect(() => { void load(); void useSession.getState().boot(); const t = [setTimeout(() => { sound.play("solve"); stage.current?.play(0, "cheer" as never, 3); stage.current?.play(1, "cheer" as never, 3); }, 700)]; return () => t.forEach(clearTimeout); }, [load]);
  if (!r) return null;
  const c = CHAPTERS.find((x) => x.number === r.chapter)!, next = CHAPTER_REGISTRY.find((x) => x.number === r.chapter + 1) ?? null, // open by now, even if it was open before
     people = (["p1", "p2"] as const).map((k) => { const m = lobby?.members.find((x) => x.seat === k); return m ? { look: m.look, here: m.online, face: "happy" as const } : null; }), names = { p1: lobby?.members.find((m) => m.seat === "p1")?.name ?? "", p2: lobby?.members.find((m) => m.seat === "p2")?.name ?? "" };
  const chosen = Object.entries(view?.flags ?? {}).flatMap(([k, v]) => { const t = choiceText(k, v); return t && t.chapter === r.chapter ? [t] : []; }), kept = KEEPSAKES.filter((k) => k.chapter === r.chapter && r.keepsakes.includes(k.id));
  void me;
  return (
    <View style={{ flex: 1, backgroundColor: C.night }} testID="complete">
      <StudioView people={people} inset={wide ? { x: 0.42, y: 0 } : { x: 0, y: 0.62 }} onStage={(s) => { stage.current = s; }} />
      <View style={{ position: "absolute", left: 12 + i.left, top: 12 + i.top }}><VoiceDock compact={sp.w < 560} /></View>
      <Panel pad={0} style={[{ position: "absolute", overflow: "hidden" }, wide ? { right: 16 + i.right, top: 16 + i.top, bottom: 16 + i.bottom, width: Math.min(480, sp.w * 0.5) } : { left: 0, right: 0, bottom: 0, height: sp.h * 0.62, borderBottomLeftRadius: 0, borderBottomRightRadius: 0, paddingBottom: i.bottom }]}>
        <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
          <Rise><T face="foundItalic" size={19} color={C.lamp}>{`You finished chapter ${r.chapter}, together`}</T><Title size={30}>{c.title}</Title></Rise>
          <Row gap={18} wrap><Fact icon="clock" text={clock(r.ms)} /><Fact icon="star" text={r.mistakes === 0 ? "Not one mistake" : r.mistakes === 1 ? "One mistake" : `${r.mistakes} mistakes`} /><Fact icon="hint" text={r.hints === 0 ? "No hints" : r.hints === 1 ? "One hint" : `${r.hints} hints`} /></Row>
          <Balance p1={r.contributions.p1} p2={r.contributions.p2} names={names} />
          {chosen.map((x) => <T key={x.prompt} face="foundItalic" size={18}>{`Together you chose: “${unquoted(x.label)}”`}</T>)}
          {kept.map((k) => <Row key={k.id} gap={11} style={{ alignItems: "flex-start" }}><Icon name="star" color={C.lamp} size={20} /><View style={{ flex: 1 }}><T face="bold">{k.name}</T><T size={16} color={C.mute}>{k.text}</T></View></Row>)}
          {ACHIEVEMENTS.filter((a) => r.achievements.includes(a.id)).map((a) => <Row key={a.id} gap={11} style={{ alignItems: "flex-start" }}><Icon name="cheer" color={C.leaf} size={20} /><View style={{ flex: 1 }}><T face="bold">{a.name}</T><T size={16} color={C.mute}>{a.text}</T></View></Row>)}
          {r.outfits.length ? <T>{`New clothes to try on: ${r.outfits.join(", ")}.`}</T> : null}
          {next ? <View style={{ borderTopWidth: 1, borderColor: C.line, paddingTop: 14, gap: 4 }}><T face="bold" size={15} color={C.lamp}>{next.status === "upcoming" ? "Another light on the map" : r.unlocked ? "Another station has answered" : "Next chapter"}</T><Title size={22}>{next.title}</Title><T size={16} color={C.mute}>{next.status === "upcoming" ? "This chapter is planned, not built yet." : next.premise}</T></View> : null}
        </ScrollView>
        <Row gap={sp.short ? 7 : 9} wrap style={{ padding: sp.short ? 9 : 14, borderTopWidth: 1, borderColor: C.line }}><Btn small={sp.short} kind="gold" title={next && next.status !== "upcoming" ? "On to the next chapter" : "Back to the lobby"} onPress={() => room.toLobby()} disabled={!mate} testID="to-lobby" style={{ flexGrow: 1 }} /><Btn small={sp.short} title={sp.short ? "Album" : "Shared album"} icon="album" onPress={() => go.push("/album")} /><Btn small={sp.short} title="Map" icon="map" onPress={() => { room.toLobby(); go.replace("/map"); }} testID="complete-map" /></Row>
      </Panel>
    </View>
  );
}
const Fact = ({ icon, text }: { icon: string; text: string }) => <Row gap={7}><Icon name={icon} size={19} color={C.lamp} /><T face="bold">{text}</T></Row>;
