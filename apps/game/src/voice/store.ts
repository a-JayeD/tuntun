import { create } from "zustand";

export type VoiceStatus = "off" | "waiting" | "connecting" | "live" | "reconnecting" | "listening" | "unavailable" | "error";
export interface Device { id: string; label: string }
export interface VoiceState {
  /** `listening`: connected and hearing the partner, but without a usable microphone. */
  status: VoiceStatus; message: string | null;
  mic: "unknown" | "granted" | "denied" | "none";
  muted: boolean; deafened: boolean;
  /** Push-to-talk is being held. */
  held: boolean;
  /** 0..1, for meters. */
  level: number; speaking: boolean;
  partnerHere: boolean; partnerLevel: number; partnerSpeaking: boolean; partnerMuted: boolean;
  /** 1 (bad) to 5 (good); null while unknown. */
  quality: number | null;
  inputs: Device[]; outputs: Device[]; input: string | null; output: string | null;
  /** The browser is waiting for a tap before it lets sound out. */
  needsTap: boolean;
}
export const useVoice = create<VoiceState>(() => ({
  status: "off", message: null, mic: "unknown", muted: false, deafened: false, held: false, level: 0, speaking: false,
  partnerHere: false, partnerLevel: 0, partnerSpeaking: false, partnerMuted: false, quality: null, inputs: [], outputs: [], input: null, output: null, needsTap: false,
}));
