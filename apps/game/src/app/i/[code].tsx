import type { InviteCard } from "@tuntun/protocol";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { ApiFail, api, say } from "../../lib/api";
import { useSession } from "../../state/session";
import { useTogether } from "../../state/together";
import { Backdrop } from "../../ui/backdrop";
import { Btn, Note, Panel, T, Title, useTask } from "../../ui/kit";
import { Thread } from "../../ui/thread";
import { C } from "../../ui/theme";

export default function Invited() {
  const { code } = useLocalSearchParams<{ code: string }>(), { status, me } = useSession(), go = useRouter(), task = useTask(), [card, setCard] = useState<{ invite: InviteCard; mine: boolean } | null>(null), [bad, setBad] = useState<string | null>(null);
  useEffect(() => { if (status !== "in") return; let on = true; api.findInvite(code).then((c) => on && setCard(c)).catch((e) => { if (on) setBad(e instanceof ApiFail && e.status === 404 ? "This invitation has expired or already been used. Ask your partner for a new code." : say(e)); }); return () => { on = false; }; }, [code, status]);
  const from = card?.invite.from, out = status !== "in";
  const accept = () => task.run(async () => { const { duoId } = await api.accept(code); await useTogether.getState().load(); await useTogether.getState().open(duoId); go.replace("/lobby"); });
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center", padding: 20 }}>
      <Backdrop shade={0.4} />
      <Panel pad={24} style={{ width: "100%", maxWidth: 440, gap: 16 }}>
        {bad ? <><Title size={26}>That thread has come loose</Title><T>{bad}</T><Btn title="Go to the map" onPress={() => go.replace(status === "in" ? "/map" : "/")} /></> : out ? <>
          <View style={{ alignItems: "center" }}><Thread me={{ look: null, seat: "p1", here: true }} them={null} size={72} span={110} /></View>
          <Title size={27} center>Someone is holding the other end</Title>
          <T center color={C.mute}>Tuntun is a story for two. You will each see half of what is going on, and have to tell each other the rest.</T>
          <Btn kind="gold" title="Play together" onPress={() => go.push(`/enter?mode=guest&code=${code}` as never)} testID="accept-new" /><Btn title="I have an account" onPress={() => go.push(`/enter?mode=login&code=${code}` as never)} />
        </> : !card || !from ? <ActivityIndicator color={C.brass} /> : card.mine ? <><Title size={26}>This is your own invitation</Title><T>Send the link to the person you want to play with.</T><Btn title="Back to the map" onPress={() => go.replace("/map")} /></> : <>
          <View style={{ alignItems: "center" }}><Thread me={{ look: from.look, seat: "p1", here: true }} them={me ? { look: me.look, seat: "p2", here: false } : null} size={72} span={110} /></View>
          <Title size={27} center>{`${from.name} is holding the other end`}</Title>
          <T center color={C.mute}>Tuntun is a story for two. You will each see half of what is going on, and have to tell each other the rest.</T>
          {task.error ? <Note tone="bad">{task.error}</Note> : null}
          <Btn kind="gold" title="Take the thread" busy={task.busy} onPress={() => void accept()} testID="accept" /><Btn kind="quiet" title="Not this time" onPress={() => go.replace("/map")} />
        </>}
      </Panel>
    </View>
  );
}
