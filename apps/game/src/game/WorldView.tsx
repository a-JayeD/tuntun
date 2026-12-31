import { useIsFocused } from "expo-router";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import type { SharedValue } from "react-native-reanimated";
import type { WebGLRenderer } from "three";
import { sound } from "../audio/sound";
import { buzz } from "../lib/haptics";
import { partnerOf, room, roomBus, useRoom } from "../state/room";
import { useSession, useSettings } from "../state/session";
import { useSpace } from "../ui/theme";
import { toast } from "../ui/toasts";
import { Canvas3D } from "../world/Canvas3D";
import type { Quality } from "../world/materials";
import { World } from "../world/world";
import { QUICK_PHRASES } from "@tuntun/content";
import { CAPTIONS, QUIET_REFUSALS, REFUSED, caption, closePanel, letGo, live, named, say, operate, useHud } from "./live";

const make = (gl: WebGLRenderer, q: Quality) => new World(gl, q);
const mateName = () => { const r = useRoom.getState(); return partnerOf(r.lobby, r.seat)?.name ?? "Your partner"; };
/** The world, its input, and everything the server says happened in it. `spots` carries bubble positions to the UI thread. */
export function WorldView({ spots, onFail }: { spots: SharedValue<number[]>; onFail(): void }) {
  const { graphics, controls, access } = useSettings(), sp = useSpace(), box = useRef({ w: 1, h: 1 }), panel = useHud((h) => !!h.panel);
  const view = useRoom((s) => s.view), lobby = useRoom((s) => s.lobby), paused = useRoom((s) => s.paused), front = useIsFocused();
  const feed = useCallback(() => {
    const w = live.world, s = useRoom.getState(); if (!w || !s.view || !s.lobby) return;
    const of = (k: "p1" | "p2") => { const m = s.lobby!.members.find((x) => x.seat === k)!; return { look: m.look, name: m.name }; };
    if (s.lobby.members.length === 2) w.setPlayers({ p1: of("p1"), p2: of("p2") });
    w.sync(s.view);
  }, []);
  useEffect(feed, [view, lobby, feed]);
  useEffect(() => { const w = live.world; if (!w) return; w.prefs = { reduceMotion: access.reduceMotion, shake: graphics.shake, blur: graphics.blur !== false }; w.frozen = paused; w.inset = panel ? (sp.w > sp.h ? { x: Math.min(560, sp.w * 0.48) / sp.w, y: 0 } : { x: 0, y: 0.52 }) : { x: 0, y: 0 }; });
  const ready = useCallback((w: World) => {
    live.world = w;
    w.hooks = {
      moved: (p) => { room.moved(p); if (p.anim !== "idle") letGo(); },
      focus: (p) => { useHud.setState({ focus: p }); const open = useHud.getState().panel; if (open && (!p || (p.id !== open.id && p.opens)) && !(useRoom.getState().view?.stage?.view as { lockMove?: boolean } | undefined)?.lockMove) useHud.setState({ panel: p?.opens ? p : null }); },
      arrive: (p) => operate(p),
      step: (run) => sound.play(run ? "step-run" : "step", { vol: 0.5, rate: 0.94 + Math.random() * 0.12 }),
    };
    if (__DEV__ || process.env.EXPO_PUBLIC_TEST === "1") Object.assign(globalThis, { __world: w, __room: useRoom, __hud: useHud });
    feed();
  }, [feed]);
  useEffect(() => () => { live.world = null; }, []);
  useEffect(() => {
    const seat = () => useRoom.getState().seat, off = [
      roomBus.on("fx", (list) => { const subs = useSession.getState().settings.access.subtitles; for (const f of list) { if (f.t === "sfx") { sound.play(f.id); if (subs && CAPTIONS[f.id]) caption(CAPTIONS[f.id]); } else if (f.t === "toast") { toast(named(f.text), f.tone ?? "info"); if (f.tone === "bad") buzz("bad"); } else { if (f.t === "bubble") say(f.who, f.text); live.world?.fx(f); } } }),
      roomBus.on("moved", (m) => { if (m.seat === seat()) { if (m.fix) live.world?.correct(m.pos); } else live.world?.partnerMoved(m.pos); }),
      roomBus.on("ping", (p) => { const v = useRoom.getState().view, here = v?.pos[v.seat].scene; sound.play("ping"); if (p.scene === here) live.world?.pingAt(p.seat, p.x, p.z); else if (p.seat !== seat()) toast("Your partner is pointing at something in their room.", "info"); }),
      roomBus.on("emote", (e) => live.world?.emote(e.seat, e.id)),
      roomBus.on("quick", (q) => { const v = useRoom.getState().view, t = QUICK_PHRASES.find((x) => x.id === q.id)?.text; if (v && t) { sound.play("chat", { vol: 0.6 }); say(q.seat === v.seat ? v.role : v.role === "A" ? "B" : "A", t); } }),
      roomBus.on("chat", (m) => { const v = useRoom.getState().view; if (!v) return; if (m.seat !== v.seat) sound.play("chat"); say(m.seat === v.seat ? v.role : v.role === "A" ? "B" : "A", m.text.length > 120 ? `${m.text.slice(0, 118)}…` : m.text); }),
      roomBus.on("refused", (r) => { if (QUIET_REFUSALS.has(r.code)) return; sound.play("no", { vol: 0.6 }); toast(named(r.message || REFUSED[r.code] || "That did not work."), "bad"); }),
      roomBus.on("checkpoint", () => { sound.play("solve"); buzz("good"); closePanel(); }),
      roomBus.on("contribution", (c) => { const v = useRoom.getState().view; if (v) toast(c.role === v.role ? "You have made your mark on this checkpoint." : `${mateName()} has made their mark on this checkpoint.`, "good"); }),
    ];
    return () => off.forEach((f) => f());
  }, []);
  const gesture = useMemo(() => {
    let lx = 0, ly = 0, ls = 1;
    const ndc = (x: number, y: number) => [(x / box.current.w) * 2 - 1, 1 - (y / box.current.h) * 2] as const;
    const pan = Gesture.Pan().runOnJS(true).minDistance(9).maxPointers(1).onStart(() => { lx = ly = 0; }).onUpdate((e) => { live.world?.orbit((e.translationX - lx) / 190, (e.translationY - ly) / 330); lx = e.translationX; ly = e.translationY; });
    const pinch = Gesture.Pinch().runOnJS(true).onStart(() => { ls = 1; }).onUpdate((e) => { if (e.scale > 0) live.world?.dolly(ls / e.scale); ls = e.scale; });
    const point = Gesture.LongPress().runOnJS(true).minDuration(460).onStart((e) => { const g = live.world?.groundAt(...ndc(e.x, e.y)); if (g) { buzz("light"); room.ping(g.x, g.z); } });
    const tap = Gesture.Tap().runOnJS(true).maxDuration(420).onEnd((e, ok) => { if (!ok || !live.world || live.world.frozen) return; const [x, y] = ndc(e.x, e.y); if (useSession.getState().settings.controls.tapToWalk) live.world.tap(x, y); });
    return Gesture.Simultaneous(pinch, Gesture.Exclusive(pan, point, tap));
  }, []);
  void controls;
  return (
    <>
      <Canvas3D active={front} make={make} quality={graphics.quality} onReady={ready} onFail={onFail} onFrame={(w) => { const b = useHud.getState().bubbles; if (!b.length && !spots.value.length) return; spots.value = b.flatMap((x) => { const a = w.anchor(x.who); return a && !a.behind && a.x > 0.03 && a.x < 0.97 && a.y > 0.1 && a.y < 0.9 ? [x.id, a.x, a.y] : [x.id, 0.5, 0.66]; }); }} />
      <GestureDetector gesture={gesture}>
        <View testID="world" accessible={false} style={StyleSheet.absoluteFill} onLayout={(e) => { box.current = { w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height }; }}
          {...(Platform.OS === "web" ? { onWheel: (e: any) => live.world?.dolly(e.deltaY > 0 ? 1.06 : 0.943), onContextMenu: (e: any) => { e.preventDefault(); const r = e.currentTarget.getBoundingClientRect(), g = live.world?.groundAt(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); if (g) room.ping(g.x, g.z); } } as object : {})} />
      </GestureDetector>
    </>
  );
}
