import { useEffect, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import Svg, { Circle, G, Line, Path, Rect } from "react-native-svg";
import { room } from "../../state/room";
import { Note, Paper, Row, Slider, T } from "../../ui/kit";
import { Paint } from "../../ui/signs";
import { C, useSpace } from "../../ui/theme";
import { useHud } from "../live";
import { Bar, Do, Gauge, Head, type PanelProps, Say, Steps, Tile, cap } from "./parts";
import { labels, spoken, words } from "../../lib/words";

/* ---- 1. Washed ashore */
const NEED: Record<string, string> = { wood: "driftwood", flint: "flint", coconut: "coconut shell", leaf: "broad leaves", vine: "vine", food: "food", water: "water" };
export function CampStrip({ v, role }: PanelProps) {
  const focus = useHud((h) => h.focus), look = focus?.look as { colour?: string; leaf?: string; mark?: string } | undefined, { w, short } = useSpace(), hour = v.day < 0.55 ? "Daylight" : v.day < 0.85 ? "Getting dark" : "Almost night";
  const todo = [["fire", "Fire"], ["still", "Water still"], ["shelter", "Shelter"]] as const;
  return (
    <View style={{ alignItems: "center", gap: 7, width: short ? Math.min(340, w * 0.4) : Math.min(400, w - 24) }}>
      {role === "A" && look?.colour ? <View style={{ backgroundColor: C.paper, borderRadius: 10, paddingVertical: 7, paddingHorizontal: 14 }}><T size={16.5} color={C.ink} center><T face="bold" size={16.5} color={C.ink}>Up close: </T>{`${look.colour}, ${look.leaf}, ${look.mark}`}</T></View> : null}
      <View style={{ alignSelf: "stretch", borderRadius: 13, padding: 10, gap: 6, backgroundColor: "rgba(9,20,31,0.82)" }}>
        <Row style={{ justifyContent: "space-between" }}><T size={14.5} face="bold">{`${hour}${v.nights ? `, night ${v.nights} behind you` : ""}`}</T><T size={14.5}>{todo.map(([k, n]) => `${v[k] ? "✓" : "·"} ${n}`).join("   ")}</T></Row>
        {role === "A" ? <><Bar label={v.humming ? "Strength (humming)" : "Strength"} value={v.stamina} tone={v.stamina < 25 ? C.coral : C.leaf} /><T size={14.5}>{v.carry.length ? `In your arms: ${v.carry.map((c: string) => words(NEED[c] ?? c)).join(", ")} (${v.carry.length} of ${v.max})` : "Your arms are empty."}</T>{!v.inCamp && !v.shelter ? <T size={14.5} color={C.lamp}>{`Every palm leans towards ${v.landmarks[v.lean]}.`}</T> : null}</> : v.crab === "stolen" ? <T size={15} color={C.lamp}>A crab has the hatchet. The field guide knows where it lives.</T> : null}
      </View>
    </View>
  );
}
export function CampB(p: PanelProps) { return p.prop?.id === "frame" ? <Shelter {...p} /> : <Guide {...p} />; }
function Guide({ v }: PanelProps) {
  return <>
    <Say>Your partner can see what is out there. Only this book knows which of it is safe.</Say>
    {["berry", "mushroom", "spring"].map((k) => <Paper key={k} pad={12}><T face="found" size={20} color={C.ink}>{{ berry: "Berries", mushroom: "Mushrooms", spring: "Springs" }[k]}</T>{v.guide.filter((g: any) => g.kind === k).map((g: any, i: number) => <View key={i} style={{ borderTopWidth: 1, borderColor: "rgba(60,42,22,0.22)", paddingVertical: 5 }}><T size={16} face="bold" color={C.ink}>{`${cap(g.look.colour)}, ${g.look.leaf}, ${g.look.mark}`}</T><T face="hand" size={16} color={C.inkSoft}>{g.note}</T></View>)}</Paper>)}
    {v.burrow !== null ? <Note>{`Crabs, it says, always go home. This one lives in the burrow ${["by the driftwood", "under the shell arch", "with the tiny flag"][v.burrow]}.`}</Note> : null}
    <Head>Make something</Head>
    {(["fire", "still"] as const).map((w) => <Craft key={w} v={v} w={w} />)}
  </>;
}
const Craft = ({ v, w }: { v: any; w: "fire" | "still" }) => <View style={{ gap: 6, padding: 12, borderRadius: 12, backgroundColor: "#10222f" }}><Row style={{ justifyContent: "space-between" }}><Head>{w === "fire" ? "Campfire" : "Water still"}</Head><T size={15.5} color={C.mute}>{Object.entries(v.recipes[w]).map(([k, n]) => `${n} ${words(NEED[k])}`).join(", ")}</T></Row><Do small a={{ type: "craft", what: w }} kind="gold" title={v[w] ? "Built" : w === "fire" ? "Light a fire" : "Set up the still"} disabled={v[w]} /></View>;
function Shelter({ v }: PanelProps) {
  const [holes, setHoles] = useState<number[]>([]), flip = (h: number) => setHoles((x) => (x.includes(h) ? x.filter((y) => y !== h) : [...x, h].slice(-3)));
  if (v.shelter) return <Note tone="good">The roof is up, and it is staying up.</Note>;
  return <>
    <Say>Six post holes, three posts. The keepers carved a rule beside them:</Say>
    <Paper pad={13}><T face="found" size={18} color={C.ink}>One post by the landmark the palms lean towards. One by the next landmark, going round with the sun. One opposite the first.</T></Paper>
    <Say>Only your partner has been out among the palms. Ask which way they lean.</Say>
    <View style={{ alignItems: "center" }}><View style={{ width: 264, height: 264 }}><Svg width={264} height={264} viewBox="0 0 264 264" style={{ position: "absolute" }}><Circle cx={132} cy={132} r={92} fill="#24382f" stroke="#4d6a4c" strokeWidth={3} strokeDasharray="7 7" /><Path d="M132 116a16 16 0 1 0 .1 0" fill="#d9742b" /></Svg>{v.landmarks.map((l: string, i: number) => { const a = (i / 6) * Math.PI * 2; return <Pressable key={l} testID={`hole-${i}`} accessibilityRole="checkbox" accessibilityLabel={spoken(`Hole at ${l}`)} accessibilityState={{ checked: holes.includes(i) }} onPress={() => flip(i)} style={{ position: "absolute", left: 132 + Math.sin(a) * 92 - 44, top: 132 - Math.cos(a) * 100 - 26, width: 88, height: 52, alignItems: "center", justifyContent: "center" }}><View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: holes.includes(i) ? C.brass : "#0c1a22", borderWidth: 2, borderColor: C.lamp }} /><T size={13.5} face="bold" center>{words(l).replace("the ", "")}</T></Pressable>; })}</View></View>
    <T size={15.5} color={C.mute}>{`Needs ${Object.entries(v.recipes.shelter).map(([k, n]) => `${n} ${words(NEED[k])}`).join(", ")}.`}</T>
    <Do a={{ type: "raise", holes }} testID="do-raise" kind="gold" title={holes.length < 3 ? `Choose ${3 - holes.length} more` : "Raise the shelter"} disabled={holes.length < 3} />
  </>;
}

/* ---- 2. The ravine */
export function Ravine({ v, mate, brief }: PanelProps) {
  const plank = (n: number) => { const here = n === v.step, bad = v.rotten?.includes(n), board = v.boards.includes(n); return (
    <Pressable key={n} testID={v.crossing ? undefined : `do-board-${n}`} disabled={v.crossing} accessibilityRole={v.crossing ? "text" : "button"} accessibilityLabel={labels(`Plank ${n}`, bad && "rotten", board && "boarded over", here && (v.crossing ? "you are here" : `${mate} is here`))} onPress={() => void room.act({ type: "board", plank: n })} style={{ flex: 1, height: 74, borderRadius: 4, borderWidth: 1, borderColor: here ? C.lamp : "#2a1d10", backgroundColor: board ? "#d6b071" : bad ? "#4f3a2c" : "#8a6238", alignItems: "center", justifyContent: "flex-end", paddingBottom: 4 }}>
      {here ? <View style={{ position: "absolute", top: 6, width: 16, height: 16, borderRadius: 8, backgroundColor: C.lamp }} /> : null}{bad && !board ? <Svg width={18} height={26} viewBox="0 0 18 26"><Path d="M9 2 5 11l6 3-4 10" stroke={C.coral} strokeWidth={3} fill="none" strokeLinejoin="round" /></Svg> : null}<T size={13} face="bold" color={board ? "#3a2a12" : "#f1e2c6"}>{n}</T>
    </Pressable>); };
  return <>
    <T face="bold" size={17}>{v.crossing ? "You are crossing" : `You are holding the rope for ${mate}`}</T>
    <Row gap={3}>{Array.from({ length: v.of }, (_, i) => plank(i + 1))}</Row>
    {v.dangling > 0 ? v.crossing ? <Note tone="bad">{`You are hanging on by both hands. ${mate} has to haul you up.`}</Note> : <Do a={{ type: "haul" }} kind="gold" title={`Haul ${mate} up (${v.dangling} more)`} /> : null}
    {v.crossing ? <>
      {brief ? <T size={14.5} color={C.mute}>{brief}</T> : <Say>Cracked planks need a board before you stand on them. Call out their numbers. You will not see the wind coming, but your partner will.</Say>}
      <Note tone={v.feel === "firm" ? "good" : "bad"}>{v.feel === "firm" ? "The rope feels firm underfoot." : v.feel === "slack" ? "The rope is slack and swinging. Ask for it to be tightened." : "The rope is humming, far too tight. Ask for slack."}</Note>
      <Row gap={10}><Do a={{ type: "step" }} kind="gold" title="Step" style={{ flex: 1 }} disabled={v.dangling > 0 || v.bracing} /><Do a={{ type: "brace", on: !v.bracing }} testID="do-brace" title={v.bracing ? "Let go of the rope" : "Hold on tight"} style={{ flex: 1 }} disabled={v.dangling > 0} /></Row>
    </> : <>
      {v.gust ? <Note tone="bad">{brief ? `A tunnel, in ${Math.max(1, Math.ceil(v.gust.inMs / 1000))}. Tell them to hold on!` : `A gust from the ${v.gust.dir < 0 ? "left" : "right"}, in ${Math.max(1, Math.ceil(v.gust.inMs / 1000))}. Tell them to hold on!`}</Note> : brief ? <T size={14.5} color={C.mute}>{brief}</T> : <Say>You can see the wind coming across the valley. Tap a plank to lay a board over it; you only have a few.</Say>}
      <Bar label="Rope tension" value={v.tension} mark={[30, 90]} tone={v.tension < 30 || v.tension > 90 ? C.coral : C.brass} />
      <Row gap={10}><Do a={{ type: "tension", dir: 1 }} kind="gold" title="Wind tighter" style={{ flex: 1 }} /><Do a={{ type: "tension", dir: -1 }} title="Give slack" style={{ flex: 1 }} /></Row>
    </>}
  </>;
}

/* ---- 3. The painted cave */
const DIR = { n: "North", e: "East", s: "South", w: "West" } as const;
export function CaveA({ v }: PanelProps) {
  const B = ({ d }: { d: keyof typeof DIR }) => { const e = v.exits.find((x: any) => x.dir === d); const shut = e.gate && !e.gateOpen; return <Tile a={{ type: "move", dir: d }} disabled={!e.open} size={92} label={`${words(DIR[d])}: ${words(!e.open ? "rock" : shut ? `a gate carved with a ${e.gate}` : e.paint ? `a painting of a ${e.paint}` : "dark passage")}`} style={{ width: 106, backgroundColor: e.open ? "#1d3036" : "#2b2b29" }}>{!e.open ? <T size={14.5} color={C.dim}>Rock</T> : shut ? <><Paint id={e.gate} size={40} color={C.coral} /><T size={13.5}>Gate</T></> : e.paint ? <Paint id={e.paint} size={46} color="#e0a077" /> : <T size={14.5} color={C.mute}>Dark</T>}<T size={13.5} face="bold">{DIR[d]}</T></Tile>; };
  return <>
    <Say>Your lamp only reaches one step. Tell your partner which paintings you pass, and they can work out where you are.</Say>
    <View style={{ alignItems: "center", gap: 6 }}><B d="n" /><Row gap={6}><B d="w" /><View style={{ width: 92, height: 92, borderRadius: 46, backgroundColor: "#3a2f22", borderWidth: 3, borderColor: C.lamp, alignItems: "center", justifyContent: "center" }}>{v.here ? <Paint id={v.here} size={50} color="#e0a077" /> : <T size={14} center>{v.home ? "Cave mouth" : "You"}</T>}</View><B d="e" /></Row><B d="s" /></View>
    <T size={16} center>{v.parts.length ? `Found: ${v.parts.join(", ")}.` : "Three radio parts are lost in here."}{v.parts.length === v.of ? " Now get back to the cave mouth." : ""}</T>
  </>;
}
export function CaveB({ v }: PanelProps) {
  const { w: sw, h: sh } = useSpace(), S = 40, W = v.w * S, H = v.h * S, width = Math.min(sw > sh ? 440 : sw - 60, 470), walls: string[] = [], faint: string[] = [];
  for (let i = 0; i < v.w * v.h; i++) { const x = (i % v.w) * S, y = Math.floor(i / v.w) * S; if (i % v.w < v.w - 1 && v.right[i] !== true) (v.right[i] === null ? faint : walls).push(`M${x + S} ${y}v${S}`); if (i + v.w < v.w * v.h && v.down[i] !== true) (v.down[i] === null ? faint : walls).push(`M${x} ${y + S}h${S}`); }
  const mid = (edge: string) => { const [a, b] = edge.split("-").map(Number); return [((a % v.w) + (b % v.w) + 1) * S / 2, (Math.floor(a / v.w) + Math.floor(b / v.w) + 1) * S / 2]; };
  const at = (i: number) => [(i % v.w) * S + S / 2, Math.floor(i / v.w) * S + S / 2];
  return <>
    <Say>An old map, with some of it washed away. It shows the pits, but not your partner. Ask what they can see.</Say>
    <Paper pad={8}><Svg width={width - 16} height={((width - 16) * (H + 8)) / (W + 8)} viewBox={`-4 -4 ${W + 8} ${H + 8}`}>
      <Rect x={0} y={0} width={W} height={H} fill="#d9c39a" stroke="#3a2a18" strokeWidth={4} />
      {v.smudged.map((i: number) => { const [x, y] = at(i); return <Circle key={i} cx={x} cy={y} r={17} fill="#a88f66" opacity={0.6} />; })}
      <Path d={walls.join("")} stroke="#3a2a18" strokeWidth={4} strokeLinecap="round" /><Path d={faint.join("")} stroke="#3a2a18" strokeWidth={2} strokeDasharray="3 6" opacity={0.5} />
      {v.pits.map((i: number) => { const [x, y] = at(i); return <G key={i}><Circle cx={x} cy={y} r={11} fill="#2f6f86" /><Path d={`M${x - 7} ${y}q3.5-4 7 0t7 0`} stroke="#cfe8ee" strokeWidth={2} fill="none" /></G>; })}
      {Object.entries(v.paint).map(([i, p]) => { const [x, y] = at(Number(i)); return <G key={i} x={x - 14} y={y - 14}><Paint id={p as string} size={28} color="#9c3d22" width={4} /></G>; })}
      {v.parts.map((p: any) => { const [x, y] = at(p.cell); return <Path key={p.cell} d={`M${x} ${y - 10}l3 7 7 .5-5.5 4.5 2 7-6.5-4-6.5 4 2-7-5.5-4.5 7-.5Z`} fill={p.got ? "#8a7a5a" : "#c4442c"} />; })}
      {v.gates.map((g: any) => { const [x, y] = mid(g.edge); return <G key={g.edge}><Rect x={x - 10} y={y - 10} width={20} height={20} rx={3} fill={v.openGate === g.sym ? "#7fc78a" : "#3a2a18"} /><G x={x - 8} y={y - 8}><Paint id={g.sym} size={16} color="#f0e3c2" width={5} /></G></G>; })}
      {(() => { const [x, y] = at(v.start); return <Path d={`M${x - 9} ${y + 9}v-12a9 9 0 0 1 18 0v12`} stroke="#1d5f3a" strokeWidth={4} fill="none" />; })()}
    </Svg></Paper>
    <Head>Gate levers, one open at a time</Head>
    <Row gap={10}>{(["shell", "wave", "star"] as const).map((g) => <Tile key={g} a={{ type: "gate", sym: g }} on={v.openGate === g} label={`Open the ${g} gate`} style={{ flex: 1 }}><Paint id={g} size={40} color={v.openGate === g ? C.leaf : undefined} /><T size={14} face="bold">{v.openGate === g ? "Open" : cap(g)}</T></Tile>)}</Row>
    <Row gap={14} wrap><T size={14.5} color={C.mute}>Green arch: cave mouth</T><T size={14.5} color={C.mute}>Blue: deep water</T><T size={14.5} color={C.mute}>Red star: radio part</T></Row>
  </>;
}

/* ---- 4. The broken radio */
const WIRE: Record<string, string> = { copper: "#c8793a", blue: "#4d8fcb", red: "#c8453a", white: "#e8ecee" };
export function RadioA({ v }: PanelProps) {
  const [pick, setPick] = useState<number | null>(null);
  return <>
    <Say>Six loose wires, three empty terminals. Your partner has the manual. Count from the top.</Say>
    <View style={{ gap: 5 }}>{v.wires.map((w: any, i: number) => { const used = v.set.indexOf(i); return <Pressable key={i} testID={`wire-${i}`} accessibilityRole="button" accessibilityLabel={labels(`Wire ${i + 1}`, w.thick ? "thick" : "thin", w.colour, w.stripe && "striped", used >= 0 && `on ${v.terminals[used]}`)} accessibilityState={{ selected: pick === i }} onPress={() => setPick(pick === i ? null : i)} style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 40, paddingHorizontal: 10, borderRadius: 10, borderWidth: pick === i ? 2 : 1, borderColor: pick === i ? C.lamp : "transparent", backgroundColor: "#10222f" }}><T face="bold" style={{ width: 18 }}>{i + 1}</T><Svg style={{ flex: 1 }} height={24} width="100%"><Line x1="0" y1="12" x2="100%" y2="12" stroke={WIRE[w.colour]} strokeWidth={w.thick ? 14 : 6} strokeLinecap="round" />{w.stripe ? <Line x1="0" y1="12" x2="100%" y2="12" stroke={w.colour === "white" ? "#2b3a44" : "#fdf6e4"} strokeWidth={w.thick ? 14 : 6} strokeDasharray="5 16" /> : null}</Svg><T size={14.5} style={{ width: 168 }}>{`${w.thick ? "thick" : "thin"} ${w.colour}${w.stripe ? ", striped" : ""}`}</T></Pressable>; })}</View>
    <Head>{pick === null ? "Terminals" : `Fix wire ${pick + 1} to a terminal`}</Head>
    <Row gap={9}>{v.terminals.map((t: string, i: number) => <Tile key={t} testID={`terminal-${i}`} on={v.set[i] !== null} label={`${words(t)}: ${words(v.set[i] === null ? "empty" : `Wire ${v.set[i] + 1}`)}`} style={{ flex: 1 }} onPress={() => { if (pick !== null) { void room.act({ type: "connect", terminal: i, wire: pick }); setPick(null); } }}><T face="bold">{t}</T><T size={14.5} color={C.mute}>{v.set[i] === null ? "empty" : `wire ${v.set[i] + 1}`}</T></Tile>)}</Row>
    <View style={{ alignItems: "center" }}><Gauge value={v.needle} min={-4} max={4} ticks={8} hide size={140} label={v.needle === 0 ? "Voltage: centred" : v.needle < 0 ? "Voltage: too low" : "Voltage: too high"} zones={[[-0.5, 0.5, C.leaf]]} /></View>
  </>;
}
export function RadioB({ v }: PanelProps) {
  return <>
    <Say>The manual is written by somebody who enjoyed rules. Ask your partner about the wires.</Say>
    {v.rules.map((r: any) => <Paper key={r.terminal} pad={12}><T face="bold" size={15} color={C.inkSoft}>{r.terminal}</T><T face="found" size={18} color={C.ink}>{`${r.first}, ${r.pick}. Otherwise, ${r.otherwise}.`}</T></Paper>)}
    <Steps id="volt" label="Voltage dial" value={String(v.volt)} steps={[1, 3]} onStep={(d) => void room.act({ type: "volt", value: Math.max(0, Math.min(12, v.volt + d)) })} />
    <Say>The needle for this dial is on your partner's side.</Say>
    <Do a={{ type: "power" }} kind="gold" icon="bolt" title={v.connected < 3 ? `${v.connected} of 3 wires connected` : "Switch it on"} disabled={v.connected < 3} />
  </>;
}

/* ---- 5. The signal tower */
export function TowerA({ v }: PanelProps) {
  return <>
    <Bar label="Signal holding" value={v.lock} max={1} tone={C.leaf} />
    {v.strikeIn !== null ? <Note tone="bad">{`The hair on your arms is standing up. Lightning in ${Math.max(1, Math.ceil(v.strikeIn / 1000))}! Tell your partner to cut the breaker.`}</Note> : v.breaker ? null : <Note>The breaker is off, so nothing is being sent.</Note>}
    <View style={{ alignItems: "center" }}><Gauge value={v.dir} min={0} max={360} from={0} to={360} ticks={8} size={160} label="Antenna" unit=" degrees" /></View>
    <Row gap={7} style={{ justifyContent: "center" }}>{[-30, -10, -5, 5, 10, 30].map((d) => <Tile key={d} a={{ type: "turn", by: d }} label={`Turn ${Math.abs(d)} degrees ${d < 0 ? "left" : "right"}`} size={48}><T face="bold">{d > 0 ? `+${d}` : `−${-d}`}</T></Tile>)}</Row>
    <Say>Your partner has the compass that shows how far off you are.</Say>
    <View accessibilityLiveRegion="polite" style={{ borderRadius: 13, padding: 12, backgroundColor: "#10222f" }}><Head>What you can hear</Head><T size={17} color={Math.abs(v.hum) <= 8 ? C.leaf : C.lamp}>{Math.abs(v.hum) <= 8 ? "A clear, steady hum. The power is right." : v.hum < -20 ? "Barely a whisper. Much more power." : v.hum < 0 ? "A thin, faint hum. A little more power." : v.hum > 20 ? "It is screaming. Much less power." : "It buzzes and crackles. A little less power."}</T></View>
  </>;
}
export function TowerB({ v }: PanelProps) {
  const [mine, setMine] = useState(v.power), t = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => { if (!t.current) setMine(v.power); }, [v.power]);
  const send = (p: number) => { setMine(p); clearTimeout(t.current); t.current = setTimeout(() => { t.current = undefined; void room.act({ type: "power", value: Math.round(p) }); }, 180); };
  return <>
    <Bar label="Signal holding" value={v.lock} max={1} tone={C.leaf} />
    <View style={{ alignItems: "center" }}><Gauge value={v.needle} min={-90} max={90} from={-90} to={90} ticks={6} hide size={170} label={Math.abs(v.needle) <= 14 ? "The antenna is on target" : `The antenna is ${Math.round(Math.abs(v.needle))}° too far ${v.needle > 0 ? "right" : "left"}`} zones={[[-14, 14, C.leaf]]} /></View>
    <Say>Your partner turns the antenna and can hear the power. You see neither of their dials.</Say>
    <Slider label="Generator power" value={mine} min={0} max={100} step={1} show={(x) => String(Math.round(x))} onChange={send} />
    <Row gap={7} style={{ justifyContent: "center" }}>{[-10, -3, 3, 10].map((d) => <Tile key={d} testID={`power${d}`} label={`Power ${d > 0 ? "up" : "down"} ${Math.abs(d)}`} size={48} onPress={() => send(Math.max(0, Math.min(100, mine + d)))}><T face="bold">{d > 0 ? `+${d}` : `−${-d}`}</T></Tile>)}</Row>
    <Do a={{ type: "breaker" }} kind={v.breaker ? "danger" : "gold"} icon="bolt" title={v.breaker ? "Cut the breaker" : "Breaker back on"} />
  </>;
}
