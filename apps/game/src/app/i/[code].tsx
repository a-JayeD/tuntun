import type { InviteCard } from "@tuntun/protocol";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, View } from "react-native";
import { ApiFail, api, say } from "../../lib/api";
import { keepNames, tell } from "../../lib/words";
import { useSession } from "../../state/session";
import { useTogether } from "../../state/together";
import { Backdrop } from "../../ui/backdrop";
import { Btn, Note, Panel, Row, T, Title, useTask } from "../../ui/kit";
import { Thread } from "../../ui/thread";
import { C, useSpace } from "../../ui/theme";

export default function Invited() {
  const { code } = useLocalSearchParams<{ code: string }>(), { status, me } = useSession(), go = useRouter(), { short } = useSpace(), task = useTask(), [card, setCard] = useState<{ invite: InviteCard; mine: boolean } | null>(null), [bad, setBad] = useState<string | null>(null);
  useEffect(() => { if (status !== "in") return; let on = true; api.findInvite(code).then((c) => { keepNames(c.invite.from.name); if (on) setCard(c); }).catch((e) => { if (on) setBad(e instanceof ApiFail && e.status === 404 ? "This invitation has expired or already been used. Ask your partner for a new number." : say(e)); }); return () => { on = false; }; }, [code, status]);
  const from = card?.invite.from, out = status !== "in";
  // Two digits only knock. Keep asking until the person who sent them answers, or this page is closed.
  const [wait, setWait] = useState<{ knock: string; here: boolean } | null>(null), [no, setNo] = useState(false), number = /^\d\d$/.test(code);
  const enter = async (duoId: string) => { await useTogether.getState().load(); await useTogether.getState().open(duoId); go.replace("/lobby"); };
  const knock = () => task.run(async () => { setNo(false); const k = await api.knock(code); if (k.state === "no") setNo(true); else setWait({ knock: k.knock, here: k.here }); });
  useEffect(() => {
    if (!wait) return;
    let on = true;
    const t = setInterval(() => void api.knocked(wait.knock).then(async (k) => { if (!on) return; if (k.state === "waiting") return setWait((w) => (w && w.here !== k.here ? { ...w, here: k.here } : w)); on = false; clearInterval(t); setWait(null); if (k.state === "yes" && k.duoId) await task.run(() => enter(k.duoId!)); else if (k.state === "no") setNo(true); else setBad("This invitation has expired or already been used. Ask your partner for a new number."); }).catch(() => {}), 2500);
    return () => { on = false; clearInterval(t); };
  }, [wait?.knock]); // eslint-disable-line react-hooks/exhaustive-deps
  const accept = () => task.run(async () => { await enter((await api.accept(code)).duoId); });
  return (
    <View style={{ flex: 1 }}>
      <Backdrop shade={0.4} />
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", alignItems: "center", padding: short ? 12 : 20 }}>
      <Panel pad={short ? 16 : 24} style={{ width: "100%", maxWidth: short ? 520 : 440, gap: short ? 9 : 16 }}>
        {bad ? <><Title size={26}>That thread has come loose</Title><T>{bad}</T><Btn title="Go to the map" onPress={() => go.replace(status === "in" ? "/map" : "/")} /></> : out ? <>
          <View style={{ alignItems: "center" }}><Thread me={{ look: null, seat: "p1", here: true }} them={null} size={short ? 44 : 72} span={110} /></View>
          <Title size={short ? 22 : 27} center>Someone is holding the other end</Title>
          <T center color={C.mute}>{tell("Tuntun is a story for two. You will each see half of what is going on, and have to tell each other the rest.")}</T>
          <View style={{ flexDirection: short ? "row" : "column", gap: 10 }}><Btn kind="gold" title="Play together" style={short ? { flex: 1 } : undefined} onPress={() => go.push(`/enter?mode=guest&code=${code}` as never)} testID="accept-new" /><Btn title="I have an account" style={short ? { flex: 1 } : undefined} onPress={() => go.push(`/enter?mode=login&code=${code}` as never)} /></View>
        </> : !card || !from ? <ActivityIndicator color={C.brass} /> : card.mine ? <><Title size={26}>This is your own invitation</Title><T>Send the link to the person you want to play with.</T><Btn title="Back to the map" onPress={() => go.replace("/map")} /></> : <>
          <View style={{ alignItems: "center" }}><Thread me={{ look: from.look, seat: "p1", here: true }} them={me ? { look: me.look, seat: "p2", here: false } : null} size={short ? 44 : 72} span={110} /></View>
          <Title size={short ? 22 : 27} center>{`${from.name} is holding the other end`}</Title>
          <T center color={C.mute}>{tell("Tuntun is a story for two. You will each see half of what is going on, and have to tell each other the rest.")}</T>
          {task.error ? <Note tone="bad">{task.error}</Note> : no ? <Note tone="bad">{`${from.name} did not let you in. Check the number with your partner.`}</Note> : null}
          {wait ? <><Row gap={12} style={{ justifyContent: "center" }}><ActivityIndicator color={C.brass} /><T face="bold" testID="knocking">{`Waiting for ${from.name} to let you in`}</T></Row>{wait.here ? null : <Note>{`${from.name} does not have the game open. Ask them to open it, and stay on this page.`}</Note>}</>
            : <Btn kind="gold" title={number ? "Knock on the door" : "Take the thread"} busy={task.busy} onPress={() => void (number ? knock() : accept())} testID="accept" />}
          <Btn kind="quiet" title="Not this time" onPress={() => go.replace("/map")} />
        </>}
      </Panel>
      </ScrollView>
    </View>
  );
}
