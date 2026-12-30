import { useEffect, useRef } from "react";
import { useRoom } from "../state/room";
import { useSettings } from "../state/session";
import { type Init, voice } from "./controller";
import { useVoice } from "./store";

let joinNow: (() => void) | null = null;
/** Join or rejoin by hand, after it was off or gave up. */
export const joinVoice = () => joinNow?.();
/** Lives above every screen, so the call carries on from the lobby through the story to the map and back. */
export function useVoiceHost(init: Init) {
  const duoId = useRoom((s) => s.duoId), two = useRoom((s) => (s.lobby?.members.length ?? 0) > 1), auto = useSettings().voice.autoJoin;
  const initRef = useRef(init); initRef.current = init;
  useEffect(() => {
    joinNow = duoId ? () => void voice.join(duoId, (o) => initRef.current(o)) : null;
    if (!duoId) return;
    if (!two) { useVoice.setState({ status: "waiting", message: null }); return; }
    if (auto) joinNow?.(); else useVoice.setState({ status: "off" });
    return () => { joinNow = null; void voice.drop(); };
    // Changing the auto-join setting mid-call should not hang up.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [duoId, two]);
}
