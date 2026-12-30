import { useRealtimeKitClient } from "@cloudflare/realtimekit-react-native";
import type { Init } from "./controller";
import { useVoiceHost } from "./useVoiceHost";

export function VoiceHost() {
  // The library's Android background service insists on a camera permission this game never asks for, and holding a
  // microphone open behind another app is not something a game should do. Voice stops in the background and rejoins.
  const [, init] = useRealtimeKitClient({ resetOnLeave: true, keepAliveService: { enabled: false } });
  // The native package carries its own copy of the core types; the calls we make are the same.
  useVoiceHost(init as unknown as Init);
  return null;
}
