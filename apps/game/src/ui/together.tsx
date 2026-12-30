import * as Clipboard from "expo-clipboard";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Platform, Share, View } from "react-native";
import { api } from "../lib/api";
import { inviteLink } from "../lib/platform";
import { useTogether } from "../state/together";
import { Btn, Field, Note, Row, T, useTask } from "./kit";
import { toast } from "./toasts";
import { C } from "./theme";

/** Give somebody the other end of the thread: a code to read aloud, a link to send, or a name to call. */
export function InviteCardView({ duoId, code }: { duoId: string; code: string }) {
  const [who, setWho] = useState(""), task = useTask(), link = inviteLink(code);
  const copy = async (x: string, what: string) => { await Clipboard.setStringAsync(x); toast(`${what} copied.`, "good"); };
  const share = async () => { const message = `Come and play Tuntun with me. It takes two: ${link}`; if (Platform.OS !== "web") return void Share.share({ message }); const n = navigator as Navigator & { share?(d: object): Promise<void> }; if (n.share) await n.share({ title: "Tuntun", text: "Come and play Tuntun with me. It takes two.", url: link }).catch(() => {}); else await copy(link, "Link"); };
  return (
    <View style={{ gap: 12 }}>
      <T color={C.mute}>Read this code to your partner, or send them the link.</T>
      <Row style={{ justifyContent: "center", paddingVertical: 14, borderRadius: 14, backgroundColor: "#0a1722", borderWidth: 1, borderColor: C.line }}><T testID="invite-code" selectable face="heavy" size={34} color={C.lamp} style={{ letterSpacing: 7 }} accessibilityLabel={`Invitation code ${code.split("").join(" ")}`}>{code}</T></Row>
      <Row gap={8}><Btn small icon="copy" title="Copy code" onPress={() => void copy(code, "Code")} style={{ flex: 1 }} /><Btn small icon="share" title="Send link" onPress={() => void share()} style={{ flex: 1 }} testID="send-link" /></Row>
      <Row gap={8} style={{ alignItems: "flex-end" }}><Field label="Or call them by travelling name" value={who} onChangeText={setWho} autoCapitalize="none" placeholder="brave-otter-41" style={{ flex: 1 }} /><Btn small title="Invite" busy={task.busy} disabled={who.trim().length < 3} onPress={() => void task.run(async () => { await api.invite(duoId, who.trim().replace(/^@/, "")); setWho(""); toast("Invitation sent. They will see it the next time they open their map.", "good"); })} style={{ minHeight: 50 }} /></Row>
      {task.error ? <Note tone="bad">{task.error}</Note> : null}
    </View>
  );
}
export function JoinByCode() {
  const [code, setCode] = useState(""), go = useRouter(), clean = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const enter = () => clean.length === 8 && go.push(`/i/${clean}` as never);
  return <Row gap={8} style={{ alignItems: "flex-end" }}><Field testID="code" label="Have a code?" value={code} onChangeText={setCode} autoCapitalize="characters" autoCorrect={false} maxLength={12} placeholder="8 letters and numbers" style={{ flex: 1 }} onSubmitEditing={enter} /><Btn title="Join" disabled={clean.length !== 8} onPress={enter} testID="join-code" /></Row>;
}
export function NewJourney({ onMade }: { onMade?(id: string): void }) {
  const task = useTask();
  return <><Btn kind="gold" icon="plus" title="Invite someone" busy={task.busy} testID="new-duo" onPress={() => void task.run(async () => { const { duoId } = await api.createDuo(); const { duos } = await api.duos(); useTogether.setState({ duos }); await useTogether.getState().open(duoId); onMade?.(duoId); })} />{task.error ? <Note tone="bad">{task.error}</Note> : null}</>;
}
export const ago = (iso: string | null) => { if (!iso) return "a while ago"; const m = Math.max(0, (Date.now() - new Date(iso).getTime()) / 60000); return m < 2 ? "just now" : m < 60 ? `${Math.round(m)} minutes ago` : m < 48 * 60 ? `${Math.max(1, Math.round(m / 60))} hours ago` : `${Math.round(m / 1440)} days ago`; };
/** Choices that are themselves something said already carry their quotation marks. */
export const unquoted = (s: string) => /^[“"][^“”"]*[”"]$/.test(s) ? s.slice(1, -1) : s;
export const clock = (ms: number) => { const m = Math.round(ms / 60000); return m < 1 ? "under a minute" : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };
