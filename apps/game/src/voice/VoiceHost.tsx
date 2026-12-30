import { useRealtimeKitClient } from "@cloudflare/realtimekit-react-native";
import type { Init } from "./controller";
import { useVoiceHost } from "./useVoiceHost";

export function VoiceHost() {
  const [, init] = useRealtimeKitClient({ resetOnLeave: true, keepAliveService: { enabled: true, title: "Tuntun", text: "You and your partner can hear each other." } });
  // The native package carries its own copy of the core types; the calls we make are the same.
  useVoiceHost(init as unknown as Init);
  return null;
}
