import { isBangla } from "@tuntun/content";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Animated, type GestureResponderEvent, type LayoutChangeEvent, Modal, Platform, Pressable, ScrollView, type StyleProp, StyleSheet, Text, TextInput, type TextInputProps, type TextProps, View, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { sound } from "../audio/sound";
import { spoken, words } from "../lib/words";
import { Icon } from "./icons";
import { C, type Face, banglaFont, useSkin, useSpace } from "./theme";

const WEB = Platform.OS === "web";
/* ---------------------------------------------------------------- Text */
export interface TProps extends TextProps { face?: Face; size?: number; color?: string; center?: boolean; lh?: number; up?: boolean; /** Exactly these letters: somebody's name, a chat message, or a line that has been through `words` already. */ raw?: boolean }
/** The script marks spoken stress with *stars*. A star still waiting for its partner is a line that is still being typed out. */
const STRESS = /\*([A-Za-z\u0980-\u09ff][^*]*)(?:\*|$)/g;
export const plain = (s: string) => s.replace(STRESS, "$1");
function stressed(s: string, fontFamily: string) {
  const out: ReactNode[] = []; let at = 0;
  for (const m of s.matchAll(STRESS)) { if (m.index > at) out.push(s.slice(at, m.index)); out.push(<Text key={m.index} style={{ fontFamily }}>{m[1]}</Text>); at = m.index + m[0].length; }
  return at < s.length ? [...out, s.slice(at)] : out;
}
export function T({ face = "body", size = 17, color = C.text, center, lh, up, raw, style, children: given, ...p }: TProps) {
  const children = raw ? given : Array.isArray(given) ? given.map((c) => (typeof c === "string" ? words(c) : c)) : typeof given === "string" ? words(given) : given;
  const s = useSkin(), z = size * s.scale, loud = s.font(face === "found" ? "foundItalic" : face === "foundItalic" ? "found" : face === "body" || face === "medium" ? "bold" : face === "bold" ? "heavy" : face);
  const own = !WEB && (Array.isArray(children) ? children : [children]).some((c) => typeof c === "string" && isBangla(c)) ? banglaFont(s.font(face)) : null, strong = own ? banglaFont(s.font("bold")) : loud;
  return <Text {...p} style={[{ fontFamily: own ?? s.font(face), fontSize: z, lineHeight: z * (lh ?? (face === "display" ? 1.18 : 1.34)), color: color === C.mute ? s.mute : color }, center && st.center, up && { letterSpacing: z * 0.06 }, style]}>{Array.isArray(children) ? children.map((c, i) => (typeof c === "string" && c.includes("*") ? <Text key={i}>{stressed(c, strong)}</Text> : c)) : typeof children === "string" && children.includes("*") ? stressed(children, strong) : children}</Text>;
}
export const Title = (p: TProps) => <T face="display" size={30} accessibilityRole="header" {...p} />;
export const Label = (p: TProps) => <T face="bold" size={14} color={C.mute} {...p} />;

/* ---------------------------------------------------------------- Buttons */
type Kind = "gold" | "line" | "quiet" | "danger" | "tide";
export interface BtnProps { title: string; onPress?(): void; kind?: Kind; icon?: string; after?: string; busy?: boolean; disabled?: boolean; small?: boolean; wide?: boolean; hint?: string; style?: StyleProp<ViewStyle>; testID?: string; quiet?: boolean; label?: string }
const FILL: Record<Kind, [string, string, string, string]> = { gold: [C.brass, "#e8b95c", "#231705", "#f5d48c"], tide: ["#4f9f9c", "#66b7b3", "#04191b", "#a6e6e2"], line: ["rgba(214,226,232,0.05)", "rgba(230,196,128,0.14)", C.text, C.line], quiet: ["transparent", "rgba(214,226,232,0.09)", C.text, "transparent"], danger: ["#8f3a2b", "#a94735", "#fff1ea", "#d9826c"] };
export function Btn({ title, onPress, kind = "line", icon, after, busy, disabled, small, wide, hint, style, testID, quiet, label }: BtnProps) {
  const [bg, hover, fg, edge] = FILL[kind], s = useSkin(), off = disabled || busy, h = (small ? 40 : 50) * Math.max(1, s.scale * 0.94);
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={spoken(label ?? title)} accessibilityHint={hint && words(hint)} accessibilityState={{ disabled: !!off, busy: !!busy }} disabled={off} onPress={() => { if (!quiet) sound.ui("tap"); onPress?.(); }}
      style={({ pressed, hovered, focused }: any) => [st.btn, { minHeight: h, paddingHorizontal: small ? 14 : 20, backgroundColor: pressed || hovered ? hover : bg, borderColor: edge }, kind === "gold" && st.lift, wide && st.stretch, off && { opacity: 0.45 }, pressed && { transform: [{ translateY: 1 }] }, focused && WEB && st.focus, style]}>
      {busy ? <ActivityIndicator color={fg} size="small" /> : icon ? <Icon name={icon} size={small ? 18 : 21} color={fg} /> : null}
      <T face="bold" size={small ? 15.5 : 17.5} color={fg} numberOfLines={2} style={st.shrink}>{title}</T>
      {after ? <Icon name={after} size={18} color={fg} /> : null}
    </Pressable>
  );
}
export interface IconBtnProps { icon: string; label: string; onPress?(): void; onPressIn?(): void; onPressOut?(): void; on?: boolean; tone?: string; size?: number; badge?: number; disabled?: boolean; style?: StyleProp<ViewStyle>; testID?: string; bare?: boolean; round?: boolean }
export function IconBtn({ icon, label, onPress, onPressIn, onPressOut, on, tone, size = 46, badge, disabled, style, testID, bare }: IconBtnProps) {
  const s = useSkin();
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={badge ? `${words(label)}, ${badge}` : words(label)} accessibilityState={{ selected: on, disabled }} disabled={disabled} onPressIn={onPressIn} onPressOut={onPressOut} onPress={() => { if (onPress) { sound.ui("tap"); onPress(); } }} {...(WEB ? { title: words(label) } as object : {})} hitSlop={4}
      style={({ pressed, hovered, focused }: any) => [st.icon, { width: size, height: size, borderRadius: size / 2, borderColor: bare ? "transparent" : on ? tone ?? C.brass : s.line, backgroundColor: on ? "rgba(217,164,65,0.22)" : pressed || hovered ? "#1c3a4b" : bare ? "transparent" : s.panel }, disabled && { opacity: 0.4 }, focused && WEB && st.focus, style]}>
      <Icon name={icon} size={size * 0.47} color={tone ?? (on ? C.lamp : C.text)} />
      {badge ? <View style={st.badge}><T face="heavy" size={11} color="#2a1208">{badge > 9 ? "9+" : badge}</T></View> : null}
    </Pressable>
  );
}

/* ---------------------------------------------------------------- Surfaces */
export function Panel({ children, style, pad = 18, testID }: { children: ReactNode; style?: StyleProp<ViewStyle>; pad?: number; testID?: string }) { const s = useSkin(); return <View testID={testID} style={[st.panel, { backgroundColor: s.panel, borderColor: s.line, padding: pad }, style]}>{children}</View>; }
/** A found document: warm paper, dark ink. */
export function Paper({ children, style, pad = 18, tilt = 0 }: { children: ReactNode; style?: StyleProp<ViewStyle>; pad?: number; tilt?: number }) { return <View style={[st.paper, { padding: pad, transform: tilt ? [{ rotate: `${tilt}deg` }] : undefined }, style]}>{children}</View>; }
export const Rule = ({ style }: { style?: StyleProp<ViewStyle> }) => { const s = useSkin(); return <View style={[{ height: 1, backgroundColor: s.line }, style]} />; };
export const Row = ({ gap = 10, children, style, wrap }: { gap?: number; children: ReactNode; style?: StyleProp<ViewStyle>; wrap?: boolean }) => <View style={[{ flexDirection: "row", alignItems: "center", gap }, wrap && { flexWrap: "wrap" }, style]}>{children}</View>;
export const Col = ({ gap = 10, children, style }: { gap?: number; children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[{ gap }, style]}>{children}</View>;
export function Note({ children, tone = "info", style }: { children: ReactNode; tone?: "info" | "bad" | "good"; style?: StyleProp<ViewStyle> }) { const c = tone === "bad" ? C.coral : tone === "good" ? C.leaf : C.tide; return <View accessibilityLiveRegion="polite" style={[st.note, { borderColor: `${c}88` }, style]}><Icon name={tone === "bad" ? "warn" : tone === "good" ? "check" : "hint"} size={19} color={c} /><T size={15.5} style={st.shrink}>{children}</T></View>; }

/* ---------------------------------------------------------------- Forms */
export function Field({ label, error, help, style, ...p }: TextInputProps & { label: string; error?: string | null; help?: string }) {
  const s = useSkin(), [focus, setFocus] = useState(false);
  return (
    <View style={[{ gap: 6 }, style]}>
      <Label color={C.text}>{label}</Label>
      <TextInput {...p} accessibilityLabel={spoken(label)} placeholderTextColor={C.dim} onFocus={(e) => { setFocus(true); p.onFocus?.(e); }} onBlur={(e) => { setFocus(false); p.onBlur?.(e); }}
        style={[st.input, { fontFamily: s.font("medium"), fontSize: 18 * s.scale, borderColor: error ? C.coral : focus ? C.brass : s.line, backgroundColor: s.panelSolid }, WEB && ({ outlineStyle: "none" } as object), p.multiline && { minHeight: 90, paddingTop: 12, textAlignVertical: "top" }]} />
      {error ? <T size={14.5} color={C.coral} accessibilityLiveRegion="polite">{error}</T> : help ? <T size={14.5} color={C.mute}>{help}</T> : null}
    </View>
  );
}
export function Slider({ label, value, onChange, min = 0, max = 1, step = 0.05, show, tone = C.brass }: { label: string; value: number; onChange(v: number): void; min?: number; max?: number; step?: number; show?(v: number): string; tone?: string }) {
  const w = useRef(1), k = (value - min) / (max - min);
  const put = (v: number) => { const r = Math.round(Math.min(max, Math.max(min, v)) / step) * step; const n = Number(r.toFixed(4)); if (n !== value) onChange(n); };
  const from = (e: GestureResponderEvent) => put(min + (Math.max(0, Math.min(w.current, e.nativeEvent.locationX)) / w.current) * (max - min));
  const text = show ? show(value) : `${Math.round(k * 100)}%`;
  return (
    <View style={{ gap: 4 }}>
      <Row style={{ justifyContent: "space-between" }}><T size={16}>{label}</T><T size={15} face="bold" color={C.mute}>{text}</T></Row>
      <View accessible accessibilityRole="adjustable" accessibilityLabel={spoken(label)} accessibilityValue={{ min: Math.round(min * 100), max: Math.round(max * 100), now: Math.round(value * 100), text }} accessibilityActions={[{ name: "increment" }, { name: "decrement" }]} onAccessibilityAction={(e) => put(value + (e.nativeEvent.actionName === "increment" ? step : -step))}
        {...(WEB ? { tabIndex: 0, onKeyDown: (e: any) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key as string]; if (d) { e.preventDefault(); e.stopPropagation(); put(value + d * step); } } } as object : {})}
        onLayout={(e: LayoutChangeEvent) => (w.current = e.nativeEvent.layout.width)} onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderTerminationRequest={() => false} onResponderGrant={from} onResponderMove={from} style={st.slide}>
        <View pointerEvents="none" style={st.track}><View style={{ width: `${k * 100}%`, height: "100%", backgroundColor: tone, borderRadius: 4 }} /></View>
        <View pointerEvents="none" style={[st.knob, { left: `${k * 100}%`, borderColor: tone }]} />
      </View>
    </View>
  );
}
export function Toggle({ label, value, onChange, help }: { label: string; value: boolean; onChange(v: boolean): void; help?: string }) {
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={spoken(label)} accessibilityState={{ checked: value }} onPress={() => { sound.ui("tap"); onChange(!value); }} style={({ focused }: any) => [st.toggle, focused && WEB && st.focus]}>
      <View style={{ flex: 1 }}><T size={16}>{label}</T>{help ? <T size={14} color={C.mute}>{help}</T> : null}</View>
      <View style={[st.rail, { backgroundColor: value ? C.brass : "#20394a" }]}><View style={[st.dot, { alignSelf: value ? "flex-end" : "flex-start", backgroundColor: value ? "#fff3d2" : "#a9bac3" }]} /></View>
    </Pressable>
  );
}
export function Pick<V extends string | number>({ label, options, value, onChange, small }: { label?: string; options: { value: V; label: string; icon?: string; disabled?: boolean }[]; value: V; onChange(v: V): void; small?: boolean }) {
  const s = useSkin(), tight = useSpace().w < 430 && options.length > 4;
  return (
    <View style={{ gap: 6 }} accessibilityRole="radiogroup" accessibilityLabel={label && spoken(label)}>
      {label ? <T size={16}>{label}</T> : null}
      <View style={[st.seg, { borderColor: s.line }]}>
        {options.map((o) => { const on = o.value === value; return (
          <Pressable key={String(o.value)} accessibilityRole="radio" accessibilityLabel={spoken(o.label)} accessibilityState={{ checked: on, disabled: o.disabled }} disabled={o.disabled} onPress={() => { sound.ui("tap"); onChange(o.value); }} style={({ hovered, focused }: any) => [st.segItem, { minHeight: small ? 36 : 44, backgroundColor: on ? C.brass : hovered ? "rgba(214,226,232,0.08)" : "transparent" }, o.disabled && { opacity: 0.35 }, tight && { paddingHorizontal: 1 }, focused && WEB && st.focus]}>
            {o.icon ? <Icon name={o.icon} size={17} color={on ? "#231705" : C.text} /> : null}<T face="bold" size={tight ? 13 : small ? 14 : 15.5} color={on ? "#231705" : C.text} numberOfLines={1}>{o.label}</T>
          </Pressable>); })}
      </View>
    </View>
  );
}

/* ---------------------------------------------------------------- Layers */
/** Slides in with one motion and gets out of the way. */
export function Rise({ children, from = 14, delay = 0, style, show = true }: { children: ReactNode; from?: number; delay?: number; style?: StyleProp<ViewStyle>; show?: boolean }) {
  const s = useSkin(), v = useRef(new Animated.Value(0)).current;
  useEffect(() => { const a = Animated.timing(v, { toValue: show ? 1 : 0, duration: s.still ? 0 : 320, delay: s.still ? 0 : delay, useNativeDriver: !WEB }); a.start(); return () => a.stop(); }, [delay, s.still, show, v]);
  return <Animated.View style={[{ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }] }, style]}>{children}</Animated.View>;
}
/** A page laid over whatever was happening. Bottom sheet on phones, centred card elsewhere. */
export function Sheet({ open, onClose, title, children, width = 560, foot, testID }: { open: boolean; onClose(): void; title: string; children: ReactNode; width?: number; foot?: ReactNode; testID?: string }) {
  const s = useSkin(), sp = useSpace(), i = useSafeAreaInsets(), narrow = sp.w < 700;
  if (!open) return null;
  return (
    <Modal transparent visible animationType={s.still ? "none" : "fade"} onRequestClose={onClose} statusBarTranslucent supportedOrientations={["portrait", "landscape"]}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: C.scrim, justifyContent: narrow ? "flex-end" : "center", alignItems: "center", padding: narrow ? 0 : 24 }]}>
        <Pressable accessibilityLabel="Close" accessibilityElementsHidden importantForAccessibility="no" style={StyleSheet.absoluteFill} onPress={onClose} {...(WEB ? { tabIndex: -1 } as object : {})} />
        <Rise from={26} style={{ width: "100%", maxWidth: narrow ? undefined : width, maxHeight: narrow ? "92%" : "94%" }}>
          <View testID={testID} accessibilityViewIsModal style={[st.sheet, { backgroundColor: s.panelSolid, borderColor: s.line }, narrow && { borderBottomLeftRadius: 0, borderBottomRightRadius: 0, paddingBottom: i.bottom }]}>
            <Row style={st.sheetHead}><Title size={24} style={st.shrink}>{title}</Title><IconBtn icon="close" label="Close" onPress={onClose} size={42} bare /></Row>
            <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ padding: 20, paddingTop: 4, gap: 16 }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
            {foot ? <View style={[st.foot, { borderColor: s.line }]}>{foot}</View> : null}
          </View>
        </Rise>
      </View>
    </Modal>
  );
}
/** A plain page over the night-sea colour, with a way back. */
export function Page({ title, onBack, right, children, width = 760, scroll = true, testID }: { title: string; onBack?(): void; right?: ReactNode; children: ReactNode; width?: number; scroll?: boolean; testID?: string }) {
  const i = useSafeAreaInsets(), s = useSkin();
  return (
    <View testID={testID} style={{ flex: 1, backgroundColor: C.deep, paddingTop: i.top, paddingLeft: i.left, paddingRight: i.right }}>
      <Row style={[st.bar, { borderColor: s.line }]}>{onBack ? <IconBtn icon="back" label="Back" onPress={onBack} bare /> : null}<Title size={23} style={st.shrink} numberOfLines={1}>{title}</Title><View style={{ flex: 1 }} />{right}</Row>
      {scroll ? <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 + i.bottom, gap: 20, width: "100%", maxWidth: width, alignSelf: "center" }} keyboardShouldPersistTaps="handled">{children}</ScrollView> : <View style={{ flex: 1 }}>{children}</View>}
    </View>
  );
}
export function Meter({ level, on, tone = C.leaf, bars = 5, height = 16 }: { level: number; on: boolean; tone?: string; bars?: number; height?: number }) {
  return <View accessibilityElementsHidden importantForAccessibility="no" style={{ flexDirection: "row", alignItems: "flex-end", gap: 2, height }}>{Array.from({ length: bars }, (_, i) => <View key={i} style={{ width: 3, borderRadius: 2, height: height * (0.35 + (0.65 * (i + 1)) / bars), backgroundColor: on && level * bars > i + 0.25 ? tone : "rgba(214,226,232,0.22)" }} />)}</View>;
}
/** Runs a promise and keeps its busy and error state, so no button is ever silent. */
export function useTask() {
  const [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null), live = useRef(true);
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  const run = useCallback(async (f: () => Promise<unknown>) => { setBusy(true); setError(null); try { await f(); return true; } catch (e) { const { say } = await import("../lib/api"); if (live.current) setError(say(e)); return false; } finally { if (live.current) setBusy(false); } }, []);
  return { busy, error, run, setError };
}
const st = StyleSheet.create({
  center: { textAlign: "center" }, shrink: { flexShrink: 1 }, stretch: { alignSelf: "stretch" },
  btn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9, borderRadius: 12, borderWidth: 1, paddingVertical: 7 },
  lift: { shadowColor: "#000", shadowOpacity: 0.35, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 3 },
  focus: { outlineStyle: "solid", outlineWidth: 2, outlineColor: "#ffe9b0", outlineOffset: 2 } as object,
  icon: { alignItems: "center", justifyContent: "center", borderWidth: 1 }, badge: { position: "absolute", top: -3, right: -3, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: C.coral, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  panel: { borderRadius: 16, borderWidth: 1 }, paper: { backgroundColor: C.paper, borderRadius: 4, shadowColor: "#000", shadowOpacity: 0.4, shadowRadius: 12, shadowOffset: { width: 0, height: 5 }, elevation: 4 },
  note: { flexDirection: "row", gap: 10, alignItems: "center", borderWidth: 1, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 13, backgroundColor: "rgba(9,20,31,0.72)" },
  input: { minHeight: 50, borderRadius: 12, borderWidth: 1, paddingHorizontal: 15, color: C.text },
  slide: { height: 34, justifyContent: "center" }, track: { height: 7, borderRadius: 4, backgroundColor: "#22394a", overflow: "hidden" }, knob: { position: "absolute", width: 22, height: 22, marginLeft: -11, borderRadius: 11, backgroundColor: "#fdf3dc", borderWidth: 4 },
  toggle: { flexDirection: "row", alignItems: "center", gap: 16, minHeight: 46, borderRadius: 8 }, rail: { width: 50, height: 28, borderRadius: 14, padding: 3 }, dot: { width: 22, height: 22, borderRadius: 11 },
  seg: { flexDirection: "row", borderWidth: 1, borderRadius: 13, padding: 3, gap: 3 }, segItem: { flex: 1, flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center", borderRadius: 10, paddingHorizontal: 8 },
  sheet: { borderRadius: 20, borderWidth: 1, overflow: "hidden", maxHeight: "100%" }, sheetHead: { justifyContent: "space-between", paddingLeft: 20, paddingRight: 10, paddingTop: 10, paddingBottom: 8 }, foot: { borderTopWidth: 1, padding: 14, gap: 10 },
  bar: { minHeight: 60, paddingHorizontal: 10, borderBottomWidth: 1 },
});
