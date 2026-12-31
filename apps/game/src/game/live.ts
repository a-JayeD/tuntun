import { NPCS } from "@tuntun/content";
import type { Action, ClientView, Prop } from "@tuntun/engine";
import { create } from "zustand";
import { sound } from "../audio/sound";
import { buzz } from "../lib/haptics";
import { words } from "../lib/words";
import { room, useRoom } from "../state/room";
import type { World } from "../world/world";

export type Sheet = null | "journal" | "bag" | "hints" | "menu" | "chat";
export interface Bubble { id: number; who: string; text: string }
interface Hud {
  /** The usable thing within reach. */
  focus: Prop | null;
  /** The thing whose close-up is open. */
  panel: Prop | null;
  /** A slow action under way: which prop, and when it will be done. */
  busy: { id: string; from: number; ms: number } | null;
  sheet: Sheet; /** The little fan of waves and nods. */ gestures: boolean; bubbles: Bubble[]; caption: string | null;
  /** The pair chose to look around a little longer after solving a stage. */
  linger: string | null;
}
export const useHud = create<Hud>(() => ({ focus: null, panel: null, busy: null, sheet: null, gestures: false, bubbles: [], caption: null, linger: null }));
/** The world on screen, while there is one. */
export const live: { world: World | null } = { world: null };
const set = useHud.setState, get = useHud.getState;

const POSE: Record<string, [string, number]> = { pump: ["crank", 0.5], turn: ["crank", 0.7], gather: ["use", 0.6], fish: ["crouch", 0.8], dig: ["crouch", 0.8], drop: ["use", 0.5], inspect: ["crouch", 0.9], greet: ["talk", 0.9], hold: ["brace", 1.2], take: ["use", 0.5], call: ["wave", 1.1], burrow: ["crouch", 0.8] };
export const act = (a: Action) => { const p = POSE[a.type]; if (p) live.world?.act(p[0] as never, p[1]); return room.act(a); };
/** What a prop would do right now, or null when it is only scenery. */
export function usable(p: Prop | null, v: ClientView | null): boolean {
  if (!p || p.disabled || !v?.stage) return false;
  if (v.stage.solved) return !!p.goto || p.act?.type === "dig";
  return !!(p.goto || p.act || p.opens);
}
let timer: ReturnType<typeof setTimeout> | undefined;
export function letGo() { clearTimeout(timer); if (get().busy) set({ busy: null }); }
/** Do whatever this thing does: go through it, work it, or look at it closely. */
export function operate(p: Prop | null) {
  const v = useRoom.getState().view;
  if (!p || !usable(p, v) || useRoom.getState().paused) return;
  if (p.goto) { sound.ui("open"); void room.walkThrough(p.id); return; }
  const go = () => {
    set({ busy: null });
    if (p.act) { const a = p.act.type === "hold" && (v!.stage!.view as { holding?: string }).holding === "me" ? { type: "hold", on: false } : p.act; buzz("light"); void act(a); }
    if (p.opens) openPanel(p);
  };
  if (!p.hold) return go();
  if (get().busy) return;
  clearTimeout(timer); set({ busy: { id: p.id, from: Date.now(), ms: p.hold } }); live.world?.act("use", p.hold / 1000); timer = setTimeout(go, p.hold);
}
export function openPanel(p: Prop) { if (get().panel?.id !== p.id) sound.ui("open"); set({ panel: p }); live.world?.steer(0, 0); }
export function closePanel() { if (get().panel) { sound.ui("tap"); set({ panel: null }); } }
let n = 0;
export function say(who: string, text: string) {
  const id = ++n; set((s) => ({ bubbles: [...s.bubbles.filter((b) => b.who !== who), { id, who, text }].slice(-3) }));
  setTimeout(() => set((s) => ({ bubbles: s.bubbles.filter((b) => b.id !== id) })), 2400 + text.length * 55);
}
let cap: ReturnType<typeof setTimeout> | undefined;
export function caption(text: string) { clearTimeout(cap); set({ caption: text }); cap = setTimeout(() => set({ caption: null }), 2600); }
export const freshHud = () => { letGo(); set({ focus: null, panel: null, busy: null, sheet: null, gestures: false, bubbles: [], caption: null, linger: null }); };

/** The story as this player reads it: in their mix of languages, with the players' own names in it. */
export function named(english: string): string {
  const text = words(english), { lobby, view } = useRoom.getState(); if (!view) return text;
  return text.replace(/\{([AB])\}/g, (_, r: "A" | "B") => nameOf(r, lobby, view));
}
function nameOf(role: "A" | "B", lobby: ReturnType<typeof useRoom.getState>["lobby"], view: ClientView) { const seat = view.role === role ? view.seat : view.seat === "p1" ? "p2" : "p1"; return lobby?.members.find((m) => m.seat === seat)?.name ?? (view.role === role ? "You" : "Your partner"); }
export function speaker(who: string): { name: string; seat: "p1" | "p2" | null } {
  const { lobby, view } = useRoom.getState();
  if ((who === "A" || who === "B") && view) return { name: nameOf(who, lobby, view), seat: view.role === who ? view.seat : view.seat === "p1" ? "p2" : "p1" };
  return { name: NPCS[who] ?? "", seat: null };
}
/** The shared clock, running between the server's updates. */
export const gameNow = () => { const s = useRoom.getState(); return s.view ? s.view.gt + (s.paused ? 0 : Date.now() - s.gtAt) : 0; };

/** For anyone who cannot hear them: the sounds that carry meaning. */
export const CAPTIONS: Record<string, string> = { thunder: "Thunder cracks", "thunder-far": "Thunder, far away", wave: "A wave hits the tower", gust: "A gust of wind", goat: "A goat, close by", cluck: "A chicken, with opinions", honk: "Geese", purr: "Purring, from everywhere at once", whistle: "A train whistle", whale: "A very deep, very gentle voice", crab: "Claws clicking", splash: "Splash", zap: "Electric crackle", "stone-door": "Stone grinding open", creak: "Metal creaks", sproing: "A spring lets go", doorbell: "The restaurant door", bell: "A bell", "desk-bell": "A desk bell", radio: "The radio wakes up", yelp: "A yelp", heartbeat: "A heartbeat in the walls", echo: "An echo", tuntun: "Tuntun chirps", "chirp-lo": "Low chirp", "chirp-hi": "High chirp", "clock-stop": "A clock stops", "beacon-full": "The great lamp turns", lift: "The lift moves", steam: "Hiss of steam", night: "Night insects", "pot-lo": "A low, dull note", "pot-hi": "A high, bright note", "heart-lo": "Low beat", "heart-hi": "High beat" };
/** What to say when the server says no. */
export const REFUSED: Record<string, string> = { TOO_FAR: "You need to be closer.", NOT_YOURS: "That part belongs to your partner.", NOT_NOW: "Not just yet.", HANDS_FULL: "Your arms are full.", TIRED: "You need a breather first.", WALL: "Solid wall.", LOCKED: "It is locked in place.", ALREADY_DONE: "That is already done.", GONE: "That one is gone.", INCOMPLETE: "Something is still missing.", EMPTY_SLOTS: "Something is still empty.", HINT_NOT_READY: "Tuntun is still thinking.", NO_MONEY: "Not enough coins.", BUSY: "That is already in use.", FULL: "There is no more room.", EMPTY: "There is nothing there.", TAKEN: "That place is taken.", SERVER: "Something slipped. Try that again." };
export const QUIET_REFUSALS = new Set(["PAUSED", "ALREADY_SOLVED", "BAD_ACTION", "NOT_PLAYING", "BAD_MESSAGE"]);
