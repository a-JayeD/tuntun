import { useRouter } from "expo-router";
import { useEffect } from "react";
import { View } from "react-native";
import { api } from "../lib/api";
import { useRoom } from "../state/room";
import { useSession } from "../state/session";
import { useTogether } from "../state/together";
import { Btn, Note, Page, Panel, Row, T, Title, useTask } from "../ui/kit";
import { Portrait } from "../ui/portrait";
import { Thread } from "../ui/thread";
import { InviteCardView, JoinByCode, NewJourney, ago } from "../ui/together";
import { C } from "../ui/theme";

export default function Together() {
  const { duos, invites, active, load, open } = useTogether(), me = useSession((s) => s.me)!, go = useRouter(), task = useTask(), lobby = useRoom((s) => s.lobby);
  useEffect(() => { void task.run(load); /* once */ }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Page title="Who you travel with" onBack={() => (go.canGoBack() ? go.back() : go.replace("/map"))} width={640}>
      {task.error ? <Note tone="bad">{task.error}</Note> : null}
      {invites.map((v) => <Panel key={v.code}><Row gap={14}>{v.from ? <Portrait look={v.from.look} size={52} /> : null}<View style={{ flex: 1 }}><T face="bold" size={18}>{`${v.from?.name ?? "Someone"} is holding the other end`}</T><T color={C.mute}>An invitation to travel together.</T></View></Row><Row gap={8} style={{ marginTop: 14 }}><Btn small kind="gold" title="Take it" style={{ flex: 1 }} onPress={() => void task.run(async () => { const { duoId } = await api.accept(v.code); await load(); await open(duoId); go.replace("/map"); })} /><Btn small title="Not this time" style={{ flex: 1 }} onPress={() => void task.run(async () => { await api.reject(v.code); await load(); })} /></Row></Panel>)}
      {duos.map((d) => { const here = d.id === active ? lobby?.members.some((m) => m.seat !== d.seat && m.online) ?? false : !!d.partner?.online; return (
        <Panel key={d.id} style={d.id === active ? { borderColor: C.brass } : undefined}>
          <Row gap={14} wrap><Thread me={{ look: me.look, seat: d.seat, here: true }} them={d.partner ? { look: d.partner.look, seat: d.seat === "p1" ? "p2" : "p1", here } : null} size={48} />
            <View style={{ flex: 1, minWidth: 170 }}><T face="bold" size={18}>{d.partner ? `You and ${d.partner.name}` : "Waiting for someone"}</T><T color={C.mute}>{d.partner ? here ? "Here now" : `Last here ${ago(d.partner.lastSeen)}` : "Nobody has joined yet"}{d.partner ? ` · ${d.completed.length} of 18 chapters finished` : ""}</T></View></Row>
          {d.partner ? null : d.code ? <View style={{ marginTop: 14 }}><InviteCardView duoId={d.id} code={d.code} /></View> : <Btn small title="Make a new invitation" style={{ marginTop: 12 }} onPress={() => void task.run(async () => { await api.invite(d.id); await load(); })} />}
          {d.partner ? <Btn small style={{ marginTop: 14 }} kind={d.id === active ? "line" : "gold"} title={d.id === active ? "Back to the map" : "Travel with them"} onPress={() => void task.run(async () => { await open(d.id); go.replace("/map"); })} /> : null}
        </Panel>); })}
      <Panel style={{ gap: 14 }}><Title size={22}>{duos.length ? "Start another journey" : "This story needs two people"}</Title><T color={C.mute}>Each journey belongs to two people and keeps its own progress.</T><NewJourney /><JoinByCode /></Panel>
      <T size={15} color={C.mute} center>{`Your travelling name is ${me.handle}. Someone who knows it can invite you directly.`}</T>
    </Page>
  );
}
