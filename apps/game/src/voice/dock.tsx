import { useEffect, useState } from "react";
import { Platform, Pressable, View } from "react-native";
import { useRoom, meOf, partnerOf } from "../state/room";
import { useSession, useSettings } from "../state/session";
import { Icon } from "../ui/icons";
import { Btn, IconBtn, Meter, Note, Pick, Rise, Row, Sheet, Slider, T, Toggle } from "../ui/kit";
import { C, SEAT, useSkin } from "../ui/theme";
import { TOUCH, WEB } from "../lib/platform";
import { voice } from "./controller";
import { canPickOutput } from "./sink";
import { useVoice } from "./store";
import { joinVoice } from "./useVoiceHost";
import { spoken, words } from "../lib/words";

export const keyName = (code: string) => code.replace(/^Key/, "").replace(/^Digit/, "").replace(/([a-z])([A-Z])/g, "$1 $2");
/** Hold a key to speak, from any screen, as long as nobody is typing. */
export function useTalkKey() {
  const { voice: v } = useSettings();
  useEffect(() => {
    if (Platform.OS !== "web" || v.mode !== "ptt") return;
    const typing = () => { const a = document.activeElement as HTMLElement | null; return !!a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA" || a.isContentEditable); };
    const down = (e: KeyboardEvent) => { if (e.code === v.key && !e.repeat && !e.ctrlKey && !e.metaKey && !typing()) voice.hold(true); }, up = (e: KeyboardEvent) => { if (e.code === v.key) voice.hold(false); }, off = () => voice.hold(false);
    window.addEventListener("keydown", down); window.addEventListener("keyup", up); window.addEventListener("blur", off);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("blur", off); off(); };
  }, [v.mode, v.key]);
}
const STATUS = { off: "Voice is off", waiting: "Voice starts when your partner arrives", connecting: "Connecting voice", live: "Voice is on", reconnecting: "Finding your voices again", listening: "Listening only", unavailable: "Voice is not set up here", error: "Voice stopped" } as const;
const QUALITY = ["", "Very poor", "Poor", "Fair", "Good", "Very good"];

/** Small, always in reach, and the same on every screen: who can hear whom, right now. */
export function VoiceDock({ compact }: { compact?: boolean }) {
  const v = useVoice(), { voice: pref } = useSettings(), [open, setOpen] = useState(false), s = useSkin(), seat = useRoom((r) => r.seat), lobby = useRoom((r) => r.lobby), partner = partnerOf(lobby, seat);
  const on = v.status === "live" || v.status === "listening" || v.status === "reconnecting", ptt = pref.mode === "ptt", hot = on && !v.muted && v.mic !== "denied" && (!ptt || v.held);
  const state = !on ? STATUS[v.status] : v.status === "reconnecting" ? STATUS.reconnecting : v.muted ? "You are muted" : v.mic === "denied" ? "Microphone blocked" : v.mic === "none" ? "No microphone" : ptt ? (v.held ? "Speaking" : TOUCH ? "Hold to talk" : `Hold ${keyName(pref.key)} to talk`) : v.speaking ? "Speaking" : "Microphone on";
  const pState = !partner ? "" : !partner.voice.joined ? "not in voice" : partner.voice.deafened ? "can't hear you right now" : partner.voice.muted ? "muted" : v.partnerSpeaking ? "speaking" : "listening";
  return (
    <>
      <View testID="voice-dock" accessibilityLabel={[words(state), partner && words(`${partner.name} is ${pState}.`)].filter(Boolean).join(". ")} style={{ flexDirection: "row", alignItems: "center", gap: 6, padding: 5, borderRadius: 30, borderWidth: 1, borderColor: hot && v.speaking ? SEAT[seat] : s.line, backgroundColor: s.panel }}>
        {on ? <IconBtn testID="mute" icon={v.muted || v.mic === "denied" ? "micOff" : "mic"} label={v.muted ? "Unmute your microphone" : "Mute your microphone"} size={42} tone={v.muted ? C.coral : hot ? SEAT[seat] : undefined} on={hot} onPress={() => voice.mute()} /> : <IconBtn testID="join-voice" icon="mic" label={v.status === "off" || v.status === "error" ? "Join voice" : state} size={42} tone={C.dim} disabled={v.status === "connecting" || v.status === "waiting"} onPress={() => (v.status === "unavailable" ? setOpen(true) : joinVoice())} />}
        {on ? <Meter level={v.level} on={hot} tone={SEAT[seat]} /> : null}
        {!compact ? <Pressable accessibilityRole="button" accessibilityLabel={spoken("Voice settings")} onPress={() => setOpen(true)} style={{ paddingHorizontal: 4, maxWidth: 190, minHeight: 38, justifyContent: "center" }}>
          <T size={14} face="bold" numberOfLines={1}>{state}</T>{partner && on ? <Row gap={5}><T size={13} color={C.mute} numberOfLines={1}>{`${partner.name}: ${pState}`}</T><Meter level={v.partnerLevel} on={v.partnerSpeaking} tone={SEAT[partner.seat]} height={10} bars={4} /></Row> : null}
        </Pressable> : null}
        {on ? <IconBtn testID="deafen" icon={v.deafened ? "earOff" : "ear"} label={v.deafened ? "Hear your partner again" : "Stop hearing your partner"} size={38} bare tone={v.deafened ? C.coral : undefined} onPress={() => voice.deafen()} /> : null}
        <IconBtn testID="voice-settings" icon="gear" label="Voice settings" size={38} bare onPress={() => setOpen(true)} />
      </View>
      {v.needsTap ? <Rise style={{ position: "absolute", bottom: 60, left: 0 }}><Btn small kind="gold" icon="volume" title="Tap to hear your partner" onPress={() => void voice.tap()} /></Rise> : null}
      <Sheet open={open} onClose={() => setOpen(false)} title="Voice" testID="voice-sheet">
        <Row style={{ justifyContent: "space-between" }}><View style={{ flex: 1 }}><T face="bold" size={18}>{STATUS[v.status]}</T>{partner ? <T color={C.mute}>{`${partner.name} is ${pState}.`}</T> : null}</View>{v.quality ? <Row gap={6}><Icon name="signal" size={18} color={v.quality < 3 ? C.coral : C.leaf} /><T size={15}>{QUALITY[v.quality]}</T></Row> : null}</Row>
        {v.message ? <Note tone={v.status === "error" ? "bad" : "info"}>{v.message}</Note> : null}
        {v.mic === "denied" ? <Note tone="bad">{WEB ? "Your browser is blocking the microphone. Open the site settings beside the address bar, allow the microphone, then rejoin voice." : "The microphone is turned off for Tuntun in your phone's settings. Allow it there, then rejoin voice."}</Note> : null}
        <VoicePrefs />
        {on ? <Btn title="Leave voice" kind="danger" onPress={() => void voice.drop()} /> : v.status === "unavailable" || v.status === "waiting" ? null : <Btn title="Join voice" kind="gold" icon="mic" busy={v.status === "connecting"} onPress={() => joinVoice()} />}
        <T size={14.5} color={C.mute}>Only the two of you can join this call. Nothing is recorded. You can play without a microphone, using text, quick phrases and pings.</T>
      </Sheet>
    </>
  );
}
/** Shared by the voice sheet, the settings screen and the microphone test. */
export function VoicePrefs() {
  const { voice: p, audio } = useSettings(), set = useSession.getState().set, v = useVoice(), [binding, setBinding] = useState(false);
  useEffect(() => { if (!binding || !WEB) return; const f = (e: KeyboardEvent) => { e.preventDefault(); e.stopPropagation(); if (e.code !== "Escape") set("voice", { key: e.code }); setBinding(false); }; window.addEventListener("keydown", f, true); return () => window.removeEventListener("keydown", f, true); }, [binding, set]);
  return (
    <>
      <Pick label="How you talk" value={p.mode} onChange={(mode) => { set("voice", { mode }); voice.modeChanged(); }} options={[{ value: "open", label: "Open microphone" }, { value: "ptt", label: "Push to talk" }]} />
      {p.mode === "ptt" && WEB && !TOUCH ? <Row style={{ justifyContent: "space-between" }}><T size={16}>Push-to-talk key</T><Btn small title={binding ? "Press a key" : keyName(p.key)} onPress={() => setBinding(!binding)} /></Row> : null}
      <Slider label="Partner's voice" value={p.partnerVolume} onChange={(partnerVolume) => set("voice", { partnerVolume })} />
      <Slider label="All voices" value={audio.voice} onChange={(x) => set("audio", { voice: x })} />
      <Devices list={v.inputs} value={v.input} label="Microphone" onPick={(id) => void voice.useInput(id)} />
      {canPickOutput ? <Devices list={v.outputs} value={v.output} label="Speaker" onPick={(id) => void voice.useOutput(id)} /> : null}
      <Toggle label="Echo cancellation" value={p.echoCancellation} onChange={(echoCancellation) => set("voice", { echoCancellation })} help={v.status === "live" ? "Takes effect the next time you join voice." : undefined} />
      <Toggle label="Noise suppression" value={p.noiseSuppression} onChange={(noiseSuppression) => set("voice", { noiseSuppression })} />
      <Toggle label="Join voice by itself" value={p.autoJoin} onChange={(autoJoin) => set("voice", { autoJoin })} />
    </>
  );
}
export function Devices({ list, value, label, onPick }: { list: { id: string; label: string }[]; value: string | null; label: string; onPick(id: string): void }) {
  const s = useSkin(); if (list.length < 2) return null;
  return (
    <View style={{ gap: 6 }} accessibilityRole="radiogroup" accessibilityLabel={spoken(label)}><T size={16}>{label}</T>
      {list.map((d) => <Pressable key={d.id} accessibilityRole="radio" accessibilityState={{ checked: d.id === value }} accessibilityLabel={spoken(d.label)} onPress={() => onPick(d.id)} style={{ flexDirection: "row", gap: 10, alignItems: "center", minHeight: 42, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: d.id === value ? C.brass : s.line }}><Icon name={d.id === value ? "check" : "minus"} size={16} color={d.id === value ? C.brass : C.dim} /><T size={15.5} style={{ flex: 1 }} numberOfLines={1}>{d.label}</T></Pressable>)}
    </View>
  );
}
/** The big button for thumbs. */
export function TalkButton({ size = 74 }: { size?: number }) {
  const { voice: p } = useSettings(), v = useVoice(), seat = useRoom((r) => r.seat), s = useSkin();
  if (p.mode !== "ptt" || (v.status !== "live" && v.status !== "reconnecting") || v.muted) return null;
  return (
    <Pressable testID="talk" accessibilityRole="button" accessibilityLabel={spoken("Hold to talk")} onPressIn={() => voice.hold(true)} onPressOut={() => voice.hold(false)} style={{ width: size, height: size, borderRadius: size / 2, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: v.held ? SEAT[seat] : s.line, backgroundColor: v.held ? "rgba(217,164,65,0.35)" : s.panel }}>
      <Icon name="mic" size={26} color={v.held ? SEAT[seat] : C.text} /><T size={12} face="bold">{v.held ? "Speaking" : "Hold"}</T>
    </Pressable>
  );
}
void meOf;
