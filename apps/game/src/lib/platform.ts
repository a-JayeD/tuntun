import Constants from "expo-constants";
import { Platform } from "react-native";

export const WEB = Platform.OS === "web";
/** Touch-first devices get a joystick; everything else gets keys. */
export const TOUCH = !WEB || (typeof window !== "undefined" && !!window.matchMedia?.("(pointer: coarse)").matches);
/** The web app is served by the same Worker as the API. Native builds are told where it is. */
export const API_ORIGIN = (() => {
  const set = process.env.EXPO_PUBLIC_API_URL;
  if (set) return set.replace(/\/$/, "");
  if (WEB) return "";
  const host = Constants.expoConfig?.hostUri?.split(":")[0];
  return host ? `http://${host}:8787` : "http://localhost:8787";
})();
export const WS_ORIGIN = () => (API_ORIGIN || window.location.origin).replace(/^http/, "ws");
/** The Android app is built by GitHub (.github/workflows/android.yml) and always has the same address. */
export const APK = "https://github.com/a-JayeD/tuntun/releases/latest/download/tuntun.apk";
/** What a partner should open. Native apps share the web address of the same server. */
export const inviteLink = (code: string) => `${API_ORIGIN || window.location.origin}/i/${code}`;
