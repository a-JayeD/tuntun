import { View } from "react-native";
import { T } from "./kit";
import { SEAT } from "./theme";
import { spoken } from "../lib/words";

/** How the work was shared: one bar, two colours, both numbers written out. */
export function Balance({ p1, p2, names }: { p1: number; p2: number; names: { p1: string; p2: string } }) {
  const all = Math.max(1, p1 + p2), k = Math.round((p1 / all) * 100);
  return (
    <View accessibilityLabel={spoken(`${names.p1} did ${k} percent of the work and ${names.p2} did ${100 - k} percent.`)} style={{ gap: 6 }}>
      <View style={{ flexDirection: "row", height: 12, gap: 3 }}><View style={{ flex: Math.max(3, k), borderRadius: 6, backgroundColor: SEAT.p1 }} /><View style={{ flex: Math.max(3, 100 - k), borderRadius: 6, backgroundColor: SEAT.p2 }} /></View>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}><T size={15}>{`${names.p1}, ${k}%`}</T><T size={15}>{`${names.p2}, ${100 - k}%`}</T></View>
    </View>
  );
}
