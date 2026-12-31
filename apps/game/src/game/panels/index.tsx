import type { Role } from "@tuntun/engine";
import { type ComponentType, useEffect } from "react";
import { ScrollView, View } from "react-native";
import { useRoom } from "../../state/room";
import { IconBtn, Panel, Rise, Row, Title } from "../../ui/kit";
import { useSpace } from "../../ui/theme";
import { keepToastsClear } from "../../ui/toasts";
import { words } from "../../lib/words";
import { closePanel, named, speaker, useHud } from "../live";
import { cap } from "./parts";
import * as One from "./ch1";
import * as Two from "./ch2";
import * as Three from "./ch3";
import * as Four from "./ch4";
import * as Five from "./ch5";
import * as S1 from "./story1";
import * as S2 from "./story2";
import type { PanelProps } from "./parts";

type P = ComponentType<PanelProps>;
/** One entry per mechanic: a close-up for each role, and a strip that is always on screen. A new mechanic needs one line here. */
const PANELS: Record<string, { A?: P; B?: P; strip?: P }> = {
  chime: { A: One.ChimeA, B: One.ChimeB }, flood: { A: One.FloodA, strip: One.FloodStrip }, fuses: { A: One.FusesA, B: One.FusesB }, glyphs: { A: One.GlyphsA, B: One.GlyphsB }, lens: { A: One.LensA, B: One.LensB }, beacon: { A: One.BeaconA, B: One.BeaconB },
  camp: { B: Two.CampB, strip: Two.CampStrip }, ravine: { A: Two.Ravine, B: Two.Ravine }, cave: { A: Two.CaveA, B: Two.CaveB }, radio: { A: Two.RadioA, B: Two.RadioB }, tower: { A: Two.TowerA, B: Two.TowerB },
  market: { A: Three.MarketA, B: Three.MarketB }, service: { A: Three.KitchenA, B: Three.KitchenB, strip: Three.ServiceStrip }, goat: { strip: Three.GoatStrip }, torn: { A: Three.Torn, B: Three.Torn }, twotone: { A: Three.TwoTone, B: Three.TwoTone },
  evidence: { A: Four.EvidenceA, B: Four.EvidenceB }, contradict: { A: Four.WitnessA, B: Four.WitnessB }, timeline: { A: Four.Timeline, B: Four.Timeline }, reel: { A: Four.ReelA, B: Four.ReelB }, theory: { A: Four.Theory, B: Four.Theory }, clockwork: { A: Four.Clockwork, B: Four.Clockwork },
  checkin: { A: Five.CheckinA, B: Five.CheckinB }, thennow: { A: Five.ThenNow, B: Five.ThenNow }, lift: { A: Five.LiftA, B: Five.LiftB }, waltz: { A: Five.Waltz, B: Five.Waltz }, letters: { A: Five.LettersA, B: Five.LettersB }, heart: { A: Five.Heart, B: Five.Heart },
  launch: { A: S1.LaunchA, B: S1.LaunchB }, pilot: { A: S1.PilotA, B: S1.PilotB }, juggle: { A: S1.Juggle, B: S1.Juggle }, signal: { A: S1.SignalA, B: S1.SignalB }, stack: { A: S1.StackA, B: S1.StackB }, sneak: { A: S1.SneakA, B: S1.SneakB }, bloom: { A: S1.Bloom, B: S1.Bloom }, blueprint: { A: S1.BlueprintA, B: S1.BlueprintB }, echo: { A: S1.EchoA, B: S1.EchoB },
  rails: { A: S2.RailsA, B: S2.RailsB }, match: { A: S2.Match, B: S2.Match }, mosaic: { A: S2.MosaicA, B: S2.MosaicB }, untangle: { A: S2.UntangleA, B: S2.UntangleB }, brew: { A: S2.BrewA, B: S2.BrewB }, level: { A: S2.LevelA, B: S2.LevelB }, forks: { A: S2.ForksA, B: S2.ForksB }, labyrinth: { A: S2.LabyrinthA, B: S2.LabyrinthB }, defend: { A: S2.DefendA, B: S2.DefendB }, photo: { A: S2.PhotoA, B: S2.PhotoB }, recall: { A: S2.Recall, B: S2.Recall },
};
export const hasPanel = (kind: string, role: Role) => !!PANELS[kind]?.[role];
/** Where a stage pins the player in place, its controls stay up whether or not anything was opened. */
export function usePanelOpen() { const open = useHud((h) => !!h.panel), st = useRoom((s) => s.view?.stage), role = useRoom((s) => s.view?.role ?? "A"); return !!st && !st.solved && hasPanel(st.kind, role) && (open || !!(st.view as { lockMove?: boolean }).lockMove); }

type Stage = NonNullable<NonNullable<ReturnType<typeof useRoom.getState>["view"]>["stage"]>;
/** The words of this chapter for things that appear in several. */
const wear = (st: Stage, chapter: number) => ({ t: (k: string, usual: string) => (k === "skin" ? st.terms.skin ?? usual : words(st.terms[k] ?? usual)), brief: chapter > 5 ? named(st.objective) : undefined });
/** How much of a wide screen the close-up takes. */
export const panelWidth = (w: number) => Math.min(540, w * 0.47);

export function PanelHost() {
  const view = useRoom((s) => s.view)!, st = view.stage!, prop = useHud((h) => h.panel), on = usePanelOpen(), sp = useSpace(), pinned = !!(st.view as { lockMove?: boolean }).lockMove, Body = PANELS[st.kind]?.[view.role];
  const side = sp.w > sp.h, clear = on && side ? panelWidth(sp.w) + 10 : 0;
  useEffect(() => { keepToastsClear(clear); return () => keepToastsClear(0); }, [clear]);
  if (!on || !Body) return null;
  const mate = speaker(view.role === "A" ? "B" : "A").name;
  return (
    <View pointerEvents="box-none" style={side ? { position: "absolute", right: 10, top: sp.short ? 56 : 68, bottom: 10, width: panelWidth(sp.w), justifyContent: "center" } : { position: "absolute", left: 0, right: 0, bottom: 0, height: sp.h * 0.56, justifyContent: "flex-end" }}>
      <Rise key={`${st.id}-${prop?.id ?? ""}`} from={side ? 10 : 40} style={{ maxHeight: "100%" }}><Panel pad={0} testID="puzzle" style={[{ maxHeight: "100%", overflow: "hidden" }, side ? null : { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }]}>
        <Row style={{ justifyContent: "space-between", paddingLeft: 18, paddingRight: 8, paddingTop: 8 }}><Title size={21} style={{ flexShrink: 1 }}>{cap(prop?.label ?? st.title)}</Title>{pinned ? null : <IconBtn icon="close" label="Step back" size={42} bare onPress={closePanel} testID="close-panel" />}</Row>
        <ScrollView contentContainerStyle={{ padding: 18, paddingTop: 6, gap: 14 }} keyboardShouldPersistTaps="handled"><Body v={st.view} role={view.role} prop={prop} mate={mate} {...wear(st, view.chapter)} /></ScrollView>
      </Panel></Rise>
    </View>
  );
}
export function StripHost() {
  const view = useRoom((s) => s.view)!, st = view.stage!, Strip = PANELS[st.kind]?.strip;
  return Strip && !st.solved ? <View pointerEvents="none"><Strip v={st.view} role={view.role} prop={null} mate={speaker(view.role === "A" ? "B" : "A").name} {...wear(st, view.chapter)} /></View> : null;
}
