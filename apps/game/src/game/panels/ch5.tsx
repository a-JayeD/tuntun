import { spoken, words } from "../../lib/words";
import { useState } from "react";
import { View } from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { act } from "../live";
import { Icon } from "../../ui/icons";
import { Note, Paper, Row, T } from "../../ui/kit";
import { Curio, type CurioLook } from "../../ui/signs";
import { C, useSpace } from "../../ui/theme";
import { Bar, Both, Do, Head, type PanelProps, Say, Tile, cap } from "./parts";

/* ---- 1. Checking in */
export function CheckinA({ v, mate }: PanelProps) {
  if (v.phase !== "form") return <Say with={{ mate }}>{"The form is accepted. There is a bell by the stairs, and {mate} knows how many times to ring it."}</Say>;
  return <><Say with={{ mate }}>{"The receptionist wants the form filled in the way you filled it in last time. You have never been here. {mate} can hear what was said back then."}</Say>
    <Paper pad={16}><T size={14} face="bold" color={C.inkSoft}>{`Line ${v.at + 1} of ${v.total}`}</T><T face="found" size={25} color={C.ink}>{v.label}</T></Paper>
    <View style={{ gap: 8 }}>{v.options.map((o: string, i: number) => <Do key={o} a={{ type: "write", option: i }} title={o} style={{ justifyContent: "flex-start" }} />)}</View></>;
}
export function CheckinB({ v, mate }: PanelProps) {
  if (v.phase === "form") return <><Say with={{ mate }}>{"Lean on the desk and you can hear an old conversation, faint, as if through a wall. It is about the line {mate} is filling in now."}</Say><Paper pad={18}><T face="foundItalic" size={22} color={C.ink}>{v.echo}</T></Paper><T size={15.5} color={C.mute}>{`Line ${v.at + 1} of ${v.total}`}</T></>;
  return <>
    <Paper pad={14}><T face="found" size={20} color={C.ink}>To call the porter</T><T face="found" size={17.5} color={C.ink} style={{ marginTop: 5 }}>Ring once in the morning, twice in the afternoon, three times in the evening. Once more for each guest after the first. If the lift is out of order, once less.</T></Paper>
    <Note>{`It is ${v.bell.hour}. ${v.bell.guests === 1 ? "One guest" : `${v.bell.guests} guests`}. The lift is ${v.bell.lift ? "working" : "out of order"}.`}</Note>
    <View style={{ alignItems: "center", gap: 10 }}><Tile a={{ type: "ring" }} label="Ring the bell" size={150}><Svg width={110} height={84} viewBox="0 0 110 84"><Path d="M14 62a41 41 0 0 1 82 0Z" fill="#d9a441" stroke="#f5d48c" strokeWidth={3} /><Rect x={6} y={62} width={98} height={12} rx={5} fill="#5a4326" /><Circle cx={55} cy={16} r={7} fill="#f5d48c" /></Svg><T face="bold" size={18}>Ring</T></Tile><T face="heavy" size={20}>{v.rung === 1 ? "Rung once" : `Rung ${v.rung} times`}</T></View>
    <Do a={{ type: "wait" }} kind="gold" title="Step back and wait" disabled={!v.rung} />
  </>;
}

/* ---- 2. Then and now */
const nameOf = (c: CurioLook) => `${c.mark === "plain" ? "" : `${c.mark} `}${c.colour} ${c.shape}`;
export function ThenNow({ v, mate }: PanelProps) {
  const [pick, setPick] = useState<{ from: "shelf" | "tray"; i: number } | null>(null), now = v.present;
  const press = (i: number) => {
    if (!now) { if (v.shelf[i]) void act({ type: "call", slot: i }); return; }
    if (!pick) { if (v.shelf[i]) setPick({ from: "shelf", i }); return; }
    if (pick.from === "tray") void act({ type: "put", tray: pick.i, slot: i }); else if (pick.i !== i) void act({ type: "swap", from: pick.i, to: i });
    setPick(null);
  };
  return <>
    <Say with={{ mate }}>{now ? "This is the cabinet as it is today. {mate} sees it as it was. Put everything back where it used to be. Things that are missing have to be remembered first." : "This is the cabinet as it was. {mate} sees what is left of it. If something here is missing over there, touch it and call it back."}</Say>
    <View style={{ gap: 7, padding: 10, borderRadius: 14, backgroundColor: now ? "#3b2a1c" : "#24374a" }}>{[0, 1, 2].map((r) => <Row key={r} gap={7}>{[0, 1, 2].map((c) => { const i = r * 3 + c, it = v.shelf[i]; return <Tile key={c} testID={`shelf-${i}`} on={pick?.from === "shelf" && pick.i === i} label={`${["Top", "Middle", "Bottom"][r]} ${["left", "centre", "right"][c]}: ${it ? nameOf(it) : "empty"}`} onPress={() => press(i)} style={{ flex: 1, minHeight: 82, backgroundColor: "rgba(9,20,31,0.45)" }}>{it ? <><Curio it={it} size={48} ghost={!now} /><T size={12.5} center numberOfLines={2}>{nameOf(it)}</T></> : null}</Tile>; })}</Row>)}</View>
    {now && v.tray.length ? <><Head>Called back from the past</Head><Row gap={8} wrap>{v.tray.map((it: any, i: number) => <Tile key={it.id} testID={`tray-${i}`} on={pick?.from === "tray" && pick.i === i} label={nameOf(it)} size={76} onPress={() => setPick(pick?.from === "tray" && pick.i === i ? null : { from: "tray", i })}><Curio it={it} size={44} /><T size={12.5}>{nameOf(it)}</T></Tile>)}</Row></> : null}
    <Do a={{ type: "remember" }} kind="gold" title={v.ready ? "You remember it like this" : "This is how it was"} disabled={v.ready} /><Both mine={v.ready} theirs={v.partnerReady} mate={mate} done="Agreed" /><T size={15} color={C.mute}>{v.round ? "Second cabinet. You have changed places." : "First cabinet of two."}</T>
  </>;
}

/* ---- 3. The lift */
export function LiftA({ v, mate }: PanelProps) {
  return <>
    <Say with={{ mate }}>{"The buttons have lost their numbers. {mate} can see which memory the lift is looking for. Press one, describe the room the doors open on, and remember which button it was."}</Say>
    <Row wrap gap={9} style={{ justifyContent: "center" }}>{Array.from({ length: v.floors }, (_, i) => <Tile key={i} a={{ type: "press", button: i }} on={v.button === i} label={`Button ${"ABCDEFGH"[i]}`} size={66} style={{ borderRadius: 34 }}><T face="heavy" size={21} color={v.button === i ? C.lamp : C.text}>{"ABCDEFGH"[i]}</T></Tile>)}</Row>
    {v.room ? <Paper pad={15}><T size={14} face="bold" color={C.inkSoft}>The doors open on</T><T face="found" size={19} color={C.ink}>{v.room}</T></Paper> : <T color={C.mute} center>The doors are closed.</T>}
    <Bar label="Memories returned" value={v.done} max={v.total} text={`${v.done} of ${v.total}`} tone={C.leaf} />
  </>;
}
export function LiftB({ v, mate }: PanelProps) {
  return <>
    <Say>The mirror does not show you. It shows a memory that has got off at the wrong floor.</Say>
    {v.memory ? <Paper pad={16}><T face="foundItalic" size={20} color={C.ink}>{v.memory}</T></Paper> : null}
    <Note>{v.floor ? `The dial above the door points to floor ${v.floor}. ${mate} can see the room.` : `The dial is still. ${mate} has to press a button.`}</Note>
    <Do a={{ type: "release" }} kind="gold" title="Let the memory out here" disabled={!v.open} /><Bar label="Memories returned" value={v.done} max={v.total} text={`${v.done} of ${v.total}`} tone={C.leaf} />
  </>;
}

/* ---- 4. The waltz */
const MOVE = ["left", "right", "turn", "bow"] as const;
const Step = ({ m, size = 54, color = C.text }: { m: string; size?: number; color?: string }) => <Svg width={size} height={size} viewBox="0 0 54 54"><Path d={{ left: "M46 27H9M22 13 8 27l14 14", right: "M8 27h37M32 13l14 14-14 14", turn: "M41 17A18 18 0 1 0 45 29M44 8v11H33", bow: "M15 46V31q0-10 10-10h12M44 21a6 6 0 1 0-12 0 6 6 0 0 0 12 0ZM15 46h9" }[m]!} stroke={color} strokeWidth={4.5} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>;
export function Waltz({ v, mate, t, brief }: PanelProps) {
  const { short } = useSpace();
  return <>
    {short && v.at > 0 ? null : brief ? <T size={16.5} color={C.mute}>{brief}</T> : <Say with={{ mate }}>{"Your dance card has {mate}'s steps on it, and theirs has yours. Tell them what comes next, and step together."}</Say>}
    <Paper pad={short ? 6 : 13}><T face="found" size={short ? 15 : 18} color={C.ink}>{`${mate}'s steps`}</T><Row gap={14} style={{ justifyContent: "center", marginTop: 5 }}>{v.partnerMoves.map((m: string, i: number) => <View key={i} accessibilityLabel={spoken(`${i === 0 ? "Now" : i === 1 ? "Then" : "After that"}: ${m}`)} style={{ alignItems: "center", opacity: i ? 0.45 : 1 }}><Step m={m} size={short ? (i ? 30 : 46) : i ? 44 : 74} color={C.ink} /><T face="found" size={i ? (short ? 13 : 15) : short ? 17 : 20} color={C.ink}>{t(m, cap(m))}</T></View>)}</Row></Paper>
    {v.left !== null ? <Bar label="The bar is ending" value={v.left} max={1} tone={C.coral} /> : null}
    {short ? null : <Head>Your step</Head>}<Row gap={9}>{MOVE.map((m, i) => <Tile key={m} a={{ type: "step", move: i }} on={v.chosen === i} label={t(m, cap(m))} style={{ flex: 1, minHeight: short ? 62 : 88, padding: short ? 3 : undefined }}><Step m={m} size={short ? 30 : 46} color={v.chosen === i ? C.lamp : C.text} /><T size={14.5} face="bold">{t(m, cap(m))}</T></Tile>)}</Row>
    <Both mine={v.chosen !== null} theirs={v.partnerChosen} mate={mate} done="Chosen" /><Bar label={t("title", "The waltz")} value={v.at} max={v.total} text={`${v.at} of ${v.total}`} tone={C.leaf} />
  </>;
}

/* ---- 5. Letters */
export function LettersA({ v, mate }: PanelProps) {
  return <>
    <T face="bold">{`Letter ${Math.min(v.idx + 1, v.total)} of ${v.total}`}</T><Paper pad={15}><T face="found" size={21} color={C.ink}>{v.title}</T>{v.postmark ? <T face="hand" size={16.5} color={C.inkSoft}>{v.postmark}</T> : null}</Paper>
    <Say with={{ mate }}>{"Every letter belongs with something in this room, and with somebody. {mate} can hear the voice that wrote it."}</Say>
    <T>{v.carrying ? `You are carrying ${v.carrying}.` : "Your hands are empty. Bring something here."}</T><Do a={{ type: "offer" }} kind="gold" title={v.offered ? "Laid on the letter" : "Lay it on the letter"} disabled={!v.carrying || v.offered} />
    <Both mine={v.offered} theirs={v.partnerReady} mate={mate} done="Ready" />
  </>;
}
export function LettersB({ v, mate }: PanelProps) {
  return <><T face="bold">{`Letter ${Math.min(v.idx + 1, v.total)} of ${v.total}`}</T><Paper pad={16}><T face="found" size={19} color={C.ink}>{v.title}</T><T face="foundItalic" size={19} color={C.ink} style={{ marginTop: 6 }}>{v.voice}</T></Paper><Say with={{ mate }}>{"Tell {mate} what you hear, so they can find what belongs with it. Then go and call to whoever wrote it. They are standing around the room, quite faded."}</Say><Both mine={!!v.called} theirs={v.partnerReady} mate={mate} done="Ready" /></>;
}

/* ---- 6. The heart */
export function Heart({ v, mate, brief }: PanelProps) {
  const { w, h } = useSpace(), S = Math.min(h < 480 ? 54 : 82, ((w > h ? 430 : w) - 90) / 4.4), left = v.side === "left";
  if (v.phase === "pulse") return <View style={{ alignItems: "center", gap: 15 }}><T size={19} center>{words("It is beating. Take turns: you, then them, then you. Do not hurry it.")}</T><Tile a={{ type: "beat" }} label="Beat" size={190} on={!v.lastByMe} style={{ borderRadius: 100 }}><Svg width={130} height={118} viewBox="0 0 130 118"><Path d="M65 108Q8 70 10 36 14 8 40 10q18 2 25 20 7-18 25-20 26-2 30 26 2 34-55 72Z" fill={v.lastByMe ? "#7a3a35" : "#d2604c"} stroke="#f5d48c" strokeWidth={4} /></Svg></Tile><Bar label="Heartbeats" value={v.beats} max={v.of} text={`${v.beats} of ${v.of}`} tone={C.coral} /><T color={C.mute}>{v.lastByMe ? `${mate}'s turn` : "Your turn"}</T></View>;
  return <>
    {brief ? <T size={h < 480 ? 14 : 16.5} color={C.mute}>{brief}</T> : null}{brief && h < 480 ? null : <Say with={{ mate }}>{"Lamplight has to run from the left of the heart to the right. You can turn only your half, and you cannot see {mate}'s. Tell them which row your light reaches the middle on."}</Say>}
    <Row gap={6} style={{ justifyContent: "center" }}>
      {left ? <Edge n={v.rows} S={S} on={(r) => r === v.edge} kind="in" /> : <Edge n={v.rows} S={S} on={(r) => v.seam[r]} kind="seam" />}
      <View style={{ gap: 3 }}>{Array.from({ length: v.rows }, (_, r) => <Row key={r} gap={3}>{v.tiles.slice(r * v.cols, r * v.cols + v.cols).map((t: any) => <Tile key={t.id} a={{ type: "rotate", tile: t.id }} label={`Row ${r + 1}, pipe ${(t.id % 6) + 1}, ${t.lit ? "lit" : "dark"}`} size={S} style={{ padding: 0, borderRadius: 7, width: S }}><Pipe bits={t.bits} lit={t.lit} S={S - 4} /></Tile>)}</Row>)}</View>
      {left ? <Edge n={v.rows} S={S} on={(r) => v.seam[r]} kind="seam" /> : <Edge n={v.rows} S={S} on={(r) => r === v.edge} kind="out" />}
    </Row>
    <Note tone={v.seam.some(Boolean) ? "good" : "info"}>{v.seam.some(Boolean) ? `Light crosses the middle on row ${v.seam.map((x: boolean, i: number) => (x ? i + 1 : 0)).filter(Boolean).join(", ")}.` : left ? "Your light does not reach the middle yet." : "No light has crossed over to you yet."}</Note>
  </>;
}
const Edge = ({ n, S, on, kind }: { n: number; S: number; on(r: number): boolean; kind: "in" | "out" | "seam" }) => <View style={{ gap: 3 }}>{Array.from({ length: n }, (_, r) => <View key={r} style={{ width: 22, height: S, alignItems: "center", justifyContent: "center" }}>{kind === "seam" ? <T size={14} face="bold" color={on(r) ? C.lamp : C.dim}>{r + 1}</T> : on(r) ? <Icon name="right" size={20} color={C.lamp} /> : null}</View>)}</View>;
/** One lamp-pipe. Bits: 1 up, 2 right, 4 down, 8 left. */
function Pipe({ bits, lit, S }: { bits: number; lit: boolean; S: number }) {
  const d = [1, 2, 4, 8].map((b, i) => (bits & b ? `M30 30L${[30, 60, 30, 0][i]} ${[0, 30, 60, 30][i]}` : "")).join("");
  return <Svg width={S} height={S} viewBox="0 0 60 60"><Path d={d} stroke="#0a1722" strokeWidth={19} strokeLinecap="round" /><Path d={d} stroke={lit ? "#ffd58a" : "#5d7280"} strokeWidth={11} strokeLinecap="round" /><Circle cx={30} cy={30} r={8} fill={lit ? "#fff3d2" : "#7f94a1"} /></Svg>;
}
