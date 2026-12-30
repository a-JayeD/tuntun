import { useEffect } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { create } from "zustand";
import { Icon } from "./icons";
import { Rise, T } from "./kit";
import { C, useSkin } from "./theme";

export type Tone = "good" | "bad" | "info";
interface Item { id: number; text: string; tone: Tone }
let n = 0;
const useToasts = create<{ list: Item[]; right: number }>(() => ({ list: [], right: 0 }));
/** Keep messages clear of something along the right edge, such as an open close-up. */
export const keepToastsClear = (right: number) => useToasts.setState({ right });
export function toast(text: string, tone: Tone = "info") {
  if (useToasts.getState().list.some((t) => t.text === text)) return;
  const id = ++n; useToasts.setState((s) => ({ list: [...s.list, { id, text, tone }].slice(-3) }));
  setTimeout(() => useToasts.setState((s) => ({ list: s.list.filter((t) => t.id !== id) })), 2600 + text.length * 45);
}
export function Toasts() {
  const list = useToasts((s) => s.list), right = useToasts((s) => s.right), i = useSafeAreaInsets(), s = useSkin();
  useEffect(() => () => useToasts.setState({ list: [] }), []);
  return (
    <View pointerEvents="none" style={{ position: "absolute", top: i.top + 112, left: 12, right: 12 + right, alignItems: "center", gap: 8 }}>
      {list.map((t) => { const c = t.tone === "good" ? C.leaf : t.tone === "bad" ? C.coral : C.tide; return (
        <Rise key={t.id} from={-10}><View accessibilityLiveRegion="polite" role="status" style={{ flexDirection: "row", alignItems: "center", gap: 10, maxWidth: 520, paddingVertical: 10, paddingHorizontal: 15, borderRadius: 13, borderWidth: 1, borderColor: c, backgroundColor: s.panelSolid }}><Icon name={t.tone === "good" ? "check" : t.tone === "bad" ? "warn" : "hint"} size={19} color={c} /><T size={16} style={{ flexShrink: 1 }}>{t.text}</T></View></Rise>); })}
    </View>
  );
}
