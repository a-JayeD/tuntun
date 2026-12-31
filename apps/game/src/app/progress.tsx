import { CHAPTER_REGISTRY, KEEPSAKES } from "@tuntun/content";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { api } from "../lib/api";
import { useSession } from "../state/session";
import { useTogether } from "../state/together";
import { Achievements } from "../ui/documents";
import { Icon } from "../ui/icons";
import { Btn, Field, Note, Page, Panel, Pick, Row, Sheet, T, Title, useTask } from "../ui/kit";
import { clock } from "../ui/together";
import { C } from "../ui/theme";

type Reason = "harassment" | "hate" | "cheating" | "other";
/** Tells whoever runs this server about the other player. The other player is not told. */
function Report({ duoId, name, open, onClose }: { duoId: string; name: string; open: boolean; onClose(): void }) {
  const [reason, setReason] = useState<Reason>("harassment"), [details, setDetails] = useState(""), [sent, setSent] = useState(false), task = useTask();
  return (
    <Sheet open={open} onClose={onClose} title={`Report ${name}`} testID="report-sheet">
      {sent ? <><Note tone="good">Thank you. Your report has been saved for the people who run this server.</Note><Btn title="Close" onPress={onClose} /></> : <>
        <T color={C.mute}>{`${name} will not be told. To stop playing together, archive the journey as well.`}</T>
        <Pick<Reason> label="What happened?" small value={reason} onChange={setReason} options={[{ value: "harassment", label: "Harassment" }, { value: "hate", label: "Hate" }, { value: "cheating", label: "Cheating" }, { value: "other", label: "Something else" }]} />
        <Field label="Tell us more, if you want to" testID="report-details" value={details} onChangeText={setDetails} maxLength={1000} multiline />
        {task.error ? <Note tone="bad">{task.error}</Note> : null}
        <Btn kind="gold" testID="report-send" title="Send the report" busy={task.busy} onPress={() => void task.run(async () => { await api.report({ duoId, reason, details }); setSent(true); })} />
      </>}
    </Sheet>
  );
}

export default function Progress() {
  const go = useRouter(), me = useSession((s) => s.me)!, { campaign, duos, active, load, clear } = useTogether(), task = useTask(), duo = duos.find((d) => d.id === active), [sheet, setSheet] = useState<"archive" | "report" | null>(null), close = () => setSheet(null);
  useEffect(() => { if (!campaign) void task.run(load); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const done = campaign?.chapters.filter((c) => c.status === "complete").length ?? 0, got = campaign?.achievements.map((a) => a.id) ?? me.achievements;
  return (
    <Page title="Your progress" onBack={() => (go.canGoBack() ? go.back() : go.replace("/map"))} testID="progress">
      {task.error ? <Note tone="bad">{task.error}</Note> : null}
      <T size={19}>{duo?.partner ? `You and ${duo.partner.name} have finished ${done} of ${CHAPTER_REGISTRY.length} chapters, found ${campaign?.keepsakes.length ?? 0} of ${KEEPSAKES.length} keepsakes, and played for ${clock(campaign?.totals.playMs ?? 0)} together.` : "Progress belongs to a pair. Invite someone, and this page will start to fill."}</T>
      <Panel pad={0}>{CHAPTER_REGISTRY.map((c, i) => { const card = campaign?.chapters[i], st = card?.status ?? (c.status === "upcoming" ? "upcoming" : i ? "locked" : "unlocked"), open = st !== "locked" && st !== "upcoming"; return (
        <Row key={c.id} gap={13} style={{ padding: 13, borderTopWidth: i ? 1 : 0, borderColor: "rgba(214,226,232,0.1)", opacity: open ? 1 : 0.62 }}>
          <View style={{ width: 32, alignItems: "center" }}>{st === "complete" ? <Icon name="check" color={C.leaf} /> : open ? <T face="heavy" size={18} color={C.lamp}>{c.number}</T> : <T size={17} color={C.dim}>{c.number}</T>}</View>
          <View style={{ flex: 1 }}><T face="bold">{c.title}</T><T size={15} color={C.mute}>{st === "upcoming" ? "Planned, not built yet" : st === "locked" ? `Opens after chapter ${c.number - 1}` : st === "complete" ? `${card?.bestMs ? `Best time ${clock(card.bestMs)}` : "Finished"}${card?.mistakes === 0 ? ", no mistakes" : ""}` : st === "in-progress" ? "Under way" : "Ready to begin"}</T></View>
        </Row>); })}</Panel>
      <Panel style={{ gap: 14 }}><Title size={22}>Achievements</Title><Achievements ids={got} /></Panel>
      {duo ? <Panel style={{ gap: 12 }}><Title size={22}>This journey</Title><T color={C.mute}>Archiving hides the journey from both of you. Nothing in it is deleted.</T><Row wrap gap={9}><Btn small title="Archive this journey" kind="danger" testID="archive" onPress={() => setSheet("archive")} />{duo.partner ? <Btn small title={`Report ${duo.partner.name}`} testID="report" onPress={() => setSheet("report")} /> : null}</Row></Panel> : null}
      {duo?.partner && sheet === "report" ? <Report duoId={duo.id} name={duo.partner.name} open onClose={close} /> : null}
      {duo ? <Sheet open={sheet === "archive"} onClose={close} title="Archive this journey?" testID="archive-sheet">
        <T>{duo.partner ? `It disappears from the map for you and for ${duo.partner.name}, and the two of you cannot carry on with it. To play together again you would begin a new journey from Chapter 1.` : "It disappears from your map, and its invitation stops working."}</T>
        <Row wrap gap={9}><Btn title="Keep it" kind="gold" onPress={close} /><Btn title="Archive it" kind="danger" testID="archive-yes" busy={task.busy} onPress={() => void task.run(async () => { await api.archive(duo.id); clear(); await load(); go.replace("/map"); })} /></Row>
      </Sheet> : null}
    </Page>
  );
}
