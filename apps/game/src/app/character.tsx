import { ACCENTS, BUILDS, DEFAULT_LOOK, EXTRAS, FACES, HAIR_COLOURS, HAIR_STYLES, HEIGHTS, type Look, OUTFITS, PRONOUNS, SKINS } from "@tuntun/protocol";
import { useLocalSearchParams, useRouter } from "expo-router";
import { type ReactNode, useRef, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { sound } from "../audio/sound";
import { useSession } from "../state/session";
import { Icon } from "../ui/icons";
import { Btn, Field, IconBtn, Note, Panel, Pick, Row, T, Title, useTask } from "../ui/kit";
import { Portrait } from "../ui/portrait";
import { StudioView } from "../ui/studio";
import { C, useSkin, useSpace } from "../ui/theme";
import type { Studio } from "../world/studio";
import { spoken } from "../lib/words";

type Tab = "face" | "hair" | "clothes" | "you";
const pick = (n: number) => Math.floor(Math.random() * n);
/** Two people who have just met should not turn up as twins, so everyone starts from a different face. */
const someone = (outfits: string[]): Look => ({ build: pick(3), height: pick(3), skin: pick(SKINS.length), hair: pick(HAIR_STYLES.length), hairColour: pick(7), face: pick(4), accent: pick(ACCENTS.length), extra: pick(EXTRAS.length), outfit: outfits[pick(outfits.length)] });
export default function Character() {
  const q = useLocalSearchParams<{ first?: string; code?: string }>(), go = useRouter(), { me, saveLook, saveProfile } = useSession(), sp = useSpace(), i = useSafeAreaInsets(), s = useSkin();
  const [look, setLook] = useState<Look>(() => (q.first && me ? someone(me.outfits) : me?.look ?? DEFAULT_LOOK)), [tab, setTab] = useState<Tab>("hair"), [name, setName] = useState(me?.name ?? ""), [pro, setPro] = useState(me?.pronouns ?? PRONOUNS[0]), task = useTask(), stage = useRef<Studio | null>(null);
  const put = (p: Partial<Look>) => { sound.ui("tap"); setLook((l) => ({ ...l, ...p })); stage.current?.mood("happy"); if (p.outfit) stage.current?.play(0, "cheer", 1.2); };
  const save = () => task.run(async () => { await saveLook(look); if (name.trim() !== me?.name || pro !== me?.pronouns) await saveProfile({ name: name.trim(), pronouns: pro }); if (q.first) go.replace((q.code ? `/i/${q.code}` : "/map") as never); else if (go.canGoBack()) go.back(); else go.replace("/map"); });
  const shuffle = () => put(someone(me!.outfits));
  const Swatches = ({ label, list, value, k }: { label: string; list: string[]; value: number; k: keyof Look }) => (
    <Group label={label}><Row wrap gap={10}>{list.map((c, n) => <Pressable key={c} accessibilityRole="radio" accessibilityLabel={spoken(`${label} ${n + 1} of ${list.length}`)} accessibilityState={{ checked: value === n }} onPress={() => put({ [k]: n })} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c, borderWidth: value === n ? 3 : 1, borderColor: value === n ? "#fff3d2" : "rgba(255,255,255,0.25)" }} />)}</Row></Group>);
  const Chips = ({ label, list, value, k }: { label: string; list: string[]; value: number; k: keyof Look }) => (
    <Group label={label}><Row wrap gap={8}>{list.map((c, n) => <Chip key={c} text={c} on={value === n} onPress={() => put({ [k]: n })} />)}</Row></Group>);
  const wide = sp.wide || (sp.w > sp.h && sp.w > 640);
  return (
    <View style={{ flex: 1, backgroundColor: C.night }}>
      <StudioView people={[{ look, face: look.face === 3 ? "calm" : "happy" }]} close={tab === "face" || tab === "hair" ? 1 : 0} inset={wide ? { x: 0.42, y: 0 } : { x: 0, y: 0.52 }} onStage={(x) => { stage.current = x; }} />
      <Row style={{ position: "absolute", top: 12 + i.top, left: 12 + i.left, right: 12 + i.right, justifyContent: "space-between" }}>
        {q.first ? <View /> : <IconBtn icon="back" label="Back without saving" onPress={() => (go.canGoBack() ? go.back() : go.replace("/map"))} />}
        {wide ? null : <Btn small title="Surprise me" icon="replay" onPress={shuffle} />}
      </Row>
      <Panel pad={0} style={[{ position: "absolute", overflow: "hidden" }, wide ? { right: 16 + i.right, top: 16 + i.top, bottom: 16 + i.bottom, width: Math.min(460, sp.w * 0.46) } : { left: 0, right: 0, bottom: 0, height: Math.min(sp.h * 0.54, 480), borderBottomLeftRadius: 0, borderBottomRightRadius: 0, paddingBottom: i.bottom }]}>
        <View style={{ padding: 16, paddingBottom: 10, gap: 12 }}>
          {wide ? <Row style={{ justifyContent: "space-between" }}><Title size={26}>{q.first ? "How do you look?" : "Your traveller"}</Title><IconBtn icon="replay" label="Surprise me" onPress={shuffle} bare /></Row> : null}
          <Pick<Tab> label="" small value={tab} onChange={setTab} options={[{ value: "hair", label: "Hair" }, { value: "face", label: "Face" }, { value: "clothes", label: "Clothes" }, { value: "you", label: "Name" }]} />
        </View>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingTop: 6, gap: 20 }} keyboardShouldPersistTaps="handled">
          {tab === "hair" ? <><Group label="Style"><Row wrap gap={10}>{HAIR_STYLES.map((h, n) => <Pressable key={h} accessibilityRole="radio" accessibilityLabel={spoken(h)} accessibilityState={{ checked: look.hair === n }} onPress={() => put({ hair: n })} style={{ alignItems: "center", gap: 3, width: 76, paddingVertical: 7, borderRadius: 12, borderWidth: 1, borderColor: look.hair === n ? C.brass : "transparent", backgroundColor: look.hair === n ? "rgba(217,164,65,0.16)" : "transparent" }}><Portrait look={{ ...look, hair: n }} size={54} ring="#1c3c4b" /><T size={14} color={look.hair === n ? C.lamp : C.mute}>{h}</T></Pressable>)}</Row></Group><Swatches label="Hair colour" list={HAIR_COLOURS} value={look.hairColour} k="hairColour" /></> : null}
          {tab === "face" ? <><Swatches label="Skin" list={SKINS} value={look.skin} k="skin" /><Chips label="Manner" list={FACES} value={look.face} k="face" /><Chips label="Build" list={BUILDS} value={look.build} k="build" /><Chips label="Height" list={HEIGHTS} value={look.height} k="height" /></> : null}
          {tab === "clothes" ? <>
            <Group label="Outfit"><View style={{ gap: 8 }}>{OUTFITS.map((o) => { const have = me?.outfits.includes(o.id), on = look.outfit === o.id; return (
              <Pressable key={o.id} accessibilityRole="radio" accessibilityLabel={spoken(`${o.name}. ${have ? o.blurb : "Not earned yet"}`)} accessibilityState={{ checked: on, disabled: !have }} disabled={!have} onPress={() => put({ outfit: o.id })} style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 10, borderRadius: 12, borderWidth: 1, borderColor: on ? C.brass : s.line, backgroundColor: on ? "rgba(217,164,65,0.14)" : "transparent", opacity: have ? 1 : 0.55 }}>
                <View style={{ width: 42, height: 42, borderRadius: 10, overflow: "hidden", backgroundColor: o.bottom }}><View style={{ height: 26, backgroundColor: o.top }} /><View style={{ height: 4, backgroundColor: o.trim }} /></View>
                <View style={{ flex: 1 }}><T face="bold">{o.name}</T><T size={14.5} color={C.mute}>{have ? o.blurb : "Earned by finishing a chapter."}</T></View>{have ? null : <Icon name="lock" size={18} color={C.mute} />}
              </Pressable>); })}</View></Group>
            <Swatches label="Accent colour" list={ACCENTS} value={look.accent} k="accent" /><Chips label="Finishing touch" list={EXTRAS} value={look.extra} k="extra" /></> : null}
          {tab === "you" ? <><Field label="Name" value={name} onChangeText={setName} maxLength={20} /><Group label="How should we refer to you?"><Row wrap gap={8}>{PRONOUNS.map((p) => <Chip key={p} text={p} on={pro === p} onPress={() => setPro(p)} />)}</Row></Group><T size={15} color={C.mute}>The story uses your name, and never assumes who you two are to each other.</T></> : null}
        </ScrollView>
        <View style={{ padding: 14, gap: 10, borderTopWidth: 1, borderColor: s.line }}>{task.error ? <Note tone="bad">{task.error}</Note> : null}<Btn kind="gold" title={q.first ? "That's me" : "Save"} busy={task.busy} disabled={name.trim().length < 2} onPress={save} testID="save-look" /></View>
      </Panel>
    </View>
  );
}
const Group = ({ label, children }: { label: string; children: ReactNode }) => <View style={{ gap: 9 }} accessibilityRole="radiogroup" accessibilityLabel={spoken(label)}><T face="bold" size={15} color={C.mute}>{label}</T>{children}</View>;
function Chip({ text, on, onPress }: { text: string; on: boolean; onPress(): void }) { const s = useSkin(); return <Pressable accessibilityRole="radio" accessibilityLabel={spoken(text)} accessibilityState={{ checked: on }} onPress={onPress} style={{ minHeight: 42, paddingHorizontal: 15, justifyContent: "center", borderRadius: 21, borderWidth: 1, borderColor: on ? C.brass : s.line, backgroundColor: on ? "rgba(217,164,65,0.2)" : "transparent" }}><T size={16} color={on ? C.lamp : C.text}>{text}</T></Pressable>; }
