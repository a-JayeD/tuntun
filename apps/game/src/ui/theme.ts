import { useMemo } from "react";
import { Platform, useWindowDimensions } from "react-native";
import { useSettings } from "../state/session";

/** Night sea, brass and lamplight. Each player has one colour everywhere: lamp for the first seat, tide for the second. */
export const C = {
  deep: "#07111c", night: "#0d1c2a", slate: "#152b3b", ridge: "#1f3b4d", line: "rgba(230,196,128,0.24)", lineSoft: "rgba(214,226,232,0.13)",
  brass: "#d9a441", lamp: "#ffd58a", tide: "#7fd4d0", coral: "#ee7f66", leaf: "#9ccc83", plum: "#b79bd6",
  text: "#f3ecdc", mute: "#a9bac3", dim: "#7f939e", paper: "#efe3c8", ink: "#2b2119", inkSoft: "#6d5a44", scrim: "rgba(5,12,20,0.72)",
} as const;
export const SEAT = { p1: C.lamp, p2: C.tide } as const;
export const F = { display: "YoungSerif_400Regular", body: "AlegreyaSans_400Regular", medium: "AlegreyaSans_500Medium", bold: "AlegreyaSans_700Bold", heavy: "AlegreyaSans_800ExtraBold", found: "IMFellEnglish_400Regular", foundItalic: "IMFellEnglish_400Regular_Italic", hand: "Kalam_400Regular" } as const;
export type Face = keyof typeof F;
/** Our typefaces have no Bangla letters. In a browser each missing letter comes from the next name in the list; a phone draws a whole text in one typeface (see `T`). */
const LOUD = new Set<string>([F.display, F.bold, F.heavy]);
export const banglaFont = (font: string) => (LOUD.has(font) ? "HindSiliguri_700Bold" : "HindSiliguri_400Regular");
const stack = (font: string) => (Platform.OS === "web" ? `${font}, ${banglaFont(font)}` : font);

export interface Skin { scale: number; line: string; panel: string; panelSolid: string; mute: string; still: boolean; font(f: Face): string }
export function useSkin(): Skin {
  const { access: a } = useSettings();
  return useMemo(() => ({
    scale: a.textScale, still: a.reduceMotion,
    line: a.highContrast ? "#f3ecdc" : C.line, panel: a.highContrast ? "#050b12" : "rgba(11,25,38,0.94)", panelSolid: a.highContrast ? "#050b12" : "#0f2130", mute: a.highContrast ? "#e6eef2" : C.mute,
    // Decorative faces give way to the plain one when easier reading is asked for.
    font: (f: Face) => stack(a.dyslexic && f !== "bold" && f !== "heavy" ? (f === "display" ? F.heavy : F.medium) : F[f]),
  }), [a]);
}
export interface Room { w: number; h: number; wide: boolean; tall: boolean; short: boolean }
/** `wide`: a panel fits beside the world. `short`: a phone held sideways. */
export function useSpace(): Room { const { width: w, height: h } = useWindowDimensions(); return { w, h, wide: w >= 900 && w > h * 1.15, tall: h > w, short: h < 480 }; }
