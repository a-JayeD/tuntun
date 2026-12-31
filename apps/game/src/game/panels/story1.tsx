import { useState } from "react";
import { View } from "react-native";
import Svg, { Circle, G, Line as SLine, Path, Rect } from "react-native-svg";
import { act } from "../live";
import { words } from "../../lib/words";
import { Icon } from "../../ui/icons";
import { Note, Paper, Row, T } from "../../ui/kit";
import { FlowerMark, PLATES, PartShape, SHAPE_NAMES, SwitchMark, TINT_NAMES, WaveShape } from "../../ui/emblems";
import { Glyph } from "../../ui/signs";
import { C } from "../../ui/theme";
import { Bar, Both, Do, Head, type PanelProps, Say, Tile } from "./parts";

/* Close-ups for chapters 6 to 18. The first line of each is what this player has to do here, as the chapter puts it. */
export const Brief = ({ brief }: { brief?: string }) => (brief ? <T size={16.5} color={C.mute}>{brief}</T> : null);
const nameOf = (x: { shape: number; tint: number }) => `${words(TINT_NAMES[x.tint])}, ${words(SHAPE_NAMES[x.shape])}`;
/** Both have to say that they are ready before anything starts moving. */
export function Gate({ v, mate, t, brief }: PanelProps) { return <><Brief brief={brief} /><Do a={{ type: "go" }} kind="gold" title={t("go", "Ready")} disabled={v.ready} /><Both mine={v.ready} theirs={v.partnerReady} mate={mate} /><Say>Nothing moves until you are both ready.</Say></>; }
export const Hearts = ({ n, of = 3 }: { n: number; of?: number }) => <Row gap={5}>{Array.from({ length: of }, (_, i) => <Svg key={i} width={22} height={20} viewBox="0 0 24 22"><Path d="M12 21Q1 13 2 7 4 1 9 3q2 1 3 3 1-2 3-3 5-2 7 4 1 6-10 14Z" fill={i < n ? "#d2604c" : "#24404f"} /></Svg>)}</Row>;

/* ---- The checklist */
export function LaunchA({ v, mate, t, brief }: PanelProps) {
  if (v.phase === "go") return <><T size={19} center>{words("Everything is awake. Count it down out loud, and press together.")}</T><Do a={{ type: "go" }} kind="gold" title={t("go", "Launch!")} /><Both mine={v.pressed} theirs={v.partnerPressed} mate={mate} /></>;
  return <><Brief brief={brief} />
    <Row gap={12}><Paper pad={10}><T size={13.5} face="bold" color={C.inkSoft}>Metal plate</T><T face="heavy" size={26} color={C.ink}>{PLATES[v.plate]}</T></Paper><View style={{ flex: 1 }}><Bar label="Checklist" value={v.at} max={v.of} text={`${v.at} / ${v.of}`} tone={C.leaf} /></View></Row>
    <Row wrap gap={8} style={{ justifyContent: "center" }}>{v.switches.map((s: any, i: number) => <Tile key={i} a={{ type: "flip", switch: i }} on={s.on} label={nameOf(s)} size={82}><SwitchMark shape={s.shape} tint={s.tint} on={s.on} /><T size={12.5} center>{nameOf(s)}</T></Tile>)}</Row></>;
}
export function LaunchB({ v, mate, t, brief }: PanelProps) {
  if (v.phase === "go") return <><T size={19} center>{words("Everything is awake. Count it down out loud, and press together.")}</T><Do a={{ type: "go" }} kind="gold" title={t("go", "Launch!")} /><Both mine={v.pressed} theirs={v.partnerPressed} mate={mate} /></>;
  return <><Brief brief={brief} /><Bar label="Checklist" value={v.at} max={v.of} text={`${v.at} / ${v.of}`} tone={C.leaf} />
    {v.pages.map((p: any) => <Paper key={p.plate} pad={9}><Row gap={10}><T face="heavy" size={21} color={C.ink} style={{ width: 54 }}>{PLATES[p.plate]}</T><Row gap={5} wrap style={{ flex: 1 }}>{p.steps.map((s: any, i: number) => <View key={i} accessibilityLabel={`${i + 1}: ${nameOf(s)}`} style={{ alignItems: "center", width: 46 }}><SwitchMark shape={s.shape} tint={s.tint} size={32} /><T size={11.5} color={C.ink}>{i + 1}</T></View>)}</Row></Row></Paper>)}</>;
}

/* ---- Steering blind */
const Ship = ({ skin, size = 34 }: { skin: string; size?: number }) => <Svg width={size} height={size} viewBox="0 0 40 40">{skin === "sea" ? <><Path d="M5 22q15-14 28 0-13 12-28 0Z" fill="#e0a33e" /><Path d="M17 14v-6h6v6" fill="#c9973f" /><Circle cx={24} cy={21} r={3.5} fill="#bff0f0" /></> : skin === "road" ? <><Path d="M4 25v-7l8-2 5-7h10l5 7 5 2v7Z" fill="#f0c23e" /><Path d="M18 11h8l3 5H15Z" fill="#cfe8f0" /><Circle cx={12} cy={27} r={4} fill="#22282e" /><Circle cx={29} cy={27} r={4} fill="#22282e" /></> : <><Path d="M20 3q9 10 7 24H13Q11 13 20 3Z" fill="#e8e2d6" /><Circle cx={20} cy={15} r={4} fill="#5b9bd1" /><Path d="M13 21 7 31l6-2ZM27 21l6 10-6-2Z" fill="#c8553d" /><Path d="M17 29l3 9 3-9Z" fill="#ffb347" /></>}</Svg>;
const Rock = ({ skin }: { skin: string }) => <Svg width={34} height={30} viewBox="0 0 40 36">{skin === "sea" ? <Path d="M4 34V16l8-10 6 8 8-12 10 14v18Z" fill="#4a7f86" /> : skin === "road" ? <><Path d="M5 24q15-14 30 0-15 12-30 0Z" fill="#17120f" /><Path d="M9 23q11-8 22 0" stroke="#5a4b3a" strokeWidth={3} fill="none" /></> : <Path d="M6 20 14 6l14-2 8 12-5 14-15 3Z" fill="#7d8790" stroke="#a9b4bd" strokeWidth={2} />}</Svg>;
const Way = ({ v }: { v: any }) => <><Row style={{ justifyContent: "space-between" }}><Hearts n={v.hull} /><T size={15} face="bold">{`${v.row} / ${v.of}`}</T></Row><View style={{ height: 7, borderRadius: 4, backgroundColor: "#0a1722", overflow: "hidden" }}><View style={{ width: `${Math.max(0, v.next) * 100}%`, height: "100%", backgroundColor: v.next < 0.3 ? C.coral : C.brass }} /></View></>;
export function PilotA(p: PanelProps) {
  const { v, t, brief } = p, skin = t("skin", "space"); if (!v.ready || !v.partnerReady) return <Gate {...p} />;
  return <><Brief brief={brief} /><Way v={v} />
    <Row gap={6}>{Array.from({ length: v.lanes }, (_, i) => <View key={i} accessibilityLabel={i === v.lane ? words("You are here") : undefined} style={{ flex: 1, height: 66, borderRadius: 11, borderWidth: i === v.lane ? 2 : 1, borderColor: i === v.lane ? C.lamp : "#24404f", backgroundColor: "#0b1a25", alignItems: "center", justifyContent: "center" }}>{i === v.lane ? <Ship skin={skin} size={42} /> : <T color={C.dim} face="heavy" size={19}>{i + 1}</T>}</View>)}</Row>
    <Note tone={v.drift ? "bad" : "info"}>{v.drift ? v.drift > 0 ? "Something is about to push you one lane to the RIGHT." : "Something is about to push you one lane to the LEFT." : "It is calm. Nothing is pushing you."}</Note>
    <Row gap={10}><Do a={{ type: "steer", dir: -1 }} icon="left" title="Left" style={{ flex: 1, minHeight: 66 }} disabled={v.lane === 0} /><Do a={{ type: "steer", dir: 1 }} icon="right" title="Right" style={{ flex: 1, minHeight: 66 }} disabled={v.lane === v.lanes - 1} /></Row></>;
}
export function PilotB(p: PanelProps) {
  const { v, t, brief } = p, skin = t("skin", "space"); if (!v.ready || !v.partnerReady) return <Gate {...p} />;
  return <><Brief brief={brief} /><Way v={v} />
    <View style={{ gap: 5, padding: 8, borderRadius: 13, backgroundColor: "#07131c" }}>
      {[3, 2, 1, 0].map((d) => <Row key={d} gap={5} style={{ opacity: 1 - d * 0.13 }}><T size={13} color={d ? C.dim : C.lamp} style={{ width: 14 }}>{d + 1}</T>{Array.from({ length: v.lanes }, (_, l) => { const hit = v.ahead[d]?.[l]; return <Tile key={l} a={hit ? { type: "clear", ahead: d + 1, lane: l } : undefined} disabled={!hit || v.charge < 1} label={hit ? `${t("clear", "Clear it")}: ${d + 1}, ${l + 1}` : words("clear water")} size={36} style={{ flex: 1, height: 42, minHeight: 42, padding: 0, opacity: 1, backgroundColor: v.ahead[d] ? (hit ? "#2a2320" : "#0f2f2c") : "#0a1722", borderColor: d === 0 ? "#d9a44155" : "#17323f" }}>{hit ? <Rock skin={skin} /> : null}</Tile>; })}</Row>)}
      <Row gap={5}><View style={{ width: 14 }} />{Array.from({ length: v.lanes }, (_, l) => <View key={l} style={{ flex: 1, alignItems: "center", height: 38 }}>{l === v.lane ? <Ship skin={skin} /> : <T size={13.5} color={C.dim}>{l + 1}</T>}</View>)}</Row>
    </View>
    <T size={15.5} color={v.charge ? C.lamp : C.mute}>{`${t("clear", "Clear it")}: ${v.charge} / 2`}</T><Say>Press something in the way to get rid of it.</Say></>;
}

/* ---- Plates in the air */
export function Juggle(p: PanelProps) {
  const { v, mate, t, brief } = p; if (!v.ready || !v.partnerReady) return <Gate {...p} />;
  return <><Brief brief={brief} /><Bar label="Hold on" value={v.of - v.left} max={v.of} text={`${Math.ceil(v.left / 1000)} s`} tone={C.leaf} />
    <Head>{`${mate}: ${words("tell them")}`}</Head>{v.theirs.map((x: any) => <Bar key={x.id} label={`${words(x.name)}${x.surge ? " ⚠" : ""}`} value={x.level} text={x.level < 25 ? words("Nearly gone!") : `${x.level}`} tone={x.level < 25 ? C.coral : x.level < 50 ? C.brass : C.leaf} />)}
    <Head>Yours, but you cannot see how full they are</Head><Row gap={10}>{v.mine.map((x: any) => <Tile key={x.id} a={{ type: "tend", which: x.id }} label={`${t("tend", "Top up")}: ${words(x.name)}`} size={104} style={{ flex: 1 }}><T face="heavy" size={19} center>{x.name}</T><T size={15} color={C.lamp}>{t("tend", "Top up")}</T></Tile>)}</Row></>;
}

/* ---- Two halves of a wave */
const Knob = ({ which, label, less, more }: { which: string; label: string; less: string; more: string }) => <View style={{ gap: 5 }}><T size={15.5}>{label}</T><Row gap={8}><Do a={{ type: "knob", which, dir: -1 }} title={less} style={{ flex: 1 }} /><Do a={{ type: "knob", which, dir: 1 }} title={more} style={{ flex: 1 }} /></Row></View>;
const Heard = ({ v }: { v: any }) => v.heard.length ? <Paper pad={12}>{v.heard.map((h: string, i: number) => <T key={i} face="foundItalic" size={17} color={C.ink}>{h}</T>)}</Paper> : null;
export const SignalA = ({ v, brief }: PanelProps) => <><Brief brief={brief} /><T size={14.5} face="bold" color={C.lamp}>{`${words("What you see now")} · ${Math.min(v.round + 1, v.rounds)} / ${v.rounds}`}</T><View accessibilityLabel={`${words("Height")} ${v.now.tall}, ${words("humps")} ${6 - v.now.wide}`} style={{ alignItems: "center" }}><WaveShape w={v.now} /></View><Knob which="tall" label="Height" less="Lower" more="Taller" /><Knob which="shift" label="Slide along" less="Slide left" more="Slide right" /><Say>Your partner has the other knob: how wide the humps are.</Say><Heard v={v} /></>;
export const SignalB = ({ v, t, brief }: PanelProps) => <><Brief brief={brief} /><T size={14.5} face="bold" color={C.lamp}>{`${words("What it should be")} · ${Math.min(v.round + 1, v.rounds)} / ${v.rounds}`}</T><View accessibilityLabel={`${words("Height")} ${v.goal.tall}, ${words("humps")} ${6 - v.goal.wide}`} style={{ alignItems: "center" }}><WaveShape w={v.goal} color="#8fe0d0" /></View><Knob which="wide" label="How wide the humps are" less="Squeeze" more="Stretch" /><Do a={{ type: "lock" }} kind="gold" title={t("lock", "Compare")} /><Say>Your partner can change the height and slide it along.</Say><Heard v={v} /></>;

/* ---- Building a way up */
export function StackA({ v, t, brief }: PanelProps) {
  return <><Brief brief={brief} />{v.gaps.map((g: any, i: number) => <Row key={i} gap={12} style={{ borderRadius: 13, padding: 12, backgroundColor: g.done ? "rgba(127,199,138,0.16)" : "#10222f" }}><View style={{ width: 54, height: 78, justifyContent: "flex-end" }}><View style={{ height: 8 + g.need * 5.2, maxHeight: 78, borderTopWidth: 3, borderLeftWidth: 2, borderColor: g.done ? C.leaf : C.lamp, borderStyle: "dashed" }} /></View><View style={{ flex: 1 }}><T face="bold">{`${words("Gap")} ${i + 1}`}</T><T face="heavy" size={26} color={g.done ? C.leaf : C.lamp}>{g.need}</T></View>{g.done ? <Icon name="check" size={28} color={C.leaf} /> : <Do a={{ type: "climb", gap: i }} kind="gold" title={t("climb", "Climb it")} disabled={!g.piled} />}</Row>)}<Say>The number is how high the pile must be, exactly.</Say></>;
}
export function StackB({ v, brief }: PanelProps) {
  const [pick, setPick] = useState<number | null>(null), name = (b: any) => (v.names ? v.names[b.name % v.names.length] : `${b.name + 1}`);
  return <><Brief brief={brief} />
    <Row gap={8}>{v.gaps.map((g: any, i: number) => { const sum = g.pile.reduce((n: number, id: number) => n + v.blocks[id].h, 0); return <View key={i} style={{ flex: 1, gap: 5 }}><Tile testID={`pile-${i}`} disabled={g.done} on={pick !== null && !g.done} label={`${words("Gap")} ${i + 1}: ${sum}`} onPress={() => { if (pick !== null) { void act({ type: "put", block: pick, gap: i }); setPick(null); } }} style={{ minHeight: 118, justifyContent: "flex-end", backgroundColor: g.done ? "rgba(127,199,138,0.16)" : "#10222f" }}><T face="heavy" size={22} color={g.done ? C.leaf : C.lamp}>{sum}</T>{[...g.pile].reverse().map((id: number) => <View key={id} style={{ width: "88%", height: 6 + v.blocks[id].h * 6, borderRadius: v.blocks[id].flat ? 3 : 14, backgroundColor: v.blocks[id].flat ? "#c9973f" : "#7fb7b3", marginTop: 2 }} />)}</Tile>{g.done ? null : <Do small a={{ type: "take", gap: i }} title="Take one off" kind="quiet" disabled={!g.pile.length} />}</View>; })}</Row>
    <Head>{pick === null ? "Choose something, then choose where it goes" : "Now choose a pile"}</Head>
    <Row wrap gap={7}>{v.blocks.map((b: any) => <Tile key={b.id} testID={`block-${b.id}`} on={pick === b.id} disabled={b.used} label={`${words(name(b))}, ${b.h}, ${words(b.flat ? "flat" : "round")}`} onPress={() => setPick(pick === b.id ? null : b.id)} size={84}><Svg width={44} height={34} viewBox="0 0 44 34">{b.flat ? <Rect x={3} y={30 - b.h * 5} width={38} height={b.h * 5 + 2} rx={3} fill="#c9973f" /> : <Circle cx={22} cy={30 - b.h * 2.6} r={3 + b.h * 2.6} fill="#7fb7b3" />}</Svg><T size={13} center numberOfLines={1}>{name(b)}</T><T size={14.5} face="heavy" color={C.lamp}>{`${b.h}`}</T></Tile>)}</Row></>;
}

/* ---- Past the sleeping thing */
export function SneakA({ v, t, brief }: PanelProps) {
  const tone = v.mood === "calm" ? C.leaf : v.mood === "stirring" ? C.brass : C.coral, lid = v.mood === "calm" ? 3 : v.mood === "stirring" ? 11 : 20;
  return <><Brief brief={brief} /><View accessibilityLiveRegion="polite" style={{ alignItems: "center", gap: 8, borderRadius: 16, padding: 14, borderWidth: 3, borderColor: tone, backgroundColor: "#0b1a25" }}>
    <Svg width={190} height={92} viewBox="0 0 190 92">{[55, 135].map((x) => <G key={x}><Path d={`M${x - 34} 48q34-${lid * 1.9} 68 0-34 ${lid * 1.7}-68 0Z`} fill="#f2e6a0" stroke={tone} strokeWidth={4} />{lid > 5 ? <Path d={`M${x} ${48 - lid * 0.8}q5 ${lid * 0.8} 0 ${lid * 1.6}-5-${lid * 0.8} 0-${lid * 1.6}Z`} fill="#14100c" /> : null}</G>)}</Svg>
    <T face="heavy" size={23} color={tone}>{t(v.mood, v.mood === "calm" ? "Calm" : v.mood === "stirring" ? "Stirring" : "Awake!")}</T>{v.mood === "calm" ? <View style={{ alignSelf: "stretch" }}><Bar label="Safe for about" value={Math.min(6000, v.left)} max={6000} text={`${Math.ceil(v.left / 1000)} s`} tone={v.left < 1800 ? C.coral : C.leaf} /></View> : v.deep ? <Note tone="bad">It is properly awake. Only you can settle it.</Note> : null}</View>
    <Do a={{ type: "distract" }} kind="gold" title={v.ready > 0 ? `${t("distract", "Settle it")} (${Math.ceil(v.ready / 1000)} s)` : t("distract", "Settle it")} disabled={v.ready > 0 || v.mood === "calm"} /><Bar label="Your partner's way across" value={v.at} max={v.of} text={`${v.at} / ${v.of}`} /></>;
}
export function SneakB({ v, brief }: PanelProps) {
  return <><Brief brief={brief} /><Row gap={5} style={{ justifyContent: "center" }}>{[0, 1, 2, 3, 4].map((d) => { const n = v.at + d, bad = v.squeaks.includes(n), end = n === v.of; return n > v.of ? <View key={d} style={{ flex: 1 }} /> : <View key={d} accessibilityLabel={d === 0 ? words("You are here") : bad ? words("noisy") : words("quiet")} style={{ flex: 1, height: 92, borderRadius: 11, borderWidth: d === 0 ? 3 : 1, borderColor: d === 0 ? C.lamp : bad ? C.coral : "#24404f", backgroundColor: end ? "#1d4a38" : bad ? "#3a1f1b" : "#10222f", alignItems: "center", justifyContent: "center" }}>{d === 0 ? <Icon name="user" size={30} color={C.lamp} /> : bad ? <><Svg width={34} height={34} viewBox="0 0 34 34"><Path d="M4 24l6-12 5 9 5-14 5 13 5-5" stroke={C.coral} strokeWidth={3} fill="none" strokeLinejoin="round" /></Svg><T size={12} color={C.coral}>noisy</T></> : end ? <Icon name="flag" size={26} color={C.leaf} /> : <T color={C.dim}>·</T>}</View>; })}</Row>
    <Bar label="The way across" value={v.at} max={v.of} text={`${v.at} / ${v.of}`} tone={C.leaf} /><Row gap={10}><Do a={{ type: "step" }} title="One step" style={{ flex: 1, minHeight: 66 }} /><Do a={{ type: "hop" }} kind="gold" title="Hop over one" style={{ flex: 1, minHeight: 66 }} /></Row><Say>Do not move until your partner says it is calm.</Say></>;
}

/* ---- Singing each other's garden open */
const FLOWERS = ["#e58aa6", "#f0b04a", "#8fb8f0", "#c79be8", "#f08a6a", "#f2e08a"];
export function Bloom({ v, t, brief }: PanelProps) {
  const win = t("skin", "flowers") === "windows";
  return <><Brief brief={brief} /><Row wrap gap={6} style={{ justifyContent: "center", borderRadius: 14, padding: 9, backgroundColor: v.mine ? "rgba(127,199,138,0.16)" : "#0b1a25" }}>{v.open.map((o: boolean, i: number) => <View key={i} accessibilityLabel={`${i + 1}: ${words(o ? "open" : "shut")}`} style={{ alignItems: "center" }}><FlowerMark open={o} tint={FLOWERS[i]} window={win} /><T size={13} color={C.dim}>{i + 1}</T></View>)}</Row>
    <T size={15.5} color={v.mine ? C.leaf : C.mute}>{v.mine ? "Your side is all awake. Now help your partner's." : "Your partner changes these. Tell them what you see."}</T>
    <Head>{v.theirs ? "Your partner's side is all awake" : "These change your partner's side"}</Head><Row gap={8}>{Array.from({ length: v.notes }, (_, i) => <Tile key={i} a={{ type: "sing", note: i }} disabled={v.theirs} label={`${t("sing", "Sing")} ${i + 1}`} size={62} style={{ flex: 1, minHeight: 84 }}><Glyph id={[0, 3, 12, 14, 18][i]} size={38} color={C.lamp} /><T size={13.5}>{`${t("sing", "Sing")} ${i + 1}`}</T></Tile>)}</Row></>;
}

/* ---- Parts and plans */
export const BlueprintA = ({ v, t, brief }: PanelProps) => <><Brief brief={brief} /><Paper pad={12}><Row wrap gap={10} style={{ justifyContent: "center" }}>{v.goal.map((g: any, i: number) => <View key={i} style={{ alignItems: "center" }}><T face="heavy" size={16} color={C.ink}>{i + 1}</T><View style={{ borderWidth: 1.5, borderStyle: "dashed", borderColor: C.inkSoft, borderRadius: 8, padding: 4 }}><PartShape part={g.part} rot={g.rot} size={84} color="#2f5d73" /></View></View>)}</Row></Paper><Bar label="Places filled" value={v.filled} max={v.goal.length} text={`${v.filled} / ${v.goal.length}`} /><Do a={{ type: "test" }} kind="gold" title={t("test", "Test it")} disabled={!v.full} />{v.right !== null && v.right < v.goal.length ? <Note tone="bad">{`${words("Right so far")}: ${v.right} / ${v.goal.length}`}</Note> : null}</>;
export function BlueprintB({ v, brief }: PanelProps) {
  const [part, setPart] = useState<number | null>(null), [rot, setRot] = useState(0);
  return <><Brief brief={brief} />
    <Row gap={8} style={{ justifyContent: "center" }}>{v.slots.map((s: any, i: number) => <Tile key={i} a={part === null ? undefined : { type: "fit", slot: i, part, rot }} onPress={() => setPart(null)} disabled={part === null} dim={false} label={`${words("Place")} ${i + 1}`} size={76} style={{ opacity: 1, flex: 1, minHeight: 104, borderStyle: s ? "solid" : "dashed", borderColor: part === null ? "#3b5563" : C.lamp }}><T face="heavy" size={15} color={C.lamp}>{i + 1}</T>{s ? <PartShape part={s.part} rot={s.rot} size={66} /> : <View style={{ height: 66 }} />}</Tile>)}</Row>
    {part === null ? <Head>Choose a part</Head> : <Row gap={12} style={{ alignItems: "center" }}><PartShape part={part} rot={rot} size={92} color={C.lamp} /><View style={{ flex: 1, gap: 6 }}><Tile testID="turn-part" label="Turn it" onPress={() => setRot((rot + 1) % 4)} size={52}><Row gap={8}><Icon name="swap" size={20} color={C.lamp} /><T face="bold">Turn it</T></Row></Tile><T size={15} color={C.mute}>Now choose its place above.</T></View></Row>}
    <Row wrap gap={7} style={{ justifyContent: "center" }}>{Array.from({ length: 8 }, (_, i) => <Tile key={i} testID={`part-${i}`} on={part === i} label={`${words("Part")} ${i + 1}`} onPress={() => { setPart(i); setRot(0); }} size={80}><PartShape part={i} rot={0} size={64} color={part === i ? C.lamp : "#8aa3af"} /></Tile>)}</Row></>;
}

/* ---- Its own language */
const LAMPS = ["#e2604c", "#f0c04a", "#6fb27a", "#5b9bd1", "#b98ae0"], LAMP_NAMES = ["Red", "Yellow", "Green", "Blue", "Purple"];
const Dot = ({ i, size = 34, dim }: { i: number; size?: number; dim?: boolean }) => <View accessibilityLabel={words(LAMP_NAMES[i])} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: LAMPS[i], opacity: dim ? 0.35 : 1, borderWidth: 2, borderColor: "#fff3d2" }} />;
export const EchoA = ({ v, t, brief }: PanelProps) => <><Brief brief={brief} /><T size={14.5} face="bold" color={C.lamp}>{`${v.round + 1} / ${v.rounds}`}</T>{v.seq ? <Row wrap gap={8} style={{ justifyContent: "center", borderRadius: 14, padding: 12, backgroundColor: "#0b1a25" }}>{v.seq.map((c: number, i: number) => <View key={i} style={{ alignItems: "center", gap: 2 }}><Dot i={c} size={42} /><T size={12.5} color={C.dim}>{i + 1}</T></View>)}</Row> : <Do a={{ type: "listen" }} kind="gold" title={t("listen", "Listen")} />}<Paper pad={12}><T size={14} face="bold" color={C.inkSoft}>What each colour means</T><Row wrap gap={12} style={{ marginTop: 6 }}>{v.chart.map((w: string, i: number) => <Row key={i} gap={6}><Dot i={i} size={24} /><T face="bold" color={C.ink}>{w}</T></Row>)}</Row></Paper></>;
export const EchoB = ({ v, brief }: PanelProps) => <><Brief brief={brief} /><Bar label={`${words("Sentence")} ${v.round + 1} / ${v.rounds}`} value={v.at} max={v.len} text={`${v.at} / ${v.len}`} tone={C.leaf} /><Paper pad={12}><T size={14} face="bold" color={C.inkSoft}>What each key says</T><Row wrap gap={13} style={{ marginTop: 6 }}>{[...v.chart.keys()].sort((a, b) => (a * 7 + v.round * 3 + 2) % 5 - (b * 7 + v.round * 3 + 2) % 5).map((i: number) => <Row key={i} gap={6}><Glyph id={[0, 4, 13, 17, 21][i]} size={26} color={C.ink} /><T face="bold" color={C.ink}>{v.chart[i]}</T></Row>)}</Row></Paper><Row gap={8}>{v.chart.map((w: string, i: number) => <Tile key={i} a={{ type: "key", key: i }} disabled={!v.heard} label={words(w)} style={{ flex: 1, minHeight: 88 }}><Glyph id={[0, 4, 13, 17, 21][i]} size={42} color={C.lamp} /></Tile>)}</Row><T size={15.5} color={C.mute}>{v.heard ? "Your partner knows what comes next." : "Your partner has to listen to it first."}</T></>;
export const Dial8 = ({ dir, size = 150, label, color = "#ffd58a" }: { dir: number; size?: number; label: string; color?: string }) => <View accessibilityLabel={`${label}: ${words(["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"][dir])}`} style={{ alignItems: "center" }}><Svg width={size} height={size} viewBox="0 0 150 150"><Circle cx={75} cy={75} r={68} fill="#0c1d29" stroke={C.brass} strokeWidth={4} />{Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4, x = 75 + Math.sin(a) * 56, y = 75 - Math.cos(a) * 56; return i === dir ? <G key={i}><Circle cx={x} cy={y} r={15} fill={color} />{Array.from({ length: 8 }, (_, k) => <SLine key={k} x1={x + Math.cos(k * 0.785) * 17} y1={y + Math.sin(k * 0.785) * 17} x2={x + Math.cos(k * 0.785) * 22} y2={y + Math.sin(k * 0.785) * 22} stroke={color} strokeWidth={2.5} />)}</G> : <Circle key={i} cx={x} cy={y} r={4} fill="#48626f" />; })}<Path d={`M75 75L${75 + Math.sin((dir * Math.PI) / 4) * 34} ${75 - Math.cos((dir * Math.PI) / 4) * 34}`} stroke={color} strokeWidth={5} strokeLinecap="round" /><Circle cx={75} cy={75} r={5} fill={C.brass} /></Svg><T size={15} face="bold">{label}</T></View>;
