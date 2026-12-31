import { CHAPTER_REGISTRY, CHAPTERS } from "@tuntun/content";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { sound } from "../audio/sound";
import { tell, words } from "../lib/words";
import { partnerOf, room, useRoom } from "../state/room";
import { useTogether } from "../state/together";
import { ChatButton } from "../ui/chat";
import { Icon } from "../ui/icons";
import { Btn, Note, Panel, Rise, Row, Sheet, T, Title } from "../ui/kit";
import { SettingsBody } from "../ui/settings";
import { clock } from "../ui/together";
import { C, SEAT, useSpace } from "../ui/theme";
import { VoiceDock } from "../voice/dock";
import { act, named, speaker, useHud } from "./live";

/** What this chapter is, and who you are in it. Shown once, when it starts or is picked up again. */
export function Intro({ onDone }: { onDone(): void }) {
  const view = useRoom((s) => s.view)!, c = CHAPTERS.find((x) => x.number === view.chapter)!, entry = CHAPTER_REGISTRY[view.chapter - 1], sp = useSpace(), role = c.roles[view.role], mate = view.role === "A" ? "B" : "A", again = view.beat > 0;
  useEffect(() => { sound.play("chapter"); }, []);
  const go = <Rise delay={1000}><Btn kind="gold" title={again ? "Carry on" : "Begin"} onPress={onDone} testID="intro-go" /></Rise>;
  return (
    <View testID="intro" style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(5,11,17,0.9)" }]}>
      {/* On a phone held sideways the title and the role stand side by side, so that nothing has to be scrolled for. */}
      <ScrollView contentContainerStyle={{ flexGrow: 1, flexDirection: sp.short ? "row" : "column", alignItems: "center", justifyContent: "center", padding: 22, gap: sp.short ? 26 : 20 }}>
        <View style={{ gap: sp.short ? 10 : 20, alignItems: "center", ...(sp.short ? { flex: 1 } : null) }}>
          <Rise from={0}><T face="foundItalic" size={21} color={C.lamp} center>{again ? "You left off in" : `Chapter ${view.chapter}`}</T></Rise>
          <Rise delay={160}><Title size={sp.w < 600 || sp.short ? 33 : 50} center>{c.title}</Title></Rise>
          <Rise delay={420} style={{ maxWidth: 620 }}><T size={sp.short ? 16.5 : 18.5} center color={C.mute}>{again ? view.stage ? `${view.stage.title}, part ${view.stage.index} of ${view.stage.total}` : view.cutscene?.title ?? entry.premise : entry.premise}</T></Rise>
          {sp.short ? go : null}
        </View>
        <Rise delay={780} style={sp.short ? { flex: 1, maxWidth: 420 } : { width: "100%", maxWidth: 560 }}><Panel style={{ borderColor: SEAT[view.seat], gap: 6 }}>
          <T face="bold" size={15} color={SEAT[view.seat]}>You are</T><Title size={25}>{role.name}</Title><T size={17}>{words(role.blurb)}</T>
          {role.duties.map((d) => <Row key={d} gap={8} style={{ alignItems: "flex-start" }}><Icon name="right" size={15} color={C.lamp} /><T size={16} color={C.mute} style={{ flex: 1 }}>{words(d)}</T></Row>)}
          <T size={16} style={{ marginTop: 4 }}>{`${speaker(mate).name} is ${c.roles[mate].name.replace(/^The /, "the ")}. ${tell("Neither of you can see what the other sees, so keep talking.")}`}</T>
        </Panel></Rise>
        {sp.short ? null : go}
      </ScrollView>
    </View>
  );
}

/** A solved stage: what each of you did, and the way on. */
export function Checkpoint() {
  const st = useRoom((s) => s.view?.stage), role = useRoom((s) => s.view?.role ?? "A"), linger = useHud((h) => h.linger), sp = useSpace(), [busy, setBusy] = useState(false);
  useEffect(() => setBusy(false), [st?.id]);
  if (!st?.solved) return null;
  const go = () => { setBusy(true); void act({ type: "continue" }).finally(() => setBusy(false)); };
  if (linger === st.id) return <View pointerEvents="box-none" style={{ position: "absolute", bottom: 90, left: 0, right: 0, alignItems: "center" }}><Btn kind="gold" title="Go on together" onPress={go} busy={busy} testID="continue" /></View>;
  const mate = speaker(role === "A" ? "B" : "A").name, line = (r: "A" | "B", who: string, seat: "p1" | "p2") => <Row gap={11} style={{ alignItems: "flex-start" }}><Icon name="check" size={20} color={C.leaf} /><T size={17} style={{ flex: 1 }}><T face="bold" size={17} color={SEAT[seat]}>{`${who}. `}</T>{named(st.checkpoint[r])}</T></Row>;
  const seat = useRoom.getState().seat;
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", inset: 0, alignItems: "center", justifyContent: sp.short ? "center" : "flex-end", paddingBottom: sp.short ? 0 : 76, paddingHorizontal: 14 }}>
      <Rise from={24} style={{ width: "100%", maxWidth: 540 }}><Panel style={{ gap: 11, borderColor: C.brass }} testID="checkpoint">
        <T face="foundItalic" size={18} color={C.lamp}>{st.index === st.total ? "The last of it, together" : "Checkpoint, together"}</T>
        <Title size={26}>{named(st.checkpoint.title)}</Title>
        {line(role, "You", seat)}{line(role === "A" ? "B" : "A", mate, seat === "p1" ? "p2" : "p1")}
        <Row gap={11} style={{ alignItems: "flex-start" }}><Icon name="check" size={20} color={C.leaf} /><T size={17} style={{ flex: 1 }}><T face="bold" size={17} color={C.lamp}>Both. </T>{named(st.checkpoint.joint)}</T></Row>
        <Row gap={9} wrap><Btn kind="gold" title="Go on together" onPress={go} busy={busy} testID="continue" /><Btn title="Look around first" kind="quiet" onPress={() => useHud.setState({ linger: st.id })} /></Row>
      </Panel></Rise>
    </View>
  );
}

/** Nobody plays alone: when one of you is gone, time stops for both. */
export function Paused({ onMenu }: { onMenu(): void }) {
  const { paused, waitingFor, pausedBy, seat, lobby, link } = useRoom(), go = useRouter(), mate = partnerOf(lobby, seat), lost = link === "reconnecting" || link === "connecting";
  if (!paused && !lost) return null;
  const away = waitingFor.some((s) => s !== seat);
  return (
    <View testID="paused" style={[StyleSheet.absoluteFill, { backgroundColor: C.scrim, alignItems: "center", justifyContent: "center", padding: 20 }]}>
      <Rise style={{ width: "100%", maxWidth: 460 }}><Panel style={{ gap: 14 }}>
        <Title size={26}>{lost ? "You lost the connection" : away ? `${mate?.name ?? "Your partner"} has dropped out` : pausedBy === seat ? "Paused" : `${mate?.name ?? "Your partner"} pressed pause`}</Title>
        <T>{lost ? tell("Finding the way back. Nothing you have done is lost, and the story is waiting.") : away ? tell("The story has stopped exactly where it was. It goes on by itself as soon as they are back.") : tell("Time has stopped for both of you. Either of you can carry on.")}</T>
        <Row wrap gap={9}>{!lost && !away ? <Btn kind="gold" title="Carry on" onPress={() => room.pause(false)} testID="resume" /> : null}<Btn title="Menu" onPress={onMenu} />{away || lost ? <Btn title="Back to the map" kind="quiet" onPress={() => go.replace("/map")} /> : null}</Row>
        {lost ? null : <Row gap={8} wrap><VoiceDock compact /><ChatButton /></Row>}
      </Panel></Rise>
    </View>
  );
}

export function Menu({ open, onClose }: { open: boolean; onClose(): void }) {
  const { lobby, seat, view } = useRoom(), go = useRouter(), mate = partnerOf(lobby, seat), voted = !!lobby?.leaveVotes.includes(seat), asked = !!mate && !!lobby?.leaveVotes.includes(mate.seat), [tab, setTab] = useState<"menu" | "settings">("menu");
  useEffect(() => { if (open) setTab("menu"); }, [open]);
  const load = useTogether((t) => t.load);
  return (
    <Sheet open={open} onClose={onClose} title={tab === "menu" ? "Paused" : "Settings"} testID="menu-sheet">
      {tab === "settings" ? <><SettingsBody /><Btn title="Back to the menu" icon="back" onPress={() => setTab("menu")} /></> : <>
        {view ? <T color={C.mute}>{`${CHAPTERS.find((c) => c.number === view.chapter)!.title}. ${view.stage ? `Part ${view.stage.index} of ${view.stage.total}, ` : ""}${clock(view.gt)} played.`}</T> : null}
        <Btn kind="gold" title="Carry on" onPress={onClose} testID="menu-resume" />
        <Btn title="Settings" icon="gear" onPress={() => setTab("settings")} testID="menu-settings" />
        <Btn title={voted ? `Waiting for ${mate?.name ?? "your partner"} to agree` : asked ? `Agree to stop here (${mate?.name} asked)` : "Stop here and go to the lobby"} icon="flag" onPress={() => room.voteLeave(!voted)} testID="vote-leave" />
        <T size={15} color={C.mute}>{tell("The chapter is saved at every checkpoint. Going to the lobby needs you both; you can also slip out to the map on your own, and the story waits for you.")}</T>
        <Btn kind="quiet" title="Slip out to the map" onPress={() => { onClose(); void load(); go.replace("/map"); }} testID="to-map" />
      </>}
    </Sheet>
  );
}
export function NoWorld() { return <View style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center", padding: 24 }]}><Note tone="bad">This browser would not start 3D graphics. Turn on hardware acceleration in its settings, or try another browser.</Note></View>; }
