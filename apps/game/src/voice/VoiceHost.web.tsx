import { useRealtimeKitClient } from "@cloudflare/realtimekit-react";
import { useVoiceHost } from "./useVoiceHost";

export function VoiceHost() {
  const [, init] = useRealtimeKitClient({ resetOnLeave: true });
  useVoiceHost(init);
  return null;
}
