import type { Look } from "@tuntun/protocol";
import { memo, useEffect, useState } from "react";
import { View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { useVoice } from "../voice/store";
import { Portrait } from "./portrait";
import { C, SEAT, useSkin } from "./theme";

export interface End { look: Look | null; seat: "p1" | "p2"; here: boolean }
/**
 * The thread between the two of them. Taut and gold while both are here, slack and grey while one is away,
 * and it shivers from the side of whoever is talking.
 */
export const Thread = memo(function Thread({ me, them, size = 44, span = 74 }: { me: End; them: End | null; size?: number; span?: number }) {
  const s = useSkin(), mine = useVoice((v) => (v.speaking ? v.level : 0)), theirs = useVoice((v) => (v.partnerSpeaking ? v.partnerLevel : 0));
  const taut = me.here && !!them?.here, [t, setT] = useState(0), moving = taut && (mine > 0 || theirs > 0) && !s.still;
  useEffect(() => { if (!moving) return; const i = setInterval(() => setT((x) => x + 1), 50); return () => clearInterval(i); }, [moving]);
  const sag = taut ? 3 : 15, y = size / 2, n = 22;
  let d = `M0 ${y}`;
  for (let i = 1; i <= n; i++) { const k = i / n, dip = Math.sin(k * Math.PI) * sag, w = moving ? Math.sin(k * 21 - t * 1.6) * Math.sin(k * Math.PI) * 4.5 * Math.max(0.35, mine) * (mine > 0 ? 1 : 0) + Math.sin(k * 21 + t * 1.6) * Math.sin(k * Math.PI) * 4.5 * Math.max(0.35, theirs) * (theirs > 0 ? 1 : 0) : 0; d += `L${(k * span).toFixed(1)} ${(y + dip + w).toFixed(1)}`; }
  const ring = (e: End, talk: number) => <View style={{ borderRadius: size, borderWidth: 2, padding: 1, borderColor: talk > 0 ? "#fff6dc" : "transparent" }}>{e.look ? <Portrait look={e.look} size={size} ring={SEAT[e.seat]} dim={!e.here} /> : <Svg width={size} height={size} viewBox="0 0 48 48"><Circle cx={24} cy={24} r={21} fill="#122735" stroke={SEAT[e.seat]} strokeWidth={2} strokeDasharray="4 5" /></Svg>}</View>;
  return (
    <View style={{ flexDirection: "row", alignItems: "center" }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {ring(me, mine)}
      <Svg width={span} height={size} style={{ marginHorizontal: -3 }}>
        {taut ? <Path d={d} stroke={C.brass} strokeWidth={5} opacity={0.22} fill="none" strokeLinecap="round" /> : null}
        <Path d={d} stroke={taut ? C.lamp : "#5d7280"} strokeWidth={2} fill="none" strokeLinecap="round" strokeDasharray={taut ? undefined : "3 5"} />
      </Svg>
      {ring(them ?? { look: null, seat: me.seat === "p1" ? "p2" : "p1", here: false }, theirs)}
    </View>
  );
});
