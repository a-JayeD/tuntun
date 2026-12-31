import { spoken, words } from "../../lib/words";
import { useEffect, useRef, useState } from "react";
import { TextInput, View } from "react-native";
import Svg, { Circle, G, Path, Rect } from "react-native-svg";
import { room } from "../../state/room";
import { sound } from "../../audio/sound";
import { Icon } from "../../ui/icons";
import { Btn, Note, Paper, Row, T } from "../../ui/kit";
import { C, useSkin } from "../../ui/theme";
import { Both, Do, Head, type PanelProps, Say, Steps, Tile } from "./parts";

/* ---- 1. The scene under the clock */
export function EvidenceA({ v, prop, mate }: PanelProps) {
  const o = v.objects.find((x: any) => `ev-${x.id}` === prop?.id) ?? null;
  return <>
    {o ? <>{o.seen ? o.details.map((d: string) => <Row key={d} gap={9} style={{ alignItems: "flex-start" }}><Icon name="eye" size={17} color={C.lamp} /><T style={{ flex: 1 }}>{d}</T></Row>) : <Say>Looking closer.</Say>}
      <Do a={{ type: "photo", object: o.id }} kind="gold" title={o.photo ? "Photographed" : "Take a photograph"} disabled={!o.seen || o.photo} /></> : <Say>Walk up to something on the square and look at it.</Say>}
    <Say with={{ mate }}>{"Photographs land on {mate}'s board without a word of explanation. Tell them what you saw."}</Say>
    <Head>{`Photographs, ${v.objects.filter((x: any) => x.photo).length} of ${v.total}`}</Head>
    {v.objects.filter((x: any) => x.photo).map((x: any) => <Row key={x.id} gap={9} style={{ justifyContent: "space-between" }}><T style={{ flex: 1 }}>{x.label}</T><T size={15} color={x.filedAs ? C.leaf : C.mute}>{x.filedAs ? `Filed as “${x.filedAs}”` : "Not filed"}</T></Row>)}
    <Seal v={v} mate={mate} me="A" />
  </>;
}
export function EvidenceB({ v, mate }: PanelProps) {
  const [pick, setPick] = useState<string | null>(null);
  return <>
    <Say with={{ mate }}>{"Photographs arrive with no labels. Ask {mate} what each one was, then choose the card that explains it. There are more cards than photographs."}</Say>
    <Row gap={9} wrap>{v.photos.length ? v.photos.map((p: any) => <Tile key={p.id} testID={`photo-${p.id}`} on={pick === p.id} label={`${p.label}${p.card ? ", filed" : ""}`} size={86} onPress={() => setPick(pick === p.id ? null : p.id)} style={{ backgroundColor: "#efe5cc" }}><Shot id={p.id} /><T size={13.5} color={C.ink}>{p.card ? "filed" : p.label.replace("Photograph", "No.")}</T></Tile>) : <T color={C.mute}>No photographs yet.</T>}</Row>
    <Head>{pick ? "Which card explains it?" : "Cards"}</Head>
    {v.cards.map((c: any) => { const by = v.photos.find((p: any) => p.card === c.id); return <Tile key={c.id} testID={`card-${c.id}`} label={`${c.title}. ${c.text}`} on={!!by} disabled={!pick} style={{ alignItems: "flex-start", backgroundColor: C.paper, paddingHorizontal: 12, opacity: 1 }} onPress={() => { if (pick) { void room.act({ type: "file", photo: pick, card: c.id }); setPick(null); } }}><T face="found" size={18} color={C.ink}>{`${c.title}${by ? ` (${by.label})` : ""}`}</T><T size={15.5} color={C.inkSoft}>{c.text}</T></Tile>; })}
    <Seal v={v} mate={mate} me="B" />
  </>;
}
/** A photograph that is honest about not explaining itself: a crop, grain and a scale bar. */
const Shot = ({ id }: { id: string }) => { const h = [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7), r = (k: number, m: number) => ((h >> k) % m); return <Svg width={70} height={50} viewBox="0 0 70 50"><Rect width={70} height={50} fill="#3d4a4f" /><Path d={`M0 ${30 + r(2, 9)}L70 ${24 + r(4, 12)}V50H0Z`} fill="#59666a" /><Circle cx={18 + r(3, 34)} cy={18 + r(6, 14)} r={6 + r(5, 7)} fill="#c9bd9d" /><Path d={`M${12 + r(7, 20)} ${36 + r(8, 6)}l${12 + r(9, 18)} ${-8 - r(10, 12)}`} stroke="#8b7350" strokeWidth={4} /><Path d="M6 45h16" stroke="#fff" strokeWidth={2} /></Svg>; };
const Seal = ({ v, mate, me }: { v: any; mate: string; me: "A" | "B" }) => <><Do a={{ type: "seal" }} kind="gold" title={v.sealed[me] ? "You have agreed" : "Seal the evidence"} disabled={v.filedCount < v.total || v.sealed[me]} icon="check" /><Both mine={v.sealed[me]} theirs={v.sealed[me === "A" ? "B" : "A"]} mate={mate} done="Agreed" />{v.right !== null && v.tries > 0 ? <Note tone="bad">{`Last time, ${v.right} of ${v.total} were filed correctly.`}</Note> : null}</>;

/* ---- 2. Everyone is certain */
export function WitnessA({ v, mate }: PanelProps) {
  return <>
    {v.at ? <><T face="foundItalic" size={17.5}>{v.at.intro}</T>{v.at.questions.map((q: any) => <Do key={q.id} small a={{ type: "ask", witness: v.at.id, question: q.id }} title={q.q} kind={q.asked ? "quiet" : "line"} icon={q.asked ? "check" : "chat"} style={{ justifyContent: "flex-start" }} />)}</> : <Say>Walk up to somebody on the square to talk to them.</Say>}
    <Head>Your notebook</Head><Say with={{ mate }}>{"One statement at a time clashes with the town records in {mate}'s drawers. Put the statement on the table while {mate} puts down the record."}</Say>
    {v.notes.length ? v.notes.map((n: any) => <Tile key={n.id} a={{ type: "present", id: n.id }} on={v.mine === n.id} disabled={n.used} label={`${n.who} says: ${n.says}`} style={{ alignItems: "flex-start", backgroundColor: v.mine === n.id ? "#ecc773" : C.paper, paddingHorizontal: 12 }}><T size={14} face="bold" color={C.inkSoft}>{n.used ? `${n.who}, explained` : n.who}</T><T face="hand" size={16} color={C.ink}>{n.says}</T></Tile>) : <T color={C.mute}>Empty so far. Ask some questions.</T>}
    <Found v={v} mate={mate} />
  </>;
}
export function WitnessB({ v, mate }: PanelProps) {
  return <>
    <Say with={{ mate }}>{"The town writes everything down. {mate} is collecting what people say; find the record that proves one of them mistaken."}</Say>
    {v.drawers.map((d: any) => <View key={d.name} style={{ gap: 7 }}>{d.open ? <Head>{d.name}</Head> : <Do a={{ type: "drawer", name: d.name }} title={`Open: ${d.name}`} icon="down" style={{ justifyContent: "flex-start" }} />}{d.records.map((r: any) => <Tile key={r.id} a={{ type: "present", id: r.id }} on={v.mine === r.id} label={`${r.title}. ${r.text}`} style={{ alignItems: "flex-start", backgroundColor: v.mine === r.id ? "#ecc773" : C.paper, paddingHorizontal: 12 }}><T face="found" size={17.5} color={C.ink}>{r.title}</T><T size={15.5} color={C.inkSoft}>{r.text}</T></Tile>)}</View>)}
    <Found v={v} mate={mate} />
  </>;
}
const Found = ({ v, mate }: { v: any; mate: string }) => <><Both mine={!!v.mine} theirs={v.partnerReady} mate={mate} done="On the table" /><T face="bold">{`${v.found} of ${v.total} contradictions found`}</T>{v.reveals.map((r: string) => <Note key={r} tone="good">{r}</Note>)}</>;

/* ---- 3. The missing hour */
export function Timeline({ v, mate }: PanelProps) {
  const [pick, setPick] = useState<string | null>(null);
  return <>
    <Say>{`You each hold half of what happened. Read your cards to each other, and lay them in order.`}</Say>
    <View style={{ gap: 6 }}>{v.slots.map((s: any, i: number) => <Tile key={i} testID={`time-${i}`} label={`Place ${i + 1}: ${s ? `${s.title}, ${s.mine ? "yours" : mate}` : "empty"}`} on={!!s?.mine} style={{ flexDirection: "row", justifyContent: "flex-start", gap: 11, minHeight: 46, paddingHorizontal: 12, borderStyle: s ? "solid" : "dashed" }} onPress={() => { if (pick) { void room.act({ type: "place", card: pick, slot: i }); setPick(null); } else if (s?.mine) void room.act({ type: "place", card: s.id, slot: -1 }); }}><T face="heavy" color={C.lamp}>{i + 1}</T><T style={{ flex: 1 }} color={s ? C.text : C.dim}>{s ? s.title : pick ? "Put it here" : "Empty"}</T>{s && !s.mine ? <T size={14} color={C.tide}>{mate}</T> : null}</Tile>)}</View>
    <Head>Your cards</Head>
    {v.mine.map((c: any) => <Tile key={c.id} testID={`mine-${c.id}`} on={pick === c.id} label={`${c.title}. ${c.text}`} onPress={() => setPick(pick === c.id ? null : c.id)} style={{ alignItems: "flex-start", paddingHorizontal: 12, backgroundColor: pick === c.id ? "#ecc773" : C.paper, opacity: c.slot >= 0 ? 0.7 : 1 }}><T face="found" size={18} color={C.ink}>{`${c.title}${c.slot >= 0 ? `, place ${c.slot + 1}` : ""}`}</T><T size={15.5} color={C.inkSoft}>{c.text}</T></Tile>)}
    <Do a={{ type: "ready" }} kind="gold" title={v.ready ? "You have agreed" : "This is what happened"} disabled={v.ready || v.slots.some((s: any) => !s)} /><Both mine={v.ready} theirs={v.partnerReady} mate={mate} done="Agreed" />{v.right !== null && v.tries ? <Note tone="bad">{`${v.right} of ${v.slots.length} were in the right place.`}</Note> : null}
  </>;
}

/* ---- 4. The reel */
export function ReelA({ v }: PanelProps) {
  return <>
    <Say>A wheel that turns tones into letters. It has to be set first, and the note that says how is with your partner.</Say>
    <Steps id="wheel" label="The wheel" value={String(v.wheel)} steps={[1, 5]} onStep={(d) => void room.act({ type: "wheel", value: (((v.wheel + d) % v.letters) + v.letters) % v.letters })} />
    <Paper pad={11}><Row wrap gap={5} style={{ justifyContent: "center" }}>{v.table.map((t: any) => <View key={t.code} accessibilityLabel={`${[...t.code].map((c) => words(c === "1" ? "high" : "low")).join(" ")}: ${t.letter}`} style={{ width: 72, alignItems: "center", paddingVertical: 4, borderWidth: 1, borderColor: "rgba(60,42,22,0.2)", borderRadius: 6 }}><Tones code={t.code} ink /><T face="found" size={20} color={C.ink}>{t.letter}</T></View>)}</Row></Paper>
  </>;
}
const Tones = ({ code, ink, on = -1 }: { code: string; ink?: boolean; on?: number }) => <Svg width={code.length * 13} height={22} viewBox={`0 0 ${code.length * 13} 22`}>{[...code].map((c, i) => <Circle key={i} cx={6.5 + i * 13} cy={c === "1" ? 6 : 16} r={4.5} fill={on === i ? "#fff" : ink ? "#3a2a18" : c === "1" ? C.lamp : C.tide} />)}</Svg>;
export function ReelB({ v }: PanelProps) {
  const [word, setWord] = useState(""), [play, setPlay] = useState<[number, number] | null>(null), run = useRef(0), s = useSkin();
  useEffect(() => () => { run.current++; }, []);
  const listen = async (g: number) => { const me = ++run.current; for (let i = 0; i < v.groups[g].length; i++) { if (me !== run.current) return; setPlay([g, i]); sound.play(v.groups[g][i] === "1" ? "chirp-hi" : "chirp-lo"); await new Promise((r) => setTimeout(r, 420)); } if (me === run.current) setPlay(null); };
  return <>
    <Paper pad={13}><T face="hand" size={17.5} color={C.ink}>{`“Set the wheel to ${v.note.a}, then turn it back ${v.note.b}. If you are reading this, I was right about the clock.”`}</T></Paper>
    <Say with={{ n: v.length }}>{"{n} letters on the tape. Play each one, and tell your partner the tones: high or low, in order."}</Say>
    <Row wrap gap={8}>{v.groups.map((g: string, i: number) => <Tile key={i} testID={`listen-${i}`} label={`Play letter ${i + 1}: ${[...g].map((c) => words(c === "1" ? "high" : "low")).join(", ")}`} on={play?.[0] === i} size={78} onPress={() => void listen(i)}><T size={14} color={C.mute}>{`Letter ${i + 1}`}</T><Tones code={g} on={play?.[0] === i ? play[1] : -1} /></Tile>)}</Row>
    <TextInput testID="word" accessibilityLabel={spoken("The decoded word")} value={word} onChangeText={setWord} autoCapitalize="characters" autoCorrect={false} maxLength={v.length} placeholder={words(`${v.length} letters`)} placeholderTextColor={C.dim} onSubmitEditing={() => void room.act({ type: "word", text: word })} style={{ minHeight: 54, borderRadius: 12, borderWidth: 1, borderColor: s.line, color: C.text, textAlign: "center", letterSpacing: 6, fontSize: 23 * s.scale, fontFamily: s.font("found") }} />
    <Btn kind="gold" testID="do-word" title="That is the word" disabled={word.trim().length !== v.length} onPress={() => void room.act({ type: "word", text: word.trim() })} />{v.tries ? <Note tone="bad">The tape hisses. That was not it.</Note> : null}
  </>;
}

/* ---- 5. Your theory */
export function Theory({ v, mate }: PanelProps) {
  return <>
    <Head>What only you have noticed</Head>{v.clues.map((c: string) => <Row key={c} gap={9} style={{ alignItems: "flex-start" }}><Icon name="eye" size={17} color={C.lamp} /><T size={16.5} style={{ flex: 1 }}>{c}</T></Row>)}
    <Say with={{ mate }}>{"Answer for yourself, then compare. You cannot see what {mate} has chosen."}</Say>
    {v.questions.map((q: any) => <View key={q.id} style={{ gap: 6 }}><Row style={{ justifyContent: "space-between" }}><Head>{q.prompt}</Head>{q.agreed === null ? null : <T size={14.5} color={q.agreed ? C.leaf : C.coral}>{q.agreed ? "You agreed" : "You differed"}</T>}</Row>{q.options.map((o: any) => <Tile key={o.id} a={{ type: "think", question: q.id, option: o.id }} on={q.mine === o.id} label={o.label} style={{ alignItems: "flex-start", minHeight: 44, paddingHorizontal: 12 }}><T size={16.5}>{o.label}</T></Tile>)}</View>)}
    <Do a={{ type: "lock" }} kind="gold" title={v.locked ? "Your theory is locked in" : "Lock in my theory"} disabled={v.locked || v.questions.some((q: any) => !q.mine)} /><Both mine={v.locked} theirs={v.partnerLocked} mate={mate} done="Locked in" />{v.tries && !v.locked ? <Note tone="bad">Something in that does not hold together yet.</Note> : null}
  </>;
}

/* ---- 6. Under the clock */
export function Clockwork({ v, mate }: PanelProps) {
  if (v.phase === "hold") return <View style={{ alignItems: "center", gap: 14 }}><T size={19} center>{words("The dials agree. Two keys, one on each side. Turn them together and hold.")}</T><Tile a={{ type: "key", on: !v.held }} testID="do-key" on={v.held} size={160} label={v.held ? "Let go of the key" : "Turn and hold the key"}><Icon name="key" size={84} color={v.held ? C.leaf : C.lamp} /><T face="bold" size={18}>{v.held ? "Holding" : "Turn and hold"}</T></Tile><Both mine={v.held} theirs={v.partnerHeld} mate={mate} done="Holding" /></View>;
  return <>
    <Say with={{ mate }}>{"Three dials, four levers. Some of the dials and brass plates face you, and the rest face {mate}. The plate describing your lever is on the wrong side."}</Say>
    <Row gap={9} style={{ justifyContent: "center" }}>{[0, 1, 2].map((i) => <View key={i} style={{ alignItems: "center", gap: 3 }}><Dial value={v.dials[i]} target={v.target[i]} /><T size={14.5} face="bold">{`Dial ${["I", "II", "III"][i]}`}</T><T size={13.5} color={C.mute}>{v.dials[i] !== null ? `shows ${v.dials[i]}` : `should be ${v.target[i]}`}</T></View>)}</Row>
    <Head>Your levers</Head><Row gap={10}>{v.mine.map((l: number) => <View key={l} style={{ flex: 1, gap: 7, borderRadius: 12, padding: 10, backgroundColor: "#10222f" }}><T face="bold" center>{`Lever ${l + 1}`}</T><Row gap={7}><Do small a={{ type: "pull", lever: l, dir: 1 }} title="Up" icon="up" style={{ flex: 1 }} /><Do small a={{ type: "pull", lever: l, dir: -1 }} title="Down" icon="down" style={{ flex: 1 }} /></Row></View>)}</Row>
    <Head>Plates you can read</Head>{v.plates.map((p: any, l: number) => p ? <Paper key={l} pad={10}><T face="found" size={17.5} color={C.ink}>{`Lever ${l + 1}, up: ${plate(p)}`}</T></Paper> : null)}
  </>;
}
const plate = (p: any): string => { const list: number[] = Array.isArray(p) ? p : p.moves ?? p.by ?? []; const s = list.map((n, i) => (n ? words(`dial ${["I", "II", "III"][i]} ${n > 0 ? "forward" : "back"} ${Math.abs(n)}`) : null)).filter(Boolean); return s.length ? `${s.join(", ")}.` : words("nothing you can see."); };
const Dial = ({ value, target }: { value: number | null; target: number | null }) => { const n = value ?? target ?? 0, a = (n / 12) * Math.PI * 2; return <Svg width={96} height={96} viewBox="0 0 96 96"><Circle cx={48} cy={48} r={44} fill={value === null ? "#d8c79f" : "#0c1d29"} stroke={C.brass} strokeWidth={4} />{Array.from({ length: 12 }, (_, i) => { const t = (i / 12) * Math.PI * 2; return <G key={i}><Circle cx={48 + Math.sin(t) * 36} cy={48 - Math.cos(t) * 36} r={i % 3 ? 1.8 : 3.2} fill={value === null ? "#3a2a18" : "#cfdbe0"} /></G>; })}<Path d={`M48 48L${48 + Math.sin(a) * 30} ${48 - Math.cos(a) * 30}`} stroke={value === null ? "#9c3d22" : C.lamp} strokeWidth={5} strokeLinecap="round" /></Svg>; };
