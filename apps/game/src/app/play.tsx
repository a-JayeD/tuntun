import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import { useSharedValue } from "react-native-reanimated";
import { Complete } from "../game/Complete";
import { Cutscene } from "../game/Cutscene";
import { WorldView } from "../game/WorldView";
import { Bubbles, Hud } from "../game/hud";
import { closePanel, freshHud, useHud } from "../game/live";
import { Checkpoint, Intro, Menu, NoWorld, Paused } from "../game/overlays";
import { useKeys } from "../game/useKeys";
import { room, useRoom } from "../state/room";
import { useTogether } from "../state/together";
import { Btn, T } from "../ui/kit";
import { C } from "../ui/theme";

export default function Play() {
  // Keep the screen on during the story. Browsers may refuse, or take a moment, and neither matters to the game.
  useEffect(() => { const on = activateKeepAwakeAsync("story").catch(() => {}); return () => { void on.then(() => deactivateKeepAwake("story")).catch(() => {}); }; }, []);
  const go = useRouter(), view = useRoom((s) => s.view), phase = useRoom((s) => s.lobby?.phase), result = useRoom((s) => s.result), problem = useRoom((s) => s.problem), spots = useSharedValue<number[]>([]), [introFor, setIntroFor] = useState<number | null>(null), [menu, setMenu] = useState(false), [failed, setFailed] = useState(false);
  const stage = view?.stage?.id, scene = view?.pos[view.seat].scene;
  const [stranded, setStranded] = useState<string | null>(null);
  useEffect(() => { freshHud(); }, []);
  // A refreshed page or a reopened app starts here with nothing: find the journey again and step back into its room.
  useEffect(() => { if (useTogether.getState().active) return; useTogether.getState().load().then(() => { if (!useTogether.getState().active) setStranded("There is no story open. Choose one on the map."); }, (e: Error) => setStranded(e.message)); }, []);
  useEffect(() => { useHud.setState({ panel: null, focus: null, linger: null }); }, [stage, scene]);
  const openMenu = useCallback(() => { setMenu(true); room.pause(true); }, []), closeMenu = useCallback(() => { setMenu(false); room.pause(false); }, []);
  const escape = useCallback(() => { if (useHud.getState().gestures) return useHud.setState({ gestures: false }); if (useHud.getState().panel) return closePanel(); if (useRoom.getState().result) return; openMenu(); }, [openMenu]);
  useKeys(escape);
  if (result) return <Complete />;
  if (!view) return <View style={{ flex: 1, backgroundColor: C.deep, alignItems: "center", justifyContent: "center", gap: 14, padding: 24 }}><T size={18} center>{problem ?? stranded ?? "Opening the story"}</T>{problem || stranded || phase === undefined ? <Btn title="Back to the map" onPress={() => go.replace("/map")} /> : null}</View>;
  return (
    <View style={{ flex: 1, backgroundColor: C.deep, overflow: "hidden" }} testID="play">
      {failed ? <NoWorld /> : <WorldView spots={spots} onFail={() => setFailed(true)} />}
      {view.cutscene ? <Cutscene onMenu={openMenu} /> : null}
      {view.stage ? <Hud onMenu={openMenu} /> : null}
      <Bubbles spots={spots} />
      <Checkpoint />
      {introFor !== view.chapter ? <Intro onDone={() => setIntroFor(view.chapter)} /> : null}
      <Paused onMenu={() => setMenu(true)} />
      <Menu open={menu} onClose={closeMenu} />
    </View>
  );
}
