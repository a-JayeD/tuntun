import type { Action, Prop, Role } from "@tuntun/engine";
import type { ReactNode } from "react";
import { Pressable, type StyleProp, View, type ViewStyle } from "react-native";
import Svg, { Circle, G, Line as SLine, Path, Text as SText } from "react-native-svg";
import { sound } from "../../audio/sound";
import { spoken, words } from "../../lib/words";
import { Btn, type BtnProps, Row, T } from "../../ui/kit";
import { C, useSkin } from "../../ui/theme";
import { act } from "../live";

/** What every close-up gets: its own half of the puzzle, exactly as the server sent it. */
export interface PanelProps<V = any> { v: V; role: Role; prop: Prop | null; mate: string; /** What this chapter calls something, or the usual word. "skin" says which costume the puzzle wears. */ t(key: string, usual: string): string; /** What this player has to do, when the puzzle belongs to a chapter that dresses it up. */ brief?: string }
/** A stable name for a button that sends an action, so tests press what players press. */
export const actionId = (a: Action) => `do-${a.type}${Object.entries(a).filter(([k]) => k !== "type").map(([, v]) => `-${Array.isArray(v) ? v.join("_") : v}`).join("")}`;
export const Do = ({ a, ...p }: Omit<BtnProps, "onPress"> & { a: Action }) => <Btn testID={actionId(a)} {...p} onPress={() => void act(a)} />;
/** A square you can press, with a picture in it. */
export function Tile({ a, onPress, label, children, on, tone = C.brass, disabled, size = 62, style, testID, dim }: { a?: Action; onPress?(): void; label: string; children: ReactNode; on?: boolean; tone?: string; disabled?: boolean; size?: number; style?: StyleProp<ViewStyle>; testID?: string; dim?: boolean }) {
  const s = useSkin();
  return (
    <Pressable testID={testID ?? (a ? actionId(a) : undefined)} accessibilityRole="button" accessibilityLabel={spoken(label)} accessibilityState={{ selected: !!on, disabled: !!disabled }} disabled={disabled} onPress={() => { sound.ui("tap"); if (a) void act(a); onPress?.(); }}
      style={({ pressed, hovered, focused }: any) => [{ minWidth: size, minHeight: size, padding: 5, borderRadius: 12, borderWidth: on || focused ? 2 : 1, borderColor: focused ? "#ffe9b0" : on ? tone : s.line, backgroundColor: on ? `${tone}30` : pressed || hovered ? "#1c3a4b" : "#10222f", alignItems: "center", justifyContent: "center" }, (disabled || dim) && { opacity: 0.42 }, style]}>{children}</Pressable>
  );
}
/** What to do here, in this player's mix of languages. `with` fills in {mate} and the like. */
export const Say = ({ children, with: fill }: { children: string; with?: Record<string, string | number> }) => <T size={16.5} color={C.mute}>{Object.entries(fill ?? {}).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, String(v)), words(children))}</T>;
export const Head = ({ children }: { children: ReactNode }) => <T face="bold" size={16}>{children}</T>;
export function Bar({ label, value, max = 100, tone = C.brass, text, mark }: { label: string; value: number; max?: number; tone?: string; text?: string; mark?: [number, number] }) {
  const k = Math.max(0, Math.min(1, value / max));
  return (
    <View accessibilityLabel={`${words(label)}: ${text ? words(text) : `${Math.round(k * 100)} percent`}`} style={{ gap: 4, alignSelf: "stretch" }}>
      <Row style={{ justifyContent: "space-between" }}><T size={15.5}>{label}</T><T size={15.5} face="bold">{text ?? `${Math.round(k * 100)}%`}</T></Row>
      <View style={{ height: 13, borderRadius: 7, backgroundColor: "#0a1722", overflow: "hidden" }}>{mark ? <View style={{ position: "absolute", left: `${(mark[0] / max) * 100}%`, width: `${((mark[1] - mark[0]) / max) * 100}%`, top: 0, bottom: 0, backgroundColor: "rgba(127,199,138,0.35)" }} /> : null}<View style={{ height: "100%", width: `${k * 100}%`, borderRadius: 7, backgroundColor: tone }} /></View>
    </View>
  );
}
const at = (cx: number, cy: number, r: number, deg: number) => [cx + Math.sin((deg * Math.PI) / 180) * r, cy - Math.cos((deg * Math.PI) / 180) * r] as const;
const arc = (cx: number, cy: number, r: number, a: number, b: number) => { const [x0, y0] = at(cx, cy, r, a), [x1, y1] = at(cx, cy, r, b); return `M${x0} ${y0}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${x1} ${y1}`; };
/** A brass gauge. Angles are in degrees from straight up. */
export function Gauge({ value, min, max, from = -120, to = 120, size = 150, label, unit = "", zones = [], ticks = 6, hide }: { value: number; min: number; max: number; from?: number; to?: number; size?: number; label: string; unit?: string; zones?: [number, number, string][]; ticks?: number; hide?: boolean }) {
  const s = useSkin(), ang = (v: number) => from + ((Math.max(min, Math.min(max, v)) - min) / (max - min)) * (to - from), a = ang(value), [nx, ny] = at(75, 75, 47, a);
  return (
    <View accessibilityLabel={`${words(label)}${hide ? "" : `: ${Math.round(value)}${words(unit)}`}`} style={{ alignItems: "center" }}>
      <Svg width={size} height={size} viewBox="0 0 150 150">
        <Circle cx={75} cy={75} r={70} fill="#0c1d29" stroke={C.brass} strokeWidth={5} />
        {zones.map(([z0, z1, c], i) => <Path key={i} d={arc(75, 75, 57, ang(z0), ang(z1))} stroke={c} strokeWidth={9} fill="none" />)}
        {Array.from({ length: ticks + 1 }, (_, i) => { const d = from + ((to - from) * i) / ticks, [x0, y0] = at(75, 75, 60, d), [x1, y1] = at(75, 75, 52, d), [tx, ty] = at(75, 75, 40, d), v = min + ((max - min) * i) / ticks; return <G key={i}><SLine x1={x0} y1={y0} x2={x1} y2={y1} stroke="#cfdbe0" strokeWidth={2} />{hide ? null : <SText x={tx} y={ty + 4} fill="#9fb3bd" fontSize={11} fontFamily={s.font("bold")} textAnchor="middle">{Math.round(v)}</SText>}</G>; })}
        <SLine x1={75} y1={75} x2={nx} y2={ny} stroke={C.coral} strokeWidth={4} strokeLinecap="round" /><Circle cx={75} cy={75} r={6} fill={C.brass} />
      </Svg>
      <T size={15.5} face="bold">{label}</T>
    </View>
  );
}
/** Turn something with buttons in fine and coarse steps. */
export function Steps({ label, value, onStep, steps, disabled, id }: { label: string; value: string; onStep(d: number): void; steps: number[]; disabled?: boolean; id: string }) {
  const s = useSkin(), all = [...steps.map((x) => -x).reverse(), ...steps], B = (d: number) => <Pressable key={d} testID={`${id}${d > 0 ? "+" : "-"}${Math.abs(d)}`} accessibilityRole="button" accessibilityLabel={`${words(label)}, ${words(d > 0 ? "up" : "down")} ${Math.abs(d)}`} disabled={disabled} onPress={() => { sound.ui("tap"); onStep(d); }} style={({ pressed, hovered, focused }: any) => ({ minWidth: 46, minHeight: 46, paddingHorizontal: 6, borderRadius: 11, borderWidth: focused ? 2 : 1, borderColor: focused ? "#ffe9b0" : s.line, backgroundColor: pressed || hovered ? "#1c3a4b" : "#10222f", alignItems: "center", justifyContent: "center", opacity: disabled ? 0.4 : 1 })}><T face="bold" size={16}>{`${d > 0 ? "+" : "−"}${Math.abs(d)}`}</T></Pressable>;
  return <View style={{ gap: 6 }}><T size={16}>{label}</T><Row gap={6} style={{ justifyContent: "center" }} wrap>{all.filter((x) => x < 0).map(B)}<View accessibilityLiveRegion="polite" style={{ minWidth: 74, alignItems: "center" }}><T face="heavy" size={22} color={C.lamp}>{value}</T></View>{all.filter((x) => x > 0).map(B)}</Row></View>;
}
export const Both = ({ mine, theirs, mate, done = "Ready" }: { mine: boolean; theirs: boolean; mate: string; done?: string }) => <Row gap={14} wrap><T size={15.5} color={mine ? C.leaf : C.mute}>{`${words("You")}: ${words(mine ? done : "not yet")}`}</T><T size={15.5} color={theirs ? C.leaf : C.mute}>{`${mate}: ${words(theirs ? done : "not yet")}`}</T></Row>;
export const cap = (s: string) => s.slice(0, 1).toUpperCase() + s.slice(1);
