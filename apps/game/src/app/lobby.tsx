import { CHAPTER_REGISTRY, CHAPTERS } from "@tuntun/content";
import { type Difficulty, otherSeat } from "@tuntun/engine";
import { useRouter } from "expo-router";
import { useEffect, useRef } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EMOTES } from "@tuntun/protocol";
import { api } from "../lib/api";
import { fill } from "../lib/fullscreen";
import { TOUCH } from "../lib/platform";
import { words } from "../lib/words";
import { meOf, partnerOf, room, roomBus, useRoom } from "../state/room";
import { useTogether } from "../state/together";
import { ChatButton } from "../ui/chat";
import { Icon } from "../ui/icons";
import { Btn, IconBtn, Note, Panel, Pick, Row, T, Title, useTask } from "../ui/kit";
import { StudioView } from "../ui/studio";
import { InviteCardView, clock } from "../ui/together";
import { C, SEAT, useSpace } from "../ui/theme";
import { VoiceDock } from "../voice/dock";
import type { Studio } from "../world/studio";

const HOW: Record<Difficulty, string> = { casual: "Generous timing and early hints", adventure: "The way it was written", challenge: "Tight timing, fewer nudges" };
export default function Lobby() {
  const { lobby, seat, link, problem } = useRoom(), { active, duos, load } = useTogether(), go = useRouter(), sp = useSpace(), i = useSafeAreaInsets(), stage = useRef<Studio | null>(null), task = useTask();
  useEffect(() => { if (!active) void task.run(load); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => roomBus.on("emote", (e) => { stage.current?.play(e.seat === "p1" ? 0 : 1, e.id as never, e.id === "sit" ? 5 : 2.4); }), []);
  const duo = duos.find((d) => d.id === active), me = meOf(lobby, seat), mate = partnerOf(lobby, seat), wide = sp.wide || (sp.w > sp.h && sp.w > 640);
  if (!lobby || !me) return <View style={{ flex: 1, backgroundColor: C.night, alignItems: "center", justifyContent: "center", padding: 24, gap: 14 }}><T size={18} center>{problem ?? (link === "idle" ? "Choose who to travel with first." : "Opening the lobby")}</T>{link === "idle" || problem ? <Btn title="Back to the map" onPress={() => go.replace("/map")} /> : null}</View>;
  const c = CHAPTERS.find((x) => x.number === lobby.chapter)!, entry = CHAPTER_REGISTRY[lobby.chapter - 1], seats = { A: lobby.swap ? "p2" : "p1", B: lobby.swap ? "p1" : "p2" } as const, mine = seats.A === seat ? "A" : "B", resume = lobby.saved?.chapter === lobby.chapter ? lobby.saved : null, both = me.online && !!mate?.online, set = both && me.ready && !!mate?.ready;
  const people = (["p1", "p2"] as const).map((k) => { const m = lobby.members.find((x) => x.seat === k); return m ? { look: m.look, here: m.online, face: m.ready ? ("happy" as const) : ("calm" as const) } : null; });
  return (
    <View style={{ flex: 1, backgroundColor: C.night }} testID="lobby">
      <StudioView people={people} inset={wide ? { x: 0.42, y: 0 } : { x: 0, y: 0.6 }} onStage={(s) => { stage.current = s; }} />
      <Row style={{ position: "absolute", top: 12 + i.top, left: 12 + i.left }} gap={8}><IconBtn icon="back" label="Back to the map" onPress={() => go.replace("/map")} /><VoiceDock compact={(wide ? sp.w - Math.min(470, sp.w * 0.48) - 86 - i.left - i.right : sp.w - 80) < 356} /></Row>
      {both ? <Row wrap gap={sp.w < 760 ? 6 : 8} style={{ position: "absolute", left: 14 + i.left, ...(wide ? { bottom: 14 + i.bottom } : { bottom: sp.h * 0.6 + 8 }) }}>{EMOTES.map((e) => <IconBtn key={e} icon={e} label={e} size={sp.w < 760 ? 34 : 42} onPress={() => room.emote(e)} />)}<ChatButton size={sp.w < 760 ? 34 : 42} /></Row> : null}
      <Panel pad={0} style={[{ position: "absolute", overflow: "hidden" }, wide ? { right: 16 + i.right, top: 16 + i.top, bottom: 16 + i.bottom, width: Math.min(470, sp.w * 0.48) } : { left: 0, right: 0, bottom: 0, height: sp.h * 0.6, borderBottomLeftRadius: 0, borderBottomRightRadius: 0, paddingBottom: i.bottom }]}>
        <ScrollView contentContainerStyle={sp.short ? { padding: 13, gap: 10 } : { padding: 18, gap: 15 }}>
          <View><T face="bold" size={15} color={C.lamp}>{`Chapter ${entry.number} · ${entry.station.name}`}</T><Title size={sp.short ? 21 : 26}>{entry.title}</Title></View>
          {!mate && duo ? duo.code ? <InviteCardView duoId={duo.id} code={duo.code} /> : <Btn title="Make a new invitation" onPress={() => void task.run(async () => { await api.invite(duo.id); await load(); })} /> : null}
          {mate && !mate.online ? <Note>{`${mate.name} isn't here yet. The chapter can start once you are both in the lobby.`}</Note> : null}
          <View style={{ gap: 9 }}>
            {(["A", "B"] as const).map((r) => { const m = lobby.members.find((x) => x.seat === seats[r]); return (
              <View key={r} style={{ borderRadius: 13, borderWidth: 1, borderColor: r === mine ? SEAT[seats[r]] : "rgba(214,226,232,0.16)", padding: sp.short ? 9 : 13, gap: 3, backgroundColor: r === mine ? "rgba(255,213,138,0.06)" : "transparent" }}>
                <Row style={{ justifyContent: "space-between" }}><T face="bold" size={17.5}>{c.roles[r].name}</T><Row gap={6}><T size={15} face="bold" color={SEAT[seats[r]]}>{m ? r === mine ? "You" : m.name : "Nobody yet"}</T>{m?.ready && m.online ? <Icon name="check" size={17} color={C.leaf} /> : null}</Row></Row>
                <T size={15.5} color={C.mute}>{words(c.roles[r].blurb)}</T>
              </View>); })}
            {resume ? null : <Btn small icon="swap" title="Swap roles" onPress={() => room.select({ swap: !lobby.swap })} testID="swap" />}
          </View>
          {resume ? <Note tone="good">{`Saved at “${resume.title}”, ${clock(resume.playMs)} in. You will carry on from there.`}</Note> : <View style={{ gap: 6 }}><Pick label="Difficulty" value={lobby.difficulty} onChange={(difficulty) => room.select({ difficulty })} options={[{ value: "casual", label: "Casual" }, { value: "adventure", label: "Adventure" }, { value: "challenge", label: "Challenge" }]} /><T size={14.5} color={C.mute}>{HOW[lobby.difficulty]}</T></View>}
          {lobby.saved && !resume ? <Note tone="bad">{`Chapter ${lobby.saved.chapter} is saved at “${lobby.saved.title}”. Beginning this one puts that save aside for good.`}</Note> : null}
          {task.error ? <Note tone="bad">{task.error}</Note> : null}
        </ScrollView>
        <View style={{ padding: sp.short ? 9 : 14, gap: 9, borderTopWidth: 1, borderColor: C.line }}>
          {set ? <Btn kind="gold" title={resume ? "Carry on" : "Begin the chapter"} onPress={() => room.start(!!resume)} testID="start" /> : <Btn kind={me.ready ? "line" : "gold"} icon={me.ready ? "check" : undefined} title={me.ready ? (mate?.online ? `Waiting for ${mate.name}` : "Ready") : "I'm ready"} disabled={!both} onPress={() => { if (TOUCH && !me.ready) void fill(); room.ready(!me.ready); }} testID="ready" />}
          {resume && set ? <Btn small kind="quiet" title="Start this chapter again instead" onPress={() => room.start(false)} /> : null}
        </View>
      </Panel>
    </View>
  );
}
void otherSeat;
