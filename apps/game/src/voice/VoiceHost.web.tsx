import { useRealtimeKitClient } from "@cloudflare/realtimekit-react";
import { useVoiceHost } from "./useVoiceHost";

export function VoiceHost() {
  const [, init] = useRealtimeKitClient({ resetOnLeave: true });
  // Test builds may bring their own call (tools/e2e/stand-in.ts); the shipped app has no such door.
  useVoiceHost((process.env.EXPO_PUBLIC_TEST === "1" && (globalThis as { __voiceStandIn?: typeof init }).__voiceStandIn) || init);
  return null;
}
