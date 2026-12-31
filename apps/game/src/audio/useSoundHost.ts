import { usePathname } from "expo-router";
import { useEffect } from "react";
import { AppState } from "react-native";
import { useRoom } from "../state/room";
import { useSettings } from "../state/session";
import { useVoice } from "../voice/store";
import { TRACK } from "./mix";
import { sound } from "./sound";

/** One place decides what is playing, from where the players are and how the story feels. */
export function useSoundHost() {
  const { audio } = useSettings(), path = usePathname(), view = useRoom((s) => s.view), result = useRoom((s) => s.result), talking = useVoice((v) => v.partnerSpeaking || v.speaking);
  const playing = path.startsWith("/play"), mood = view?.mood ?? "explore", scene = view?.cutscene ? view.cutscene.scene : view?.stage?.scene, chapter = view?.chapter;
  useEffect(() => sound.volumes({ music: audio.music, effects: audio.effects, ambient: audio.ambient }), [audio.music, audio.effects, audio.ambient]);
  useEffect(() => sound.duck(talking), [talking]);
  useEffect(() => { if (playing && result) sound.scene("theme", "victory", "map"); else if (playing && chapter) sound.scene(TRACK[chapter] ?? "theme", mood, scene ?? null); else sound.scene("theme", "menu", path.startsWith("/map") ? "map" : "title"); }, [playing, chapter, mood, scene, result, path]);
  useEffect(() => { const s = AppState.addEventListener("change", (a) => sound.sleep(a === "background")); return () => s.remove(); }, []);
}
