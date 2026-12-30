import { EMOTES } from "@tuntun/protocol";
import { useEffect } from "react";
import { Platform } from "react-native";
import { room, useRoom } from "../state/room";
import { closePanel, live, operate, useHud } from "./live";

const MOVE: Record<string, [number, number]> = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
/** Keyboard play. Typing in a box, or stepping through a dialog, never moves the character. */
export function useKeys(onEscape: () => void) {
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const held = new Set<string>(); let slow = false;
    const steer = () => { let x = 0, y = 0; for (const k of held) { x += MOVE[k][0]; y += MOVE[k][1]; } const k = slow ? 0.5 : 1, m = Math.hypot(x, y) || 1; live.world?.steer((x / m) * k, (y / m) * k); };
    const el = () => document.activeElement as HTMLElement | null, typing = () => { const a = el(); return !!a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA" || a.isContentEditable); }, dialog = () => !!document.querySelector('[aria-modal="true"]');
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === "Escape") { if (dialog()) return; e.preventDefault(); if (typing()) { el()?.blur(); return; } return onEscape(); }
      if (typing() || dialog()) return;
      const v = useRoom.getState().view, h = useHud.getState();
      if (e.key === "Shift") { slow = true; return steer(); }
      if (MOVE[e.code] && v?.stage) { if (el()?.getAttribute("role") === "slider" || el()?.getAttribute("aria-valuenow")) return; e.preventDefault(); held.add(e.code); return steer(); }
      if (e.repeat || !v?.stage) return;
      const onButton = el()?.getAttribute("role") === "button";
      if (e.code === "KeyE" || (e.code === "Enter" && !onButton)) { e.preventDefault(); if (h.panel && h.focus?.opens && !h.focus.act) return closePanel(); return operate(h.focus); }
      const sheet = ({ KeyJ: "journal", KeyI: "bag", KeyH: "hints", KeyT: "chat" } as const)[e.code as "KeyJ"];
      if (sheet) { e.preventDefault(); return useHud.setState({ sheet }); }
      const n = /^Digit([1-6])$/.exec(e.code); if (n) room.emote(EMOTES[Number(n[1]) - 1]);
    };
    const up = (e: KeyboardEvent) => { if (e.key === "Shift") slow = false; held.delete(e.code); steer(); }, off = () => { held.clear(); slow = false; steer(); };
    window.addEventListener("keydown", down); window.addEventListener("keyup", up); window.addEventListener("blur", off);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("blur", off); };
  }, [onEscape]);
}
