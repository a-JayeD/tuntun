import * as Clipboard from "expo-clipboard";
import type { Knock } from "@tuntun/protocol";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Platform, Share, View } from "react-native";
import { sound } from "../audio/sound";
import { api } from "../lib/api";
import { inviteLink } from "../lib/platform";
import { spoken, tell, words } from "../lib/words";
import { useRoom } from "../state/room";
import { useTogether } from "../state/together";
import { Btn, Field, Note, Row, Sheet, T, useTask } from "./kit";
import { Portrait } from "./portrait";
import { toast } from "./toasts";
import { C } from "./theme";

/** Give somebody the other end of the thread: two digits to say out loud, a link to send, or a name to call. */
export function InviteCardView({ duoId, code }: { duoId: string; code: string }) {
  const [who, setWho] = useState(""), [number, setNumber] = useState<string | null | undefined>(undefined), task = useTask(), link = inviteLink(code), inRoom = useRoom((s) => s.duoId === duoId && s.link === "online"), [door, setDoor] = useState<Knock[]>([]);
  // The number is only lent. While this card is on screen it keeps being ours.
  useEffect(() => { let on = true; const get = () => api.number(duoId).then((r) => on && setNumber(r.number), () => on && setNumber(null)); void get(); const t = setInterval(get, 8 * 60_000); return () => { on = false; clearInterval(t); }; }, [duoId, code]);
  // The room tells us who is at the door. For a journey we are not standing in, look every few seconds instead.
  useEffect(() => { if (inRoom) return setDoor([]); let on = true; const look = () => api.knocks(duoId).then((r) => on && setDoor(r.knocks), () => {}); void look(); const t = setInterval(look, 4000); return () => { on = false; clearInterval(t); }; }, [duoId, inRoom]);
  const copy = async () => { await Clipboard.setStringAsync(link); toast("Link copied.", "good"); };
  const share = async () => { const message = `Come and play Tuntun with me. It takes two: ${link}`; if (Platform.OS !== "web") return void Share.share({ message }); const n = navigator as Navigator & { share?(d: object): Promise<void> }; if (n.share) await n.share({ title: "Tuntun", text: "Come and play Tuntun with me. It takes two.", url: link }).catch(() => {}); else await copy(); };
  return (
    <View style={{ gap: 12 }}>
      <T color={C.mute}>{number === null ? tell("Every number is in use just now. Send the link instead.") : tell("Tell your partner this number, or send them the link.")}</T>
      {number === null ? null : <Row style={{ justifyContent: "center", minHeight: 84, borderRadius: 14, backgroundColor: "#0a1722", borderWidth: 1, borderColor: C.line }}>{number ? <T testID="invite-code" selectable face="heavy" size={58} lh={1.2} color={C.lamp} style={{ letterSpacing: 12, marginRight: -12 }} accessibilityLabel={spoken(`Your number is ${number.split("").join(" ")}`)}>{number}</T> : <ActivityIndicator color={C.brass} />}</Row>}
      <Row gap={8}><Btn small icon="copy" title="Copy link" onPress={() => void copy()} style={{ flex: 1 }} testID="copy-link" /><Btn small icon="share" title="Send link" onPress={() => void share()} style={{ flex: 1 }} testID="send-link" /></Row>
      <Row gap={8} style={{ alignItems: "flex-end" }}><Field label="Or call them by travelling name" value={who} onChangeText={setWho} autoCapitalize="none" placeholder="brave-otter-41" style={{ flex: 1 }} /><Btn small title="Invite" busy={task.busy} disabled={who.trim().length < 3} onPress={() => void task.run(async () => { await api.invite(duoId, who.trim().replace(/^@/, "")); setWho(""); toast("Invitation sent. They will see it the next time they open their map.", "good"); })} style={{ minHeight: 50 }} /></Row>
      {task.error ? <Note tone="bad">{task.error}</Note> : null}
      {door.length ? <AtTheDoor duoId={duoId} knock={door[0]} /> : null}
    </View>
  );
}
/** Somebody typed our number. It is only two digits, so it could be anybody: ask before letting them into the story and the voice call. */
function AtTheDoor({ duoId, knock }: { duoId: string; knock: Knock }) {
  const task = useTask(), [done, setDone] = useState<string | null>(null);
  useEffect(() => { sound.play("doorbell"); }, [knock.id]);
  const answer = (yes: boolean) => void task.run(async () => { await api.answerKnock(duoId, knock.id, yes); setDone(knock.id); if (yes) { await useTogether.getState().load(); await useTogether.getState().open(duoId); } });
  return (
    <Sheet open={done !== knock.id} onClose={() => answer(false)} title={`${knock.who.name} wants to join`} testID="knock-sheet" width={460}>
      <Row gap={16}><Portrait look={knock.who.look} size={64} /><T style={{ flex: 1 }}>{tell("They typed your number. Is this who you are waiting for?")}</T></Row>
      {task.error ? <Note tone="bad">{task.error}</Note> : null}
      <Row wrap gap={9}><Btn kind="gold" title="Let them in" busy={task.busy} onPress={() => answer(true)} testID="let-in" /><Btn title="Not them" disabled={task.busy} onPress={() => answer(false)} testID="keep-out" /></Row>
    </Sheet>
  );
}
/** The same question for the journey we are standing in, whatever screen is open. */
export function Doorbell() { const { duoId, knocks } = useRoom(); return duoId && knocks.length ? <AtTheDoor duoId={duoId} knock={knocks[0]} /> : null; }
/** Bangla keyboards type Bangla digits. */
const digits = (s: string) => s.replace(/[\u09e6-\u09ef]/g, (d) => String(d.charCodeAt(0) - 0x9e6)).replace(/\D/g, "").slice(0, 2);
export function JoinByCode() {
  const [number, setNumber] = useState(""), go = useRouter(), enter = () => number.length === 2 && go.push(`/i/${number}` as never);
  return <Row gap={8} style={{ alignItems: "flex-end" }}><Field testID="code" label="Have a number?" value={number} onChangeText={(x) => setNumber(digits(x))} keyboardType="number-pad" inputMode="numeric" autoComplete="off" placeholder={words("2 digits")} style={{ flex: 1 }} onSubmitEditing={enter} /><Btn title="Join" disabled={number.length !== 2} onPress={enter} testID="join-code" /></Row>;
}
export function NewJourney({ onMade }: { onMade?(id: string): void }) {
  const task = useTask();
  return <><Btn kind="gold" icon="plus" title="Invite someone" busy={task.busy} testID="new-duo" onPress={() => void task.run(async () => { const { duoId } = await api.createDuo(); const { duos } = await api.duos(); useTogether.setState({ duos }); await useTogether.getState().open(duoId); onMade?.(duoId); })} />{task.error ? <Note tone="bad">{task.error}</Note> : null}</>;
}
export const ago = (iso: string | null) => { if (!iso) return "a while ago"; const m = Math.max(0, (Date.now() - new Date(iso).getTime()) / 60000); return m < 2 ? "just now" : m < 60 ? `${Math.round(m)} minutes ago` : m < 48 * 60 ? `${Math.max(1, Math.round(m / 60))} hours ago` : `${Math.round(m / 1440)} days ago`; };
/** Choices that are themselves something said already carry their quotation marks. */
export const unquoted = (s: string) => /^[“"][^“”"]*[”"]$/.test(s) ? s.slice(1, -1) : s;
export const clock = (ms: number) => { const m = Math.round(ms / 60000); return m < 1 ? "under a minute" : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };
