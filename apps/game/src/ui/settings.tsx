import { useState } from "react";
import { View } from "react-native";
import { sound } from "../audio/sound";
import { TOUCH } from "../lib/platform";
import { useSession, useSettings } from "../state/session";
import { VoicePrefs } from "../voice/dock";
import { Pick, Row, Slider, T, Toggle } from "./kit";

export type Tab = "sound" | "voice" | "picture" | "controls" | "reading";
/** The same settings on their own page and inside the pause menu. */
export function SettingsBody({ start = "sound" }: { start?: Tab }) {
  const s = useSettings(), set = useSession((x) => x.set), [tab, setTab] = useState<Tab>(start);
  return (
    <View style={{ gap: 18 }}>
      <Pick<Tab> label="" small value={tab} onChange={setTab} options={[{ value: "sound", label: "Sound" }, { value: "voice", label: "Voice" }, { value: "picture", label: "Picture" }, { value: "controls", label: "Controls" }, { value: "reading", label: "Reading" }]} />
      {tab === "sound" ? <>
        <Slider label="Music" value={s.audio.music} onChange={(music) => set("audio", { music })} />
        <Slider label="Effects" value={s.audio.effects} onChange={(effects) => { set("audio", { effects }); sound.play("chirp-hi"); }} />
        <Slider label="Voices" value={s.audio.voice} onChange={(voice) => set("audio", { voice })} />
        <Slider label="Surroundings" value={s.audio.ambient} onChange={(ambient) => set("audio", { ambient })} />
        <T size={15}>Music and surroundings step back whenever either of you is talking.</T>
      </> : null}
      {tab === "voice" ? <VoicePrefs /> : null}
      {tab === "picture" ? <>
        <Pick label="Detail" value={s.graphics.quality} onChange={(quality) => set("graphics", { quality })} options={[{ value: "auto", label: "Auto" }, { value: "low", label: "Low" }, { value: "medium", label: "Medium" }, { value: "high", label: "High" }]} />
        <T size={15}>Auto chooses for this device, and lowers sharpness before it lets the picture stutter.</T>
        <Toggle label="Camera shake" value={s.graphics.shake} onChange={(shake) => set("graphics", { shake })} />
        <Toggle label="Motion blur" value={s.graphics.blur !== false} onChange={(blur) => set("graphics", { blur })} />
      </> : null}
      {tab === "controls" ? <>
        {TOUCH ? <><Pick label="Joystick side" value={s.controls.stick} onChange={(stick) => set("controls", { stick })} options={[{ value: "left", label: "Left thumb" }, { value: "right", label: "Right thumb" }]} />
          <Slider label="Joystick size" value={s.controls.stickSize} min={0.7} max={1.4} step={0.05} onChange={(stickSize) => set("controls", { stickSize })} />
          <Toggle label="Vibration" value={s.controls.haptics} onChange={(haptics) => set("controls", { haptics })} /></>
          : <View style={{ gap: 9 }}>{KEYS.map(([k, v]) => <Row key={k} gap={14}><T face="bold" size={15.5} style={{ width: 150 }}>{k}</T><T size={16} style={{ flex: 1 }}>{v}</T></Row>)}</View>}
        <Toggle label="Tap the ground to walk there" value={s.controls.tapToWalk} onChange={(tapToWalk) => set("controls", { tapToWalk })} />
      </> : null}
      {tab === "reading" ? <>
        <Toggle label="In Bangla" help="Every button, instruction and hint, and what the two of you say. The storyteller and the people you meet speak English. Your partner chooses for themselves." value={s.access.bangla} onChange={(bangla) => set("access", { bangla })} />
        <Slider label="Text size" value={s.access.textScale} min={0.85} max={1.5} step={0.05} onChange={(textScale) => set("access", { textScale })} />
        <Pick label="Dialogue speed" value={s.access.textSpeed} onChange={(textSpeed) => set("access", { textSpeed })} options={[{ value: 0.6, label: "Slow" }, { value: 1, label: "Normal" }, { value: 1.6, label: "Fast" }, { value: 3, label: "At once" }]} />
        <Toggle label="Plainer letters" help="Swaps decorative typefaces for a clear one." value={s.access.dyslexic} onChange={(dyslexic) => set("access", { dyslexic })} />
        <Toggle label="High contrast" value={s.access.highContrast} onChange={(highContrast) => set("access", { highContrast })} />
        <Toggle label="Less movement" help="Stops camera drift, shaking and pulsing." value={s.access.reduceMotion} onChange={(reduceMotion) => set("access", { reduceMotion })} />
        <Toggle label="Captions for sounds" help="Describes important sounds in words." value={s.access.subtitles} onChange={(subtitles) => set("access", { subtitles })} />
      </> : null}
    </View>
  );
}
const KEYS: [string, string][] = [["W A S D or arrows", "Walk. Hold Shift to go gently"], ["E or Enter", "Use what is in front of you"], ["Mouse drag, wheel", "Look around, move closer"], ["Click", "Walk to a place, or use something"], ["Right click", "Point something out to your partner"], ["H", "Ask Tuntun for a hint"], ["J, I, T", "Journal, bag, text chat"], ["1 to 6", "Gestures"], ["Escape", "Close a panel, or pause"]];
