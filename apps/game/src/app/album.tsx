import { CHAPTER_REGISTRY } from "@tuntun/content";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { useSession } from "../state/session";
import { useTogether } from "../state/together";
import { Balance } from "../ui/balance";
import { Journal, Keepsakes, choiceText } from "../ui/documents";
import { Btn, Note, Page, Paper, Pick, Row, T, Title, useTask } from "../ui/kit";
import { Portrait } from "../ui/portrait";
import { clock, unquoted } from "../ui/together";
import { C, SEAT } from "../ui/theme";

type Tab = "memories" | "keepsakes" | "journal";
export default function Album() {
  const go = useRouter(), me = useSession((s) => s.me)!, { campaign, duos, active, load } = useTogether(), [tab, setTab] = useState<Tab>("memories"), task = useTask(), duo = duos.find((d) => d.id === active), mate = duo?.partner;
  useEffect(() => { if (!campaign) void task.run(load); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const names = { p1: duo?.seat === "p1" ? me.name : mate?.name ?? "Partner", p2: duo?.seat === "p2" ? me.name : mate?.name ?? "Partner" }, looks = { p1: duo?.seat === "p1" ? me.look : mate?.look, p2: duo?.seat === "p2" ? me.look : mate?.look };
  const firsts = campaign ? CHAPTER_REGISTRY.flatMap((c) => { const m = campaign.memories.filter((x) => x.chapter === c.number); return m.length ? [{ c, m: m[0], times: m.length }] : []; }) : [];
  const choices = Object.entries(campaign?.choices ?? {}).flatMap(([k, v]) => { const t = choiceText(k, v); return t ? [{ k, ...t }] : []; });
  return (
    <Page title={mate ? `You and ${mate.name}` : "Shared album"} onBack={() => (go.canGoBack() ? go.back() : go.replace("/map"))} testID="album">
      {task.error ? <Note tone="bad">{task.error}</Note> : null}
      <Pick<Tab> label="" value={tab} onChange={setTab} options={[{ value: "memories", label: "Memories" }, { value: "keepsakes", label: "Keepsakes" }, { value: "journal", label: "Journal" }]} />
      {tab === "memories" ? firsts.length ? firsts.map(({ c, m, times }, i) => (
        <Paper key={c.id} pad={20} tilt={i % 2 ? 0.4 : -0.4}>
          <Row gap={14} style={{ alignItems: "flex-start" }} wrap>
            <View style={{ width: 128, height: 104, borderRadius: 3, backgroundColor: "#1c3c4b", alignItems: "flex-end", justifyContent: "center", flexDirection: "row", gap: -6, paddingBottom: 6, overflow: "hidden" }}>{(["p1", "p2"] as const).map((k) => looks[k] ? <Portrait key={k} look={looks[k]!} size={62} ring={SEAT[k]} /> : null)}</View>
            <View style={{ flex: 1, minWidth: 210, gap: 4 }}><T face="found" size={24} color={C.ink}>{c.title}</T><T face="hand" size={16} color={C.inkSoft}>{`${new Date(m.completedAt).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}, ${c.station.name}`}</T><T size={16} color={C.ink}>{`${clock(m.ms)}, ${m.mistakes === 0 ? "not one mistake" : m.mistakes === 1 ? "one mistake" : `${m.mistakes} mistakes`}${times > 1 ? `. Played ${times} times` : ""}.`}</T>
              {choices.filter((x) => x.chapter === c.number).map((x) => <T key={x.k} face="foundItalic" size={16.5} color={C.ink}>{`Together you chose: “${unquoted(x.label)}”`}</T>)}</View>
          </Row>
        </Paper>)) : <View style={{ gap: 12, alignItems: "flex-start" }}><Title size={22}>The first page is empty</Title><T color={C.mute}>Finish a chapter together and it will be kept here, with what you chose and how long it took.</T><Btn title="Go to the map" onPress={() => go.replace("/map")} /></View> : null}
      {tab === "memories" && campaign && campaign.memories.length ? <View style={{ gap: 10 }}><Title size={20}>How you shared the work</Title><Balance p1={campaign.totals.contributions.p1} p2={campaign.totals.contributions.p2} names={names} /></View> : null}
      {tab === "keepsakes" ? <Keepsakes ids={campaign?.keepsakes.map((k) => k.id) ?? []} /> : null}
      {tab === "journal" ? <Journal ids={campaign?.journal ?? []} /> : null}
    </Page>
  );
}
