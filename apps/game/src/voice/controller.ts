import type RTKClient from "@cloudflare/realtimekit";
import type { RTKClientOptions, RTKParticipant } from "@cloudflare/realtimekit";
import { ApiFail, api } from "../lib/api";
import { room, useRoom } from "../state/room";
import { useSession } from "../state/session";
import { type Sink, createSink } from "./sink";
import { useVoice } from "./store";

/**
 * Real voice between the two players, over Cloudflare RealtimeKit's core SDK.
 * The Worker decides who may join; audio goes straight to RealtimeKit and never touches the game's own socket.
 */
export type Init = (o: RTKClientOptions) => Promise<RTKClient | undefined>;
const set = useVoice.setState, get = useVoice.getState;
let meeting: RTKClient | null = null, sink: Sink | null = null, meterTimer: ReturnType<typeof setInterval> | undefined, retryTimer: ReturnType<typeof setTimeout> | undefined;
let generation = 0, attempt = 0, speakUntil = 0, partnerUntil = 0, floor = 0.02;

const wants = () => { const { muted, held } = get(), v = useSession.getState().settings.voice; return !muted && (v.mode === "open" || held); };
/** Push-to-talk keeps the microphone open but sends silence, so the first syllable is never lost. Mute really stops it. */
async function applyMic() {
  const m = meeting; if (!m) return;
  try {
    if (get().muted) { if (m.self.audioEnabled) await m.self.disableAudio(); }
    else {
      if (!m.self.audioEnabled) await m.self.enableAudio();
      if (m.self.audioTrack) m.self.audioTrack.enabled = wants();
    }
  } catch { set({ mic: "denied", status: "listening", message: "Your microphone is not available. You can still hear your partner." }); }
}
function applyVolume() { const { audio, voice } = useSession.getState().settings; sink?.volume(get().deafened ? 0 : audio.voice * voice.partnerVolume); }
const presence = () => { const s = get(); room.voice({ joined: s.status === "live" || s.status === "listening" || s.status === "reconnecting", muted: s.muted || s.mic !== "granted", deafened: s.deafened }); };

async function devices(m: RTKClient) {
  const list = (xs: MediaDeviceInfo[]) => xs.filter((d) => d.deviceId).map((d, i) => ({ id: d.deviceId, label: d.label || `Device ${i + 1}` }));
  const [i, o] = await Promise.all([m.self.getAudioDevices().catch(() => []), m.self.getSpeakerDevices().catch(() => [])]);
  const cur = m.self.getCurrentDevices?.();
  set({ inputs: list(i), outputs: list(o), input: cur?.audio?.deviceId ?? get().input, output: cur?.speaker?.deviceId ?? get().output });
}
const partner = (m: RTKClient): RTKParticipant | undefined => m.participants.joined.toArray()[0];
function hearPartner(m: RTKClient) { const p = partner(m); sink?.track(p?.audioEnabled ? p.audioTrack : null); set({ partnerHere: !!p, partnerMuted: !!p && !p.audioEnabled, ...(p ? {} : { partnerSpeaking: false, partnerLevel: 0 }) }); }

function wire(m: RTKClient, mine: number, again: () => void) {
  const live = () => mine === generation;
  m.self.on("audioUpdate", ({ audioEnabled, audioTrack }) => { if (!live()) return; sink?.mine(audioEnabled ? audioTrack : null); if (audioEnabled && audioTrack) audioTrack.enabled = wants(); if (audioEnabled) set({ mic: "granted", status: "live", message: null }); presence(); });
  m.self.on("mediaPermissionUpdate", ({ message, kind }) => { if (!live() || kind !== "audio") return; const s = String(message); if (s === "ACCEPTED") set({ mic: "granted" }); else if (s === "DENIED" || s === "SYSTEM_DENIED") set({ mic: "denied", status: "listening", message: "Microphone access is off. You can still hear your partner and use text." }); else if (s === "NO_DEVICES_AVAILABLE") set({ mic: "none", status: "listening", message: "No microphone found. You can still hear your partner and use text." }); presence(); });
  m.self.on("deviceListUpdate", () => { if (live()) void devices(m); });
  m.self.on("deviceUpdate", ({ device }) => { if (live() && device.kind === "audioinput") set({ input: device.deviceId }); });
  m.self.on("autoplayError", () => { if (live()) set({ needsTap: true }); });
  m.self.on("mediaScoreUpdate", ({ kind, score }) => { if (live() && kind === "audio") set({ quality: Math.max(1, Math.min(5, Math.round(score / 2))) }); });
  m.self.on("roomJoined", ({ reconnected }) => { if (!live()) return; set({ status: get().mic === "denied" || get().mic === "none" ? "listening" : "live", message: null }); if (reconnected) void applyMic(); presence(); });
  m.self.on("roomLeft", ({ state }) => { if (!live()) return; if (state === "left") return; set({ status: "reconnecting", partnerHere: false, partnerSpeaking: false }); presence(); if (state !== "kicked" && state !== "rejected" && state !== "ended") again(); else set({ status: "error", message: "Voice was closed. Tap to join again." }); });
  m.meta.on("socketConnectionUpdate", ({ state }) => { if (!live()) return; if (state === "reconnecting" || state === "disconnected") set({ status: "reconnecting" }); else if (state === "connected" && get().status === "reconnecting") set({ status: get().mic === "granted" ? "live" : "listening" }); else if (state === "failed") again(); });
  m.participants.joined.on("participantJoined", () => { if (live()) hearPartner(m); });
  m.participants.joined.on("participantLeft", () => { if (live()) hearPartner(m); });
  m.participants.joined.on("audioUpdate", () => { if (live()) hearPartner(m); });
  // Where the browser cannot measure levels itself, the service tells us who is talking.
  m.participants.on("activeSpeaker", ({ peerId }) => { if (!live() || sink?.levels()) return; if (peerId === m.self.id) speakUntil = Date.now() + 900; else partnerUntil = Date.now() + 900; });
}
function meter() {
  const l = sink?.levels(), now = Date.now();
  if (l) {
    // Follow the background noise slowly, and call it speech when a voice rises well above it.
    if (l.me < floor * 2.2) floor += (l.me - floor) * 0.03;
    const gate = Math.max(0.03, floor * 2.6);
    if (l.me > gate && wants()) speakUntil = now + 320;
    if (l.partner > 0.025) partnerUntil = now + 320;
  }
  const s = get(), level = l ? Math.round((wants() ? l.me : 0) * 20) / 20 : now < speakUntil ? 0.6 : 0, partnerLevel = l ? Math.round(l.partner * 20) / 20 : now < partnerUntil ? 0.6 : 0;
  const speaking = now < speakUntil, partnerSpeaking = now < partnerUntil && s.partnerHere;
  if (s.level !== level || s.partnerLevel !== partnerLevel || s.speaking !== speaking || s.partnerSpeaking !== partnerSpeaking) set({ level, partnerLevel, speaking, partnerSpeaking });
}

export const voice = {
  async join(duoId: string, init: Init) {
    const mine = ++generation; clearTimeout(retryTimer);
    set({ status: attempt ? "reconnecting" : "connecting", message: null });
    const again = () => { if (mine !== generation) return; attempt++; if (attempt > 8) return set({ status: "error", message: "Voice keeps dropping. The game carries on; tap to try again." }); clearTimeout(retryTimer); retryTimer = setTimeout(() => void voice.join(duoId, init), Math.min(20_000, 1500 * 2 ** (attempt - 1))); };
    try {
      const grant = await api.voice(duoId);
      if (mine !== generation) return;
      await voice.drop(false);
      const { voice: v } = useSession.getState().settings;
      const m = await init({ authToken: grant.authToken, defaults: { audio: !get().muted, video: false, mediaConfiguration: { audio: { echoCancellation: v.echoCancellation, noiseSupression: v.noiseSuppression, autoGainControl: true } } }, onError: (e) => console.warn("voice", (e as { code?: string })?.code ?? "") });
      if (!m) throw new Error("init");
      if (mine !== generation) { void m.leave().catch(() => {}); return; }
      meeting = m; sink = createSink(); applyVolume(); wire(m, mine, again);
      await m.join();
      if (mine !== generation) return;
      attempt = 0;
      const p = m.self.mediaPermissions?.audio; if (m.self.audioEnabled || p === "ACCEPTED") set({ mic: "granted" }); else if (p === "DENIED" || p === "SYSTEM_DENIED") set({ mic: "denied" });
      set({ status: get().mic === "denied" ? "listening" : "live" });
      sink.mine(m.self.audioEnabled ? m.self.audioTrack : null); hearPartner(m); await applyMic(); void devices(m); presence();
      if (!(await sink.resume())) set({ needsTap: true });
      clearInterval(meterTimer); meterTimer = setInterval(meter, 66);
    } catch (e) {
      if (mine !== generation) return;
      if (e instanceof ApiFail && e.code === "VOICE_OFF") return set({ status: "unavailable", message: e.message });
      if (e instanceof ApiFail && e.code === "NEED_PARTNER") return set({ status: "waiting", message: e.message });
      again();
    }
  },
  /** Leaves the call. The game does not notice. */
  async drop(end = true) {
    clearInterval(meterTimer);
    const m = meeting; meeting = null; sink?.free(); sink = null;
    if (end) { generation++; clearTimeout(retryTimer); attempt = 0; set({ status: "off", message: null, partnerHere: false, partnerSpeaking: false, speaking: false, level: 0, partnerLevel: 0, quality: null }); presence(); }
    if (m) await m.leave().catch(() => {});
  },
  mute(on = !get().muted) { set({ muted: on }); void applyMic(); presence(); },
  deafen(on = !get().deafened) { set({ deafened: on }); applyVolume(); presence(); },
  hold(on: boolean) { if (get().held === on) return; if (on) { set({ held: true }); void applyMic(); } else setTimeout(() => { set({ held: false }); void applyMic(); }, 220); },
  volumeChanged: applyVolume,
  modeChanged: () => void applyMic(),
  async tap() { if (sink && (await sink.resume())) set({ needsTap: false }); },
  async useInput(id: string) { const m = meeting; set({ input: id }); if (!m) return; const d = (await m.self.getAudioDevices()).find((x) => x.deviceId === id); if (d) await m.self.setDevice(d); },
  async useOutput(id: string) { set({ output: id }); await sink?.output(id); },
  connected: () => !!meeting,
};
useSession.subscribe((s, p) => { if (s.settings.voice !== p.settings.voice || s.settings.audio !== p.settings.audio) { applyVolume(); if (s.settings.voice.mode !== p.settings.voice.mode) void applyMic(); } });
if (process.env.EXPO_PUBLIC_TEST === "1") Object.assign(globalThis, { __voice: useVoice, __room: useRoom, __settings: (g: "voice", p: object) => useSession.getState().set(g, p) });
