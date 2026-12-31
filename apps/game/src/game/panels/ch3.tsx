import { labels, spoken, words } from "../../lib/words";
import { useState } from "react";
import { TextInput, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { room } from "../../state/room";
import { Btn, Note, Paper, Row, T } from "../../ui/kit";
import { Food, Pot } from "../../ui/signs";
import { C, SEAT, useSkin } from "../../ui/theme";
import { Bar, Do, Head, type PanelProps, Say, Tile, cap } from "./parts";

/* ---- 1. Market morning */
export function MarketA({ v }: PanelProps) {
  if (v.at === null || !v.units) return <Say>Walk up to a stall to look at what is on it.</Say>;
  return <>
    <Row gap={12}><Food id={v.ing} size={58} /><View style={{ flex: 1 }}><Head>{`${cap(v.ing)}, three to choose from`}</Head><Say>You can judge quality by nose and thumb. The prices are written where only your partner can see them.</Say></View></Row>
    {v.units.map((u: any, i: number) => <Row key={i} gap={11} style={{ borderRadius: 12, padding: 11, backgroundColor: "#10222f", opacity: u.sold ? 0.45 : 1 }}><T face="heavy" size={20} color={C.lamp}>{i + 1}</T><T style={{ flex: 1 }}>{u.sold ? "Sold." : u.note}</T><Do small a={{ type: "point", stall: v.at, unit: i }} title={v.point?.stall === v.at && v.point?.unit === i ? "Pointing" : "Point"} disabled={u.sold} kind={v.point?.stall === v.at && v.point?.unit === i ? "gold" : "line"} /></Row>)}
  </>;
}
export function MarketB({ v }: PanelProps) {
  const here = v.point && v.point.stall === v.at;
  return <>
    <Paper pad={13}><T face="found" size={20} color={C.ink}>Shopping list</T><Row gap={14} wrap style={{ marginTop: 5 }}>{Object.entries(v.list).map(([k, n]) => <T key={k} face="hand" size={17} color={C.ink} style={v.have[k] >= (n as number) ? { textDecorationLine: "line-through", opacity: 0.6 } : undefined}>{`${k}, ${v.have[k]} of ${n}`}</T>)}</Row></Paper>
    <Row style={{ justifyContent: "space-between" }}><Head>The purse</Head><T face="heavy" size={21} color={C.lamp}>{`${v.purse} coins`}</T></Row>
    {v.prices ? <><Row gap={12}><Food id={v.ing} size={50} /><Head>{`${cap(v.ing)} stall`}</Head></Row><Row gap={9}>{v.prices.map((p: any, i: number) => <View key={i} style={{ flex: 1, alignItems: "center", borderRadius: 12, padding: 11, borderWidth: 2, borderColor: here && v.point.unit === i ? C.lamp : "transparent", backgroundColor: "#10222f", opacity: p.sold ? 0.45 : 1 }}><T size={14.5} color={C.mute}>{`Number ${i + 1}`}</T><T face="heavy" size={20}>{p.sold ? "Sold" : p.price}</T></View>)}</Row>
      {here ? <Do a={{ type: "buy" }} kind="gold" title={`Buy number ${v.point.unit + 1} for ${v.prices[v.point.unit].price}`} disabled={v.prices[v.point.unit].sold} /> : <Say with={{ stall: v.point?.ing ?? "" }}>{v.point ? "Your partner is pointing at the {stall} stall." : "Your partner has to point at one before you can pay for it."}</Say>}</> : <Say>Walk up to a stall to see its prices.</Say>}
    {v.bought.length ? <><Head>In the basket</Head><Row gap={8} wrap>{v.bought.map((b: any, i: number) => <Tile key={i} a={{ type: "return", index: i }} disabled={b.ing !== v.ing} label={`Give back the ${b.ing}`} size={56}><Food id={b.ing} size={34} /><T size={12.5} color={C.mute}>{b.ing === v.ing ? "give back" : b.price}</T></Tile>)}</Row></> : null}
  </>;
}

/* ---- 2. A shift at the Last Lantern */
const STAGE = ["Quiet", "Steaming", "Bubbling", "Golden", "Smoking!"];
export function KitchenA({ v }: PanelProps) {
  return <>
    <Row style={{ justifyContent: "space-between" }}><T face="bold">{`Served ${v.served} of ${v.goal}`}</T><T color={v.pass >= 4 ? C.coral : C.mute}>{`${v.pass} of 4 on the pass`}</T></Row>
    <Row gap={8}>{v.stations.map((s: any, i: number) => <View key={s.id} style={{ flex: 1, alignItems: "center", gap: 5, borderRadius: 13, paddingVertical: 8, backgroundColor: "#10222f" }}><Pot kind={s.id} stage={s.stage} size={70} /><T size={15} face="bold" color={s.stage === 4 ? C.coral : s.stage < 0 ? C.mute : C.lamp}>{s.stage < 0 ? cap(s.id) : STAGE[s.stage]}</T>{s.ings ? <Do small kind="gold" a={{ type: "plate", station: i }} title="Plate" disabled={v.pass >= 4} /> : <Do small a={{ type: "cook", station: i }} title="Cook" disabled={!v.board.length} />}</View>)}</Row>
    <Row style={{ justifyContent: "space-between" }}><Head>Chopping board</Head><Do small a={{ type: "clear" }} title="Clear" kind="quiet" disabled={!v.board.length} /></Row>
    <Row gap={7} style={{ minHeight: 48, borderRadius: 12, paddingHorizontal: 9, backgroundColor: "#6b4a26" }}>{v.board.length ? v.board.map((i: string, k: number) => <View key={k} accessibilityLabel={spoken(i)}><Food id={i} size={40} /></View>) : <T size={15.5} color="#e9d6b0">Empty. Ask your partner for the recipe.</T>}</Row>
    <Head>Pantry</Head>
    <Row gap={7} wrap>{Object.entries(v.stock).map(([k, n]) => <Tile key={k} a={{ type: "add", ing: k }} label={`${k}, ${n} left`} disabled={!n || v.board.length >= 5} size={72}><Food id={k} size={38} /><T size={13} numberOfLines={1}>{`${k} ${n}`}</T></Tile>)}</Row>
    <Say>You have the ingredients and the heat. Your partner has the orders and the recipe book.</Say>
  </>;
}
export function KitchenB({ v, prop }: PanelProps) {
  const [tab, setTab] = useState(0), at = v.atTable >= 0 ? v.customers.find((c: any) => c.table === v.atTable) : null, atPass = prop?.id === "pass" || v.atTable < 0;
  const orders = v.customers.filter((c: any) => c.status === "ordered");
  const Order = ({ c }: { c: any }) => <View style={{ borderRadius: 12, padding: 11, gap: 4, backgroundColor: "#10222f" }}><Row style={{ justifyContent: "space-between" }}><T face="bold">{`Table ${c.table + 1}`}</T><T size={14.5} color={c.patience < 30 ? C.coral : C.mute}>{c.patience < 30 ? "Losing patience" : c.patience < 60 ? "Tapping the table" : "Happy to wait"}</T></Row><T size={18}>{c.order.name}{c.order.special ? <T size={18} color={C.lamp}>{c.order.special.kind === "no" ? `, no ${c.order.special.ing}` : `, with extra ${c.order.special.ing}`}</T> : null}</T></View>;
  return <>
    <Row style={{ justifyContent: "space-between" }}><T face="bold">{`Served ${v.served} of ${v.goal}`}</T><T color={C.lamp}>{`${v.coins} coins`}</T></Row>
    {!atPass ? at?.status === "ordered" ? <><Order c={at} /><Head>Bring them a plate from the pass</Head>{v.pass.length ? v.pass.map((p: any) => <Row key={p.id} gap={9}><T style={{ flex: 1 }}>{`${words(p.name)}${p.burnt ? ` (${words("burnt")})` : ""}`}<T color={C.mute} size={15}>{` ${p.ings.map(words).join(", ")}`}</T></T><Do small kind="gold" a={{ type: "serve", customer: at.id, plate: p.id }} title="Serve" /></Row>) : <Say>The pass is empty. Tell the kitchen what this table wants.</Say>}</> : <Say>{at ? "They are happily eating." : "Nobody is sitting here."}</Say> : <>
      {orders.length ? orders.map((c: any) => <Order key={c.id} c={c} />) : <Say>No orders yet. Go to a table with somebody waiting.</Say>}
      <Row gap={8}>{["Recipes", "The pass", "Restock"].map((n, i) => <Btn key={n} small kind={tab === i ? "gold" : "line"} title={i === 1 && v.pass.length ? `${n} (${v.pass.length})` : n} onPress={() => setTab(i)} style={{ flex: 1 }} testID={`kitchen-tab-${i}`} />)}</Row>
      {tab === 0 ? v.book.map((b: any) => <Paper key={b.name} pad={10}><Row gap={9} style={{ justifyContent: "space-between" }}><T face="found" size={18.5} color={C.ink}>{b.name}</T><T size={15} face="bold" color={C.inkSoft}>{`${b.station}, until ${b.until}`}</T></Row><T face="hand" size={16} color={C.ink}>{b.ings.map(words).join(", ")}</T></Paper>)
        : tab === 1 ? v.pass.length ? v.pass.map((p: any) => <Row key={p.id} gap={9}><View style={{ flex: 1 }}><T face="bold">{`${words(p.name)}${p.burnt ? ` (${words("burnt")})` : ""}`}</T><T size={15} color={C.mute}>{p.ings.map(words).join(", ")}</T></View><Do small kind="danger" a={{ type: "bin", plate: p.id }} title="Bin it" /></Row>) : <Say>Nothing waiting here.</Say>
        : <><Say>Two coins a delivery.</Say><Row gap={7} wrap>{Object.entries(v.stock).map(([k, n]) => <Tile key={k} a={{ type: "restock", ing: k }} disabled={v.coins < 2} label={`Restock ${k}, ${n} left`} size={72}><Food id={k} size={36} /><T size={13} color={n ? C.text : C.coral}>{`${k} ${n}`}</T></Tile>)}</Row></>}
    </>}
  </>;
}
export const ServiceStrip = ({ v, role }: PanelProps) => <View style={{ borderRadius: 13, paddingVertical: 8, paddingHorizontal: 14, backgroundColor: "rgba(9,20,31,0.82)" }}><T size={16} face="bold" center>{role === "A" ? `${v.served} of ${v.goal} served. ${v.guests === 1 ? "1 order" : `${v.guests} orders`} waiting` : `${v.served} of ${v.goal} served. ${v.pass.length === 1 ? "1 plate" : `${v.pass.length} plates`} on the pass`}</T></View>;

/* ---- 3. The Admiral */
export const GoatStrip = ({ v, mate, t }: PanelProps) => <View style={{ borderRadius: 13, paddingVertical: 9, paddingHorizontal: 15, backgroundColor: "rgba(9,20,31,0.82)", width: 320, gap: 6 }}>{v.phase === "loose" ? <><T center>{t("skin", "goat") === "chicken" ? words("Corner the chicken. One of you on each side, both close.") : words("Corner the goat. One of you on each side, both close.")}</T><Bar label="Cornered" value={v.pin} max={1} text={v.pin > 0.02 ? "Hold it!" : "Not yet"} tone={C.leaf} /></> : <T center>{v.holding === "me" ? `Keep hold of the door while ${mate} shoos it out.` : v.holding ? `${mate} has the door. Drive it out!` : "One of you holds the door open. The other gets behind it."}</T>}</View>;

/* ---- 4. Page 47 */
export function Torn({ v, mate }: PanelProps) {
  const [word, setWord] = useState(""), s = useSkin();
  if (v.phase === "word") return <>
    <Say>The page is whole. The old cook hid a word in it, down the side where the lines begin. Between you, you can read it.</Say>
    <Paper pad={14}>{v.lines.map((l: any, i: number) => <T key={i} face="found" size={18} color={C.ink}>{l.full ? `${l.text} ${l.full}` : l.text}</T>)}</Paper>
    <TextInput testID="word" accessibilityLabel={spoken("The hidden word")} value={word} onChangeText={setWord} autoCapitalize="characters" autoCorrect={false} maxLength={v.letters} placeholder={words(`${v.letters} letters`)} placeholderTextColor={C.dim} onSubmitEditing={() => void room.act({ type: "word", text: word })} style={{ minHeight: 54, borderRadius: 12, borderWidth: 1, borderColor: s.line, color: C.text, textAlign: "center", letterSpacing: 7, fontSize: 24 * s.scale, fontFamily: s.font("found") }} />
    <Btn kind="gold" testID="do-word" title="Read it out" disabled={word.trim().length !== v.letters} onPress={() => void room.act({ type: "word", text: word.trim() })} />
  </>;
  return <>
    <Say with={{ mate }}>{"You have one half of a recipe, and {mate} has the other. Each pick a line; if they belong together, they join."}</Say>
    <Paper pad={8}>{v.lines.map((l: any, i: number) => { const on = v.mine === i; return <Tile key={i} a={{ type: "pick", index: i }} disabled={l.done} on={on} label={l.text} style={{ alignItems: "flex-start", backgroundColor: on ? "#ecc773" : "transparent", borderColor: "rgba(60,42,22,0.2)", minHeight: 44, marginVertical: 2, paddingHorizontal: 9 }}><T face="found" size={17.5} color={C.ink} style={l.done ? { opacity: 0.55 } : undefined}>{l.full ? `${l.text} ${l.full}` : l.text}</T></Tile>; })}</Paper>
    {v.mine !== null || v.theirs ? <Note>{v.mine !== null && !v.theirs ? `Waiting for ${mate} to pick the other half.` : v.theirs && v.mine === null ? `${mate} has picked a line. Ask what it says.` : "Comparing."}</Note> : null}
  </>;
}

/* ---- 5. Two-tone */
export function TwoTone({ v, role, mate, t, brief }: PanelProps) {
  const turn = v.at % 2 === (role === "A" ? 0 : 1), seat = SEAT.p1;
  return <>
    {brief ? <T size={16.5} color={C.mute}>{brief}</T> : <Say with={{ mate }}>{role === "A" ? "Tuntun's song, on two pots. Yours is the low one. You only know your own notes, so listen for {mate}'s." : "Tuntun's song, on two pots. Yours is the high one. You only know your own notes, so listen for {mate}'s."}</Say>}
    <Row gap={7} wrap style={{ justifyContent: "center" }}>{v.notes.map((n: number | null, i: number) => { const past = i < v.at, now = i === v.at; return <View key={i} accessibilityLabel={labels(`Note ${i + 1}`, n === null ? "your partner's" : n ? "high" : "low", past ? "played" : now && "next")} style={{ width: 34, height: 62, borderRadius: 9, borderWidth: now ? 2 : 0, borderColor: C.lamp, backgroundColor: past ? "rgba(127,199,138,0.2)" : "#10222f", alignItems: "center", justifyContent: n === null ? "center" : n ? "flex-start" : "flex-end", padding: 5 }}>{n === null ? <T color={C.dim}>?</T> : <Svg width={22} height={22}><Circle cx={11} cy={11} r={9} fill={past ? C.leaf : seat} /></Svg>}</View>; })}</Row>
    <View style={{ alignItems: "center" }}><Tile a={{ type: "tap" }} label={brief ? "Your note" : "Tap your pot"} size={170} on={turn}>{t("skin", "pots") === "birds" ? <Svg width={130} height={104} viewBox="0 0 130 104"><Path d="M30 62q0-34 34-34 30 0 32 30l18 4-20 6q-6 24-32 24-32 0-32-30Z" fill={role === "A" ? "#c0693a" : "#d9a441"} stroke="#f5d48c" strokeWidth={3} /><Circle cx={76} cy={50} r={8} fill="#fff2c0" /><Circle cx={78} cy={50} r={3.5} fill="#2a1a10" /><Path d="M58 26q-4-12 4-16M66 26q2-10 10-12" stroke="#f5d48c" strokeWidth={4} fill="none" strokeLinecap="round" /></Svg> : <Svg width={130} height={104} viewBox="0 0 130 104"><Path d="M18 38h94v34q0 26-26 26H44q-26 0-26-26Z" fill={role === "A" ? "#8a5a30" : "#c9953c"} stroke="#f5d48c" strokeWidth={3} /><Path d="M12 38q53-22 106 0" fill="none" stroke="#f5d48c" strokeWidth={4} /><Path d="M65 27V12" stroke="#f5d48c" strokeWidth={6} strokeLinecap="round" /></Svg>}<T face="bold" size={19}>{turn ? "Now" : "Wait"}</T></Tile></View>
    <T size={15.5} center color={C.mute}>{v.slips ? `${v.slips === 1 ? "One slip" : `${v.slips} slips`} so far. Nobody minds.` : "One after the other, like a conversation."}</T>
  </>;
}
