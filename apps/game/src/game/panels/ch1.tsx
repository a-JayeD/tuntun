import { labels, spoken, words } from "../../lib/words";
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import Svg, { Circle, G, Path, Rect } from "react-native-svg";
import { room } from "../../state/room";
import { Note, Paper, Row, T } from "../../ui/kit";
import { Glyph, TIDE_NAMES, Tide } from "../../ui/signs";
import { C, useSpace } from "../../ui/theme";
import { Bar, Both, Do, Gauge, Head, type PanelProps, Say, Steps, Tile, cap } from "./parts";

/* ---- 1. The bird in the box */
const Wing = ({ up, done }: { up: boolean; done: boolean }) => <Svg width={44} height={54} viewBox="0 0 44 54"><Path d={up ? "M22 48V24M22 24Q8 20 6 4q16 2 16 20ZM22 24Q36 20 38 4 22 6 22 24" : "M22 6v24M22 30Q8 34 6 50q16-2 16-20ZM22 30q14 4 16 20-16-2-16-20"} stroke={done ? C.leaf : "#f0d9a4"} fill={done ? "rgba(127,199,138,0.2)" : "rgba(240,217,164,0.12)"} strokeWidth={2.4} strokeLinejoin="round" /></Svg>;
export function ChimeA({ v }: PanelProps) {
  return v.phase === "chime" ? <>
    <Say>Little wings are engraved around the lid. Up means a high note, down means a low one. The bells are in your partner's room.</Say>
    <Row gap={6} wrap style={{ justifyContent: "center", padding: 12, borderRadius: 14, backgroundColor: "#6b4a26" }}>{v.pattern.map((p: number, i: number) => <View key={i} accessibilityLabel={labels(`${i + 1}`, p ? "wings up" : "wings down", i < v.played && "played")} style={{ alignItems: "center" }}><Wing up={!!p} done={i < v.played} /><T size={13} color="#f0d9a4">{i + 1}</T></View>)}</Row>
    <Bar label="Notes the box has accepted" value={v.played} max={v.pattern.length} text={`${v.played} of ${v.pattern.length}`} tone={C.leaf} />
  </> : <>
    <Say>The latch is open. There is a key in its side, and only your partner can see the winding gauge.</Say>
    <View style={{ alignItems: "center", gap: 8 }}><Svg width={130} height={130} viewBox="0 0 130 130"><G rotation={v.wound * 45} origin="65,65"><Circle cx={65} cy={65} r={48} fill="none" stroke={C.brass} strokeWidth={6} strokeDasharray="9 7" /><Path d="M65 65V24M53 30a12 12 0 1 1 24 0 12 12 0 1 1-24 0Z" stroke={C.brass} strokeWidth={7} fill="#0c1d29" /></G><Circle cx={65} cy={65} r={9} fill={C.brass} /></Svg><T face="heavy" size={20}>{v.wound === 0 ? "Not wound yet" : v.wound === 1 ? "1 turn" : `${v.wound} turns`}</T></View>
    <Row gap={10} style={{ justifyContent: "center" }}><Do a={{ type: "crank" }} kind="gold" title="Wind once" /><Do a={{ type: "release" }} title="Let go of the key" disabled={!v.wound} /></Row>
  </>;
}
export function ChimeB({ v }: PanelProps) {
  if (v.phase !== "chime") return <><Say>The box upstairs has a spring, and this old gauge shows how tight it likes to be. Your partner cannot see it.</Say><View style={{ alignItems: "center" }}><Gauge value={v.gauge} min={0} max={12} ticks={12} size={190} label={`${v.gauge} turns, no more and no less`} /></View></>;
  return <>
    <Say>Two bells on the wall, connected to something upstairs. The order is written where you cannot see it.</Say>
    <Row gap={16} style={{ justifyContent: "center" }}>{([1, 0] as const).map((n) => <Tile key={n} a={{ type: "ring", note: n }} label={n ? "Ring the high bell" : "Ring the low bell"} size={132}><Svg width={n ? 62 : 84} height={86} viewBox="0 0 84 86"><Path d="M42 8v8M16 62q8-8 8-24 0-20 18-20t18 20q0 16 8 24ZM36 68a6 6 0 0 0 12 0" fill="#c9953c" stroke="#f5d48c" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" /></Svg><T face="bold">{n ? "High" : "Low"}</T></Tile>)}</Row>
    <Row gap={6} style={{ justifyContent: "center" }}>{Array.from({ length: v.length }, (_, i) => <View key={i} style={{ width: 15, height: 15, borderRadius: 8, backgroundColor: i < v.played ? C.leaf : "#22394a" }} />)}</Row>
    <Say with={{ n: v.played }}>{v.played ? "{n} right so far. A wrong note starts it over." : "A wrong note starts it over."}</Say>
  </>;
}

/* ---- 2. The wave comes in */
const VALVE = ["I", "II", "III", "IV", "V"];
export function FloodA({ v }: PanelProps) {
  if (!v.gauges) return <Say>You are too far from the gauges to read them.</Say>;
  return <><Say>Each needle belongs to a valve downstairs. Red means that valve will hit back if it is touched. They keep changing.</Say><Row wrap gap={12} style={{ justifyContent: "center" }}>{v.gauges.map((g: any) => <View key={g.id} style={{ alignItems: "center" }}><Gauge value={g.closed ? 0 : g.high ? 88 : 24} min={0} max={100} ticks={4} hide size={104} label={`Valve ${VALVE[g.id]}`} zones={[[0, 55, C.leaf], [55, 100, C.coral]]} /><T size={15.5} face="bold" color={g.closed ? C.mute : g.high ? C.coral : C.leaf}>{g.closed ? "Closed" : g.high ? "Wait" : "Safe"}</T></View>)}</Row></>;
}
export const FloodStrip = ({ v, role }: PanelProps) => <View style={{ width: 300, borderRadius: 13, padding: 10, backgroundColor: "rgba(9,20,31,0.82)" }}><Bar label="Water in the archive" value={v.level} tone={v.level > 70 ? C.coral : C.tide} text={v.allClosed ? role === "A" ? "Pump it dry!" : "Waiting for the pump" : `${v.level}%`} /></View>;

/* ---- 3. Power to the bones */
const LINES = ["Lamp", "Rotation", "Pump"];
export function FusesA({ v, mate }: PanelProps) {
  return <>
    <Say>The board shows what each line needs. Your partner has the fuses, and knows what they are worth. You can multiply a whole line.</Say>
    {LINES.map((n, l) => <View key={n} style={{ borderRadius: 13, padding: 12, gap: 8, backgroundColor: "#10222f", borderWidth: 1, borderColor: v.readings[l] === v.targets[l] ? C.leaf : "transparent" }}>
      <Row style={{ justifyContent: "space-between" }}><Head>{n}</Head><Row gap={12}><T>{`Needs ${v.targets[l]}`}</T><T face="heavy" color={v.readings[l] === v.targets[l] ? C.leaf : v.readings[l] > v.targets[l] ? C.coral : C.lamp}>{`Has ${v.readings[l]}`}</T></Row></Row>
      <Row gap={8}>{[1, 2, 3].map((x) => <Tile key={x} a={{ type: "tap", line: l, value: x }} on={v.taps[l] === x} label={`${n} line times ${x}`} size={46} style={{ flex: 1 }}><T face="bold">{`×${x}`}</T></Tile>)}</Row>
    </View>)}
    <Do a={{ type: "main" }} kind="gold" title={v.main ? "Main switch is on" : "Throw the main switch"} disabled={v.main} icon="bolt" /><Both mine={v.main} theirs={v.breaker} mate={mate} done="Switch on" />
  </>;
}
export function FusesB({ v, mate }: PanelProps) {
  const [pick, setPick] = useState<number | null>(null), free = v.fuses.map((_: number, i: number) => i).filter((i: number) => !v.slots.includes(i));
  return <>
    <Say>Three lines, two sockets each. The numbers a line needs are on your partner's board.</Say>
    {LINES.map((n, l) => <Row key={n} gap={9}><T face="bold" style={{ width: 78 }}>{n}</T>{[l * 2, l * 2 + 1].map((s) => { const f = v.slots[s]; return <Tile key={s} testID={`slot-${s}`} label={f === null ? `Empty ${n} socket` : `${n} socket holds ${v.fuses[f]}`} on={pick !== null && f === null} style={{ flex: 1 }} onPress={() => { if (pick !== null) { void room.act({ type: "place", fuse: pick, slot: s }); setPick(null); } else if (f !== null) void room.act({ type: "pull", slot: s }); }}>{f === null ? <T color={C.dim}>empty</T> : <Fuse n={v.fuses[f]} />}</Tile>; })}</Row>)}
    <Head>{pick === null ? free.length ? "Fuses in the drawer" : "Every socket is filled" : `Now choose a socket for the ${v.fuses[pick]}`}</Head>
    <Row wrap gap={9}>{free.map((i: number) => <Tile key={i} testID={`fuse-${i}`} on={pick === i} label={`Fuse worth ${v.fuses[i]}`} onPress={() => setPick(pick === i ? null : i)}><Fuse n={v.fuses[i]} /></Tile>)}</Row>
    <Do a={{ type: "breaker" }} kind="gold" title={v.breaker ? "Breaker is on" : "Close the breaker"} disabled={v.breaker} icon="bolt" /><Both mine={v.breaker} theirs={v.main} mate={mate} done="Switch on" />
  </>;
}
const Fuse = ({ n }: { n: number }) => <View style={{ width: 62, height: 40, alignItems: "center", justifyContent: "center" }}><Svg width={62} height={40} viewBox="0 0 62 40" style={{ position: "absolute" }}><Rect x={10} y={9} width={42} height={22} rx={5} fill="#e7eef0" opacity={0.9} /><Rect x={2} y={6} width={11} height={28} rx={3} fill={C.brass} /><Rect x={49} y={6} width={11} height={28} rx={3} fill={C.brass} /></Svg><T face="heavy" size={18} color="#1b2b35">{n}</T></View>;

/* ---- 4. The sealed stair */
export function GlyphsA({ v }: PanelProps) {
  const { short } = useSpace(); // on a phone held sideways, all four in one row
  const press = v.phase === "press";
  return <>
    <Say>{press ? "Four carvings, no labels. Your partner has a journal full of marks, and somewhere in it is the order to press these. Describe them." : "Three carvings light up above the door. The wheels that match them are downstairs."}</Say>
    {press ? <Row wrap gap={short ? 7 : 12} style={{ justifyContent: "center" }}>{v.engraved.map((g: number, i: number) => <Tile key={g} a={{ type: "press", glyph: g }} label={labels(`Carving ${i + 1}`, v.pressed.includes(g) && "pressed")} disabled={v.pressed.includes(g)} on={v.pressed.includes(g)} size={short ? 82 : 104} style={{ backgroundColor: "#565b5c" }}><Glyph id={g} size={short ? 60 : 76} color={v.pressed.includes(g) ? C.lamp : "#1d2323"} width={3.6} /></Tile>)}</Row>
      : <Row gap={14} style={{ justifyContent: "center" }}>{v.signs?.map((s: number, i: number) => <View key={i} style={{ alignItems: "center", gap: 4 }}><View accessibilityLabel={spoken(`Sign ${i + 1}: ${TIDE_NAMES[s]}`)} style={{ padding: 9, borderRadius: 12, backgroundColor: "#3b4445" }}><Tide id={s} size={72} color={C.lamp} width={3.4} /></View><T face="bold">{`Wheel ${i + 1}`}</T></View>)}</Row>}
  </>;
}
export function GlyphsB({ v }: PanelProps) {
  const { short } = useSpace();
  if (v.phase !== "press") return <>
    <Say>Three wheels have come unlocked. Your partner can see what they should show.</Say>
    <Row gap={12} style={{ justifyContent: "center" }}>{v.wheels.map((w: number, i: number) => <View key={i} style={{ alignItems: "center", gap: 6 }}><Do small a={{ type: "wheel", wheel: i, dir: 1 }} title="" label={`Wheel ${i + 1} forward`} icon="up" /><View accessibilityLiveRegion="polite" accessibilityLabel={spoken(`Wheel ${i + 1} shows ${TIDE_NAMES[w]}`)} style={{ padding: 9, borderRadius: 40, borderWidth: 3, borderColor: C.brass, backgroundColor: "#3b4445" }}><Tide id={w} size={56} color="#f0e3c2" width={3.4} /></View><Do small a={{ type: "wheel", wheel: i, dir: -1 }} title="" label={`Wheel ${i + 1} back`} icon="down" /></View>)}</Row>
    <Do a={{ type: "open" }} kind="gold" title="Lean on the door" />
  </>;
  return <>
    <Say>The keepers wrote their marks in columns, top to bottom. Only one column holds all four of the carvings your partner can see. Read them in that column's order.</Say>
    <Paper pad={short ? 8 : 12}><Row gap={6} style={{ justifyContent: "space-around", alignItems: "flex-start" }}>{v.columns.map((col: number[], c: number) => <View key={c} accessibilityLabel={spoken(`Column ${c + 1}`)} style={{ alignItems: "center", gap: short ? 2 : 5, paddingHorizontal: 3, borderLeftWidth: c ? 1 : 0, borderColor: "rgba(60,42,22,0.25)", flex: 1 }}><T face="found" size={17} color={C.ink}>{["I", "II", "III", "IV", "V", "VI"][c]}</T>{col.map((g) => <Glyph key={g} id={g} size={short ? 31 : 40} color="#3a2a18" width={2.8} />)}</View>)}</Row></Paper>
    {v.pressedCount ? <Note tone="good">{`${v.pressedCount} of 4 carvings have clicked into place.`}</Note> : null}
  </>;
}

/* ---- 5. Aligning the lens */
export function LensA({ v }: PanelProps) {
  const want = useRef({ b: v.bearing, e: v.elevation }), [shown, setShown] = useState(want.current), t = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => { if (!t.current) { want.current = { b: v.bearing, e: v.elevation }; setShown(want.current); } }, [v.bearing, v.elevation]);
  const move = (b: number, e: number) => { want.current = { b: (want.current.b + b + 360) % 360, e: Math.max(0, Math.min(40, want.current.e + e)) }; setShown({ ...want.current }); clearTimeout(t.current); t.current = setTimeout(() => { t.current = undefined; void room.act({ type: "aim", bearing: want.current.b, elevation: want.current.e }); }, 220); };
  return <>
    <Row wrap gap={10} style={{ justifyContent: "center" }}>{([["Wind from", v.wind], ["Tide", v.tide], ["Moon", v.moon], ["Barometer", String(v.barometer)]] as const).map(([k, x]) => <View key={k} style={{ minWidth: 100, borderRadius: 11, paddingVertical: 8, paddingHorizontal: 13, backgroundColor: "#10222f", alignItems: "center" }}><T size={14} color={C.mute}>{k}</T><T face="heavy" size={20} color={C.lamp}>{k === "Moon" || k === "Tide" ? cap(x) : x}</T></View>)}</Row>
    <Say>Read these to your partner. They have the keepers' tables, and will give you two numbers back.</Say>
    <Row gap={18} style={{ justifyContent: "center" }} wrap><Gauge value={shown.b} min={0} max={360} from={0} to={360} ticks={8} size={140} label="Bearing" unit=" degrees" /><Gauge value={shown.e} min={0} max={40} from={-90} to={90} ticks={4} size={140} label="Height" unit=" degrees" /></Row>
    <Steps id="bearing" label="Bearing" value={`${shown.b}°`} steps={[5, 30, 90]} onStep={(d) => move(d, 0)} disabled={v.locked} /><Steps id="elevation" label="Height" value={`${shown.e}°`} steps={[2, 10]} onStep={(d) => move(0, d)} disabled={v.locked} />
    <View style={{ gap: 5 }}><Head>The platform is tilting</Head><View accessibilityLabel={spoken(v.tilt === 0 ? "Level" : v.tilt < 0 ? `Too light by a ${Math.abs(v.tilt) > 4 ? "lot" : "little"}` : `Too heavy by a ${v.tilt > 4 ? "lot" : "little"}`)} style={{ height: 30, borderRadius: 15, backgroundColor: "#0a1722", justifyContent: "center" }}><View style={{ position: "absolute", left: "50%", width: 34, marginLeft: -17, top: 3, bottom: 3, borderRadius: 14, borderWidth: 2, borderColor: C.leaf }} /><View style={{ position: "absolute", left: `${50 + v.tilt * 5.4}%`, width: 22, height: 22, marginLeft: -11, borderRadius: 11, backgroundColor: v.tilt === 0 ? C.leaf : C.lamp }} /></View><Row style={{ justifyContent: "space-between" }}><T size={14} color={C.mute}>Needs more weight</T><T size={14} color={C.mute}>Needs less</T></Row></View>
    <Do a={{ type: "lock" }} kind={v.locked ? "line" : "gold"} title={v.locked ? "Unlock the aim" : "Lock the aim"} icon="lock" />{v.lastWrong && !v.locked ? <Note tone="bad">{v.lastWrong}</Note> : null}{v.clamped ? <Note tone="good">The counterweight is clamped.</Note> : null}
  </>;
}
export function LensB({ v }: PanelProps) {
  return <>
    <Say>Your partner can read the weather but not this page. Ask for the wind, the tide, the moon and the barometer.</Say>
    <Paper pad={11}><T face="found" size={19} color={C.ink}>Bearing, by tide and wind</T>
      <View style={{ marginTop: 6 }}><Row gap={2}>{["", ...v.winds].map((w: string, i: number) => <T key={i} size={14} face="bold" color={C.ink} center style={{ flex: i ? 1 : 1.25 }}>{w}</T>)}</Row>{v.table.map((r: number[], t: number) => <Row key={t} gap={2} style={{ borderTopWidth: 1, borderColor: "rgba(60,42,22,0.25)", paddingVertical: 4 }}><T size={14.5} face="bold" color={C.ink} style={{ flex: 1.25 }}>{cap(v.tides[t])}</T>{r.map((x, i) => <T key={i} size={14.5} color={C.ink} center style={{ flex: 1 }}>{x}</T>)}</Row>)}</View>
      <T face="foundItalic" size={16.5} color={C.ink} style={{ marginTop: 8 }}>{`If the barometer is below ${v.baroRule.below}, add ${v.baroRule.add} to the bearing. Past 360, begin again from 0.`}</T></Paper>
    <Paper pad={11}><T face="found" size={19} color={C.ink}>Height, by moon</T><Row gap={14} wrap style={{ marginTop: 4 }}>{v.moons.map((m: string, i: number) => <T key={m} size={16.5} color={C.ink}><T face="bold" size={16.5} color={C.ink}>{cap(m)}</T>{` ${v.elev[i]}`}</T>)}</Row><T face="foundItalic" size={16.5} color={C.ink} style={{ marginTop: 4 }}>{`On a ${v.moonRule.moon} moon, add ${v.moonRule.add}.`}</T></Paper>
    <Head>Counterweights</Head><Say>You cannot feel the tilt from down here. Your partner can.</Say>
    <Row gap={9}>{v.weights.map((w: number, i: number) => <Tile key={w} a={{ type: "weight", index: i }} on={v.on[i]} disabled={v.clamped} label={`Weight ${w}, ${v.on[i] ? "on" : "off"}`} style={{ flex: 1 }}><Svg width={26 + i * 5} height={34} viewBox="0 0 40 40" preserveAspectRatio="none"><Path d="M14 12a6 6 0 1 1 12 0M8 14h24l5 22H3Z" fill={v.on[i] ? C.brass : "#4a5a63"} stroke="#0c1a22" strokeWidth={2} /></Svg><T face="bold">{w}</T></Tile>)}</Row>
    <Do a={{ type: "clamp" }} kind={v.clamped ? "line" : "gold"} title={v.clamped ? "Release the clamp" : "Clamp the counterweight"} icon="lock" />{v.locked ? <Note tone="good">The aim is locked.</Note> : null}
  </>;
}

/* ---- 6. The beacon */
export function BeaconA({ v, mate }: PanelProps) {
  if (v.phase === "levers") return <Lever v={v} mate={mate} />;
  const p = (r: number, d: number) => [110 + Math.sin((d * Math.PI) / 180) * r, 110 - Math.cos((d * Math.PI) / 180) * r], [bx, by] = p(98, v.angle), [l0, l1] = p(98, v.angle - 13), [r0, r1] = p(98, v.angle + 13);
  return <>
    <View style={{ alignItems: "center" }}><Svg width={250} height={250} viewBox="0 0 220 220" accessibilityLabel={spoken(`${v.isles.filter((i: any) => i.lit).length} of ${v.isles.length} islands lit`)}><Circle cx={110} cy={110} r={102} fill="#0b2230" stroke={C.brass} strokeWidth={4} /><Circle cx={110} cy={110} r={66} stroke="#1d4254" strokeWidth={1.5} fill="none" /><Path d={`M110 110L${l0} ${l1}A98 98 0 0 1 ${r0} ${r1}Z`} fill="#ffe29a" opacity={0.75} /><Path d={`M110 110L${bx} ${by}`} stroke="#fff6da" strokeWidth={2} />{v.isles.map((i: any, k: number) => { const [x, y] = p(80, i.bearing); return <G key={k}><Path d={`M${x - 13} ${y + 7}q13-24 26 0Z`} fill={i.lit ? "#ffd58a" : "#38586a"} stroke={i.lit ? "#fff3d2" : "#6f93a5"} strokeWidth={2} />{i.lit ? <Circle cx={x} cy={y - 11} r={4} fill="#fff" /> : null}</G>; })}<Circle cx={110} cy={110} r={9} fill={C.lamp} /></Svg></View>
    <View accessibilityLiveRegion="polite" style={{ borderRadius: 13, padding: 11, alignItems: "center", backgroundColor: v.strobe === "good" ? "rgba(127,199,138,0.2)" : "rgba(226,122,97,0.18)" }}><T face="heavy" size={20} color={v.strobe === "good" ? C.leaf : C.coral}>{v.strobe === "good" ? "Steady. Hold that speed." : v.strobe === "slow" ? words("Too slow. Tell your partner: faster.") : words("Too fast. Tell your partner: slower.")}</T></View>
    <Do a={{ type: "flash" }} kind="gold" title="Flash the shutter" icon="sun" /><Say>Flash as the beam crosses an island that is still dark. It only carries when the light is steady.</Say>
  </>;
}
export function BeaconB({ v, mate }: PanelProps) {
  if (v.phase === "levers") return <Lever v={v} mate={mate} />;
  return <><View style={{ alignItems: "center" }}><Gauge value={v.rpm} min={0} max={18} ticks={9} size={190} label="Turbine speed" /></View><Say>The right speed keeps changing, and only your partner can see it. Listen for faster, slower and steady.</Say><Row gap={12}><Do a={{ type: "stoke" }} kind="gold" title="Stoke, faster" style={{ flex: 1 }} /><Do a={{ type: "vent" }} title="Vent, slower" style={{ flex: 1 }} /></Row><T center>{`${v.lit} of ${v.of} islands have answered`}</T></>;
}
function Lever({ v, mate }: { v: any; mate: string }) {
  return <View style={{ alignItems: "center", gap: 14 }}><T size={19} center>{words("Two levers, one moment. Count it down out loud and pull together.")}</T><Tile a={{ type: "lever" }} label="Pull the lever" size={170} on={v.pulled}><Svg width={110} height={130} viewBox="0 0 110 130"><Rect x={30} y={96} width={50} height={26} rx={6} fill="#5a4326" /><G rotation={v.pulled ? 38 : -28} origin="55,104"><Path d="M55 104V28" stroke={C.brass} strokeWidth={9} strokeLinecap="round" /><Circle cx={55} cy={22} r={15} fill={C.coral} /></G></Svg><T face="bold" size={19}>{v.pulled ? "Pulled" : "Pull"}</T></Tile><Both mine={v.pulled} theirs={v.partnerPulled} mate={mate} done="Pulled" /></View>;
}
