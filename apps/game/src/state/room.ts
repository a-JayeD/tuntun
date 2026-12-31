import type { Action, ClientView, Fx, Position, Seat } from "@tuntun/engine";
import { CLOSE, HEARTBEAT_MS, PROTOCOL, STALE_MS, applyView, type ChapterResult, type ChatMsg, type ClientMsg, type Knock, type LobbyState, type ServerMsg, type VoicePresence } from "@tuntun/protocol";
import { create } from "zustand";
import { ApiFail, api } from "../lib/api";
import { Bus } from "../lib/bus";
import { WS_ORIGIN } from "../lib/platform";

export type Link = "idle" | "connecting" | "online" | "reconnecting" | "replaced" | "removed" | "failed" | "outdated";
interface Room {
  duoId: string | null; link: Link; problem: string | null; seat: Seat;
  lobby: LobbyState | null; view: ClientView | null;
  /** When `view.gt` was current, so hint countdowns can run between updates. */
  gtAt: number;
  paused: boolean; pausedBy: Seat | null; waitingFor: Seat[];
  chat: ChatMsg[]; unread: number; result: ChapterResult | null;
  /** People who typed this journey's number and are waiting to be let in. */
  knocks: Knock[];
}
export const useRoom = create<Room>(() => ({ duoId: null, link: "idle", problem: null, seat: "p1", lobby: null, view: null, gtAt: 0, paused: false, pausedBy: null, waitingFor: [], chat: [], unread: 0, result: null, knocks: [] }));
export const roomBus = new Bus<{
  fx: Fx[]; moved: { seat: Seat; pos: Position; fix: boolean }; ping: { seat: Seat; scene: string; x: number; z: number }; emote: { seat: Seat; id: string }; quick: { seat: Seat; id: string };
  chat: ChatMsg; joined: Seat; left: Seat; back: Seat; checkpoint: { title: string }; contribution: { role: "A" | "B" }; completed: ChapterResult; refused: { code: string; message?: string };
}>();

type Ack = Extract<ServerMsg, { t: "ACK" }>;
type Sequenced = Extract<ClientMsg, { seq: number }>;
type NoSeq<T> = T extends unknown ? Omit<T, "seq"> : never;
let ws: WebSocket | null = null, resume = "", seq = 0, attempt = 0, generation = 0, lastHeard = 0;
let beat: ReturnType<typeof setInterval> | undefined, retry: ReturnType<typeof setTimeout> | undefined;
const pending = new Map<number, { m: Sequenced; done: (a: Ack) => void }>();
const set = useRoom.setState, get = useRoom.getState;
const raw = (m: ClientMsg) => { if (ws?.readyState === 1) ws.send(JSON.stringify({ v: PROTOCOL, ...m })); };

/** Ask the server to do something that changes the game. It answers yes or no; we never assume. */
function request(m: NoSeq<Sequenced>): Promise<Ack> {
  const n = ++seq;
  return new Promise((done) => {
    const full = { ...m, seq: n } as Sequenced;
    pending.set(n, { m: full, done: (a) => { if (!a.ok && a.code !== "CLOSED") roomBus.emit("refused", { code: a.code ?? "NO", message: a.message }); done(a); } });
    raw(full);
  });
}
function settle(a: Ack) { const p = pending.get(a.seq); if (p) { pending.delete(a.seq); p.done(a); } }

function take(m: ServerMsg) {
  const s = get();
  switch (m.t) {
    case "WELCOME": {
      resume = m.resume; attempt = 0; seq = Math.max(seq, m.lastSeq);
      set({ link: "online", problem: null, seat: m.seat, lobby: m.lobby, view: m.view, gtAt: Date.now(), paused: m.paused, pausedBy: m.by, waitingFor: m.paused ? m.lobby.members.filter((x) => !x.online).map((x) => x.seat) : [], chat: m.chat });
      // Anything the server already did is finished; anything it never heard is said again, under the same number.
      for (const [n, p] of [...pending].sort((a, b) => a[0] - b[0])) { if (n <= m.lastSeq) settle({ t: "ACK", seq: n, ok: true, dup: true }); else raw(p.m); }
      return;
    }
    case "LOBBY": return set({ lobby: m.lobby, ...(m.lobby.phase === "lobby" ? { view: null, result: null } : {}) });
    case "KNOCKS": return set({ knocks: m.list });
    case "PUZZLE_PROGRESS": { const view = applyView(s.view, m); if (!view) return raw({ t: "RESYNC" }); return set({ view, gtAt: Date.now() }); }
    case "ACK": return settle(m);
    case "FX": return roomBus.emit("fx", m.fx);
    case "PLAYER_MOVED": if (s.view) s.view.pos[m.seat] = m.pos; return roomBus.emit("moved", { seat: m.seat, pos: m.pos, fix: !!m.fix });
    case "PLAYER_JOINED": return roomBus.emit("joined", m.seat);
    case "PLAYER_LEFT": return roomBus.emit("left", m.seat);
    case "PLAYER_RECONNECTED": return roomBus.emit("back", m.seat);
    case "PAUSED": return set({ paused: true, pausedBy: m.by, waitingFor: m.waitingFor });
    case "RESUMED": return set({ paused: false, pausedBy: null, waitingFor: [], gtAt: Date.now() });
    case "CHAT": set({ chat: [...s.chat, m.msg].slice(-60), unread: m.msg.seat === s.seat ? s.unread : s.unread + 1 }); return roomBus.emit("chat", m.msg);
    case "QUICK": return roomBus.emit("quick", m);
    case "EMOTE": return roomBus.emit("emote", m);
    case "WORLD_PING": return roomBus.emit("ping", m);
    case "CHECKPOINT_CONTRIBUTION": return roomBus.emit("contribution", { role: m.role });
    case "CHECKPOINT_COMPLETED": return roomBus.emit("checkpoint", { title: m.title });
    case "CHAPTER_COMPLETED": set({ result: m.result }); return roomBus.emit("completed", m.result);
    case "ERROR":
      if (m.code === "REPLACED") return end("replaced", "You opened this journey somewhere else, so this window has let go of it.");
      if (m.code === "REMOVED") return end("removed", "This journey was archived.");
      return roomBus.emit("refused", { code: m.code, message: m.message });
  }
}
function end(link: Link, problem: string | null) {
  generation++; clearInterval(beat); clearTimeout(retry);
  const w = ws; ws = null; w?.close(1000);
  for (const [n] of [...pending]) settle({ t: "ACK", seq: n, ok: false, code: "CLOSED" });
  set({ link, problem });
}
async function open(duoId: string, useResume: boolean) {
  const mine = ++generation;
  let ticket = resume;
  if (!useResume || !ticket) {
    try { ticket = (await api.ticket(duoId)).ticket; } catch (e) {
      if (mine !== generation) return;
      if (e instanceof ApiFail && e.status !== 0 && e.status < 500 && e.status !== 429) return end("failed", e.message);
      return again(duoId);
    }
  }
  if (mine !== generation) return;
  const w = new WebSocket(`${WS_ORIGIN()}/api/room/${duoId}?ticket=${encodeURIComponent(ticket)}`);
  ws = w; let welcomed = false;
  const slow = setTimeout(() => { if (!welcomed) w.close(); }, 9000);
  w.onmessage = (e) => {
    if (mine !== generation) return;
    lastHeard = Date.now();
    if (e.data === "pong") return;
    let m: ServerMsg; try { m = JSON.parse(String(e.data)); } catch { return; }
    if (m.t === "WELCOME") { welcomed = true; clearTimeout(slow); }
    take(m);
  };
  w.onerror = () => {};
  w.onclose = (e) => {
    clearTimeout(slow);
    if (mine !== generation) return;
    clearInterval(beat); ws = null;
    if (e.code === CLOSE.replaced) return end("replaced", "You opened this journey somewhere else, so this window has let go of it.");
    if (e.code === CLOSE.removed) return end("removed", "This journey was archived.");
    if (e.code === CLOSE.protocol) return end("outdated", "The game has been updated. Reload to carry on.");
    // A resume token that is no longer accepted: ask for a fresh ticket next time.
    if (!welcomed) resume = "";
    again(duoId);
  };
  lastHeard = Date.now();
  clearInterval(beat);
  beat = setInterval(() => { if (w.readyState !== 1) return; if (Date.now() - lastHeard > STALE_MS) return w.close(); w.send("ping"); }, HEARTBEAT_MS);
}
function again(duoId: string) {
  attempt++;
  if (attempt > 40) return end("failed", "We couldn't get back to your journey. It is saved; try again in a moment.");
  set({ link: get().link === "connecting" && attempt < 3 ? "connecting" : "reconnecting" });
  clearTimeout(retry);
  retry = setTimeout(() => void open(duoId, true), Math.min(8000, 400 * 2 ** Math.min(attempt - 1, 5)) * (0.8 + Math.random() * 0.4));
}

export const room = {
  join(duoId: string) {
    const s = get();
    if (s.duoId === duoId && (s.link === "online" || s.link === "connecting" || s.link === "reconnecting")) return;
    if (ws) end("idle", null);
    resume = ""; seq = 0; attempt = 0;
    set({ duoId, link: "connecting", problem: null, lobby: null, view: null, chat: [], unread: 0, result: null, paused: false, knocks: [] });
    void open(duoId, false);
  },
  /** Come straight back when the network or the app does. */
  nudge() { const s = get(); if (!s.duoId || s.link !== "reconnecting") return; clearTimeout(retry); attempt = 1; void open(s.duoId, true); },
  leave() { end("idle", null); resume = ""; set({ duoId: null, lobby: null, view: null, result: null, chat: [], unread: 0, knocks: [] }); },
  act: (action: Action) => request({ t: "PUZZLE_ACTION", action }),
  walkThrough: (prop: string) => request({ t: "PLAYER_INTERACTED", prop }),
  advance: (line: number) => request({ t: "STORY_ADVANCE", line }),
  skip: () => request({ t: "STORY_SKIP" }),
  choose: (option: string) => request({ t: "STORY_CHOICE", option }),
  ready: (ready: boolean) => raw({ t: "LOBBY_READY", ready }),
  select: (o: { chapter?: number; difficulty?: "casual" | "adventure" | "challenge"; swap?: boolean }) => raw({ t: "LOBBY_SELECT", ...o }),
  start: (r: boolean) => raw({ t: "LOBBY_START", resume: r }),
  voteLeave: (on: boolean) => raw({ t: "LEAVE_VOTE", on }),
  pause: (on: boolean) => raw({ t: "PAUSE", on }),
  toLobby: () => raw({ t: "TO_LOBBY" }),
  chat: (text: string) => raw({ t: "CHAT", text }),
  readChat: () => set({ unread: 0 }),
  quick: (id: string) => raw({ t: "QUICK", id }),
  ping: (x: number, z: number) => raw({ t: "WORLD_PING", x, z }),
  emote: (id: string) => raw({ t: "EMOTE", id }),
  moved: (p: { x: number; z: number; ry: number; anim: string }) => { const s = get(); if (s.view) s.view.pos[s.seat] = { ...s.view.pos[s.seat], ...p }; raw({ t: "PLAYER_MOVED", ...p }); },
  voice: (voice: VoicePresence) => raw({ t: "VOICE_PRESENCE", voice }),
  /** For tests: cut the line without saying goodbye. */
  drop: () => ws?.close(),
};
export const partnerOf = (l: LobbyState | null, seat: Seat) => l?.members.find((m) => m.seat !== seat) ?? null;
export const meOf = (l: LobbyState | null, seat: Seat) => l?.members.find((m) => m.seat === seat) ?? null;
