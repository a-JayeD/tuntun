import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { WEB } from "../lib/platform";
import { useSession, useSettings } from "../state/session";
import { Icon } from "../ui/icons";
import { Btn, Note, Page, Panel, Pick, Row, Slider, T, Title, Toggle } from "../ui/kit";
import { C } from "../ui/theme";
import { Devices, keyName } from "../voice/dock";
import { type MicTest, listDevices, micPermission, startMicTest } from "../voice/mictest";
import type { Device } from "../voice/store";
import { spoken } from "../lib/words";

type State = "idle" | "asking" | "on" | "denied" | "none" | "failed";
/** Check the microphone alone, before anybody else is listening. */
export default function VoiceTest() {
  const go = useRouter(), { voice: v, audio } = useSettings(), set = useSession((s) => s.set), test = useRef<MicTest | null>(null), [state, setState] = useState<State>("idle"), [level, setLevel] = useState(0), [peak, setPeak] = useState(0), [playing, setPlaying] = useState(false), [inputs, setInputs] = useState<Device[]>([]), [input, setInput] = useState<string | null>(null);
  useEffect(() => { void micPermission().then((p) => { if (p === "denied") setState("denied"); }); return () => test.current?.stop(); }, []);
  const start = async (id = input) => {
    test.current?.stop(); test.current = null; setState("asking"); setPeak(0);
    try { test.current = await startMicTest({ input: id, echoCancellation: v.echoCancellation, noiseSuppression: v.noiseSuppression, onLevel: (l) => { setLevel(l); setPeak((p) => Math.max(p * 0.995, l)); } }); setState("on"); const d = await listDevices(); setInputs(d.inputs); }
    catch (e) { const n = (e as Error).name; setState(n === "NotAllowedError" || n === "SecurityError" ? "denied" : n === "NotFoundError" ? "none" : "failed"); }
  };
  const heard = peak > 0.12;
  return (
    <Page title="Microphone test" onBack={() => (go.canGoBack() ? go.back() : go.replace("/map"))} width={560} testID="voice-test">
      <Panel style={{ gap: 16 }}>
        <Row gap={14}><View style={{ width: 62, height: 62, borderRadius: 31, alignItems: "center", justifyContent: "center", backgroundColor: state === "on" ? "rgba(217,164,65,0.2)" : "#15293a" }}><Icon name={state === "denied" || state === "none" ? "micOff" : "mic"} size={30} color={state === "on" ? C.lamp : C.mute} /></View>
          <View style={{ flex: 1 }}><Title size={22}>{state === "on" ? heard ? "We can hear you" : "Say something" : state === "denied" ? "The microphone is blocked" : state === "none" ? "No microphone found" : state === "failed" ? "The microphone would not start" : "Is your microphone working?"}</Title>
            <T color={C.mute}>{state === "denied" ? WEB ? "Allow the microphone for this page in your browser's site settings, then try again." : "Turn on the microphone for Tuntun in your phone's settings, then try again." : state === "none" ? "Plug one in and try again. You can also play using text." : state === "failed" ? "Another app may be using it. Close that app and try again." : "Nothing you say here leaves this device."}</T></View></Row>
        <View accessibilityLabel={spoken(`Input level ${Math.round(level * 100)} percent`)} style={{ height: 16, borderRadius: 8, backgroundColor: "#0a1722", overflow: "hidden" }}><View style={{ height: "100%", width: `${Math.round(level * 100)}%`, borderRadius: 8, backgroundColor: level > 0.92 ? C.coral : C.brass }} /></View>
        <Row gap={8} wrap>
          <Btn kind={state === "on" ? "line" : "gold"} title={state === "on" ? "Stop" : "Test microphone"} busy={state === "asking"} onPress={() => { if (state === "on") { test.current?.stop(); test.current = null; setState("idle"); setLevel(0); } else void start(); }} testID="start-test" />
          {state === "on" ? <Btn icon="play" title={playing ? "Listening for three seconds" : "Record and play back"} disabled={playing} onPress={() => { setPlaying(true); void test.current?.replay().catch(() => {}).finally(() => setPlaying(false)); }} /> : null}
        </Row>
        <Devices list={inputs} value={input ?? inputs[0]?.id ?? null} label="Microphone" onPick={(id) => { setInput(id); void start(id); }} />
      </Panel>
      <Panel style={{ gap: 14 }}>
        <Pick label="How you talk" value={v.mode} onChange={(mode) => set("voice", { mode })} options={[{ value: "open", label: "Open microphone" }, { value: "ptt", label: "Push to talk" }]} />
        {v.mode === "ptt" ? <T size={15} color={C.mute}>{WEB ? `Hold ${keyName(v.key)} to talk, or the on-screen button on a touch screen.` : "Hold the microphone button to talk."}</T> : null}
        <Toggle label="Echo cancellation" value={v.echoCancellation} onChange={(echoCancellation) => set("voice", { echoCancellation })} />
        <Toggle label="Noise suppression" value={v.noiseSuppression} onChange={(noiseSuppression) => set("voice", { noiseSuppression })} />
        <Slider label="Voice volume" value={audio.voice} onChange={(x) => set("audio", { voice: x })} />
      </Panel>
      <Note>Headphones help a lot when you are in the same room, or using open microphones.</Note>
    </Page>
  );
}
