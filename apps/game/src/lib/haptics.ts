import * as Haptics from "expo-haptics";
import { Platform } from "react-native";
import { useSession } from "../state/session";

/** A tap in the hand, on phones that can and for people who want it. */
export function buzz(kind: "light" | "good" | "bad") {
  if (Platform.OS === "web" || !useSession.getState().settings.controls.haptics) return;
  void (kind === "light" ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light) : Haptics.notificationAsync(kind === "good" ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning)).catch(() => {});
}
