import type { Action, ClientView, Difficulty, Fx, Position, Role, Seat } from "@tuntun/engine";
import type { Look } from "./look";
export * from "./look";

/** Bump when a message changes shape. The server refuses clients it cannot understand. */
export const PROTOCOL = 1;
export const HEARTBEAT_MS = 8_000;
/** A silent socket is treated as gone after this long. */
export const STALE_MS = 26_000;
export const MOVE_HZ = 10;

/* -------------------------------------------------------------- Settings */
export interface Settings {
  audio: { music: number; effects: number; voice: number; ambient: number };
  voice: { mode: "open" | "ptt"; key: string; autoJoin: boolean; echoCancellation: boolean; noiseSuppression: boolean; partnerVolume: number };
  graphics: { quality: "auto" | "low" | "medium" | "high"; shake: boolean; blur: boolean };
  controls: { stick: "left" | "right"; stickSize: number; tapToWalk: boolean; haptics: boolean };
  access: { textScale: number; reduceMotion: boolean; highContrast: boolean; dyslexic: boolean; subtitles: boolean; textSpeed: number; /** Parts of the story and the instructions in Bangla. */ bangla: boolean };
}
export const DEFAULT_SETTINGS: Settings = {
  audio: { music: 0.6, effects: 0.8, voice: 1, ambient: 0.6 },
  voice: { mode: "open", key: "KeyV", autoJoin: true, echoCancellation: true, noiseSuppression: true, partnerVolume: 1 },
  graphics: { quality: "auto", shake: true, blur: true },
  controls: { stick: "left", stickSize: 1, tapToWalk: true, haptics: true },
  access: { textScale: 1, reduceMotion: false, highContrast: false, dyslexic: false, subtitles: true, textSpeed: 1, bangla: true },
};
/** Fill gaps left by older saves. */
export function withDefaults(s: unknown): Settings {
  const out = structuredClone(DEFAULT_SETTINGS) as any;
  if (s && typeof s === "object") for (const g of Object.keys(out)) {
    const from = (s as any)[g];
    if (from && typeof from === "object") for (const k of Object.keys(out[g])) if (typeof from[k] === typeof out[g][k]) out[g][k] = from[k];
  }
  return out;
}

/* -------------------------------------------------------------- HTTP API */
export interface Me { id: string; name: string; handle: string; pronouns: string; guest: boolean; email: string | null; look: Look; outfits: string[]; settings: Settings; achievements: string[] }
export interface PublicPlayer { id: string; name: string; handle: string; pronouns: string; look: Look }
export interface DuoSummary { id: string; seat: Seat; partner: (PublicPlayer & { online: boolean; lastSeen: string | null }) | null; code: string | null; chapter: number; completed: number[]; updatedAt: string; live: { chapter: number; stage: string | null } | null }
export interface InviteCard { code: string; duoId: string; from: PublicPlayer; expiresAt: string; direct: boolean }
/** Somebody typed a journey's number and is waiting to be let in. */
export interface Knock { id: string; who: PublicPlayer }
export type KnockState = "waiting" | "yes" | "no" | "gone";
export interface ChapterCard { number: number; status: "complete" | "in-progress" | "unlocked" | "locked" | "upcoming"; stage: string | null; completions: number; bestMs: number | null; mistakes: number | null }
export interface CampaignView {
  duoId: string; chapters: ChapterCard[]; journal: string[]; keepsakes: { id: string; chapter: number; by: Seat | null; at: string }[]; choices: Record<string, string>;
  achievements: { id: string; at: string }[]; totals: { playMs: number; contributions: Record<Seat, number>; sessions: number };
  memories: { chapter: number; completedAt: string; ms: number; mistakes: number; contributions: Record<Seat, number> }[];
}
export interface VoiceGrant { provider: "realtimekit"; authToken: string; meetingId: string }
export interface ApiError { error: { code: string; message: string } }

/* -------------------------------------------------------------- Room */
export interface Member extends PublicPlayer { seat: Seat; online: boolean; ready: boolean; voice: VoicePresence }
export interface VoicePresence { joined: boolean; muted: boolean; deafened: boolean }
export interface LobbyState {
  phase: "lobby" | "playing" | "complete";
  members: Member[];
  chapter: number;
  difficulty: Difficulty;
  /** False: seat p1 takes role A. */
  swap: boolean;
  unlocked: number[];
  /** A saved game that can be resumed instead of starting afresh. */
  saved: { chapter: number; stage: string | null; title: string; difficulty: Difficulty; playMs: number } | null;
  leaveVotes: Seat[];
}
export interface ChapterResult { chapter: number; ms: number; mistakes: number; contributions: Record<Seat, number>; hints: number; keepsakes: string[]; achievements: string[]; unlocked: number | null; outfits: string[] }

export type ClientMsg =
  | { t: "RESYNC" }
  | { t: "PLAYER_MOVED"; x: number; z: number; ry: number; anim: string }
  /** Walk through a doorway. */
  | { t: "PLAYER_INTERACTED"; seq: number; prop: string }
  | { t: "PUZZLE_ACTION"; seq: number; action: Action }
  | { t: "STORY_ADVANCE"; seq: number; line: number }
  | { t: "STORY_SKIP"; seq: number }
  | { t: "STORY_CHOICE"; seq: number; option: string }
  | { t: "LOBBY_READY"; ready: boolean }
  | { t: "LOBBY_SELECT"; chapter?: number; difficulty?: Difficulty; swap?: boolean }
  | { t: "LOBBY_START"; resume: boolean }
  | { t: "LEAVE_VOTE"; on: boolean }
  | { t: "PAUSE"; on: boolean }
  | { t: "TO_LOBBY" }
  | { t: "CHAT"; text: string }
  | { t: "QUICK"; id: string }
  | { t: "WORLD_PING"; x: number; z: number }
  | { t: "EMOTE"; id: string }
  | { t: "VOICE_PRESENCE"; voice: VoicePresence };

export type ServerMsg =
  | { t: "WELCOME"; protocol: number; seat: Seat; lastSeq: number; resume: string; now: number; lobby: LobbyState; view: ClientView | null; paused: boolean; by: Seat | null; chat: ChatMsg[] }
  | { t: "LOBBY"; lobby: LobbyState }
  /** Everybody waiting at the door right now. Only the player who sent the invitation is told. */
  | { t: "KNOCKS"; list: Knock[] }
  /** Only the parts of the player's view that changed; `full` replaces everything. */
  | { t: "PUZZLE_PROGRESS"; full: boolean; view: Partial<ClientView> }
  | { t: "ACK"; seq: number; ok: boolean; code?: string; message?: string; dup?: boolean }
  | { t: "FX"; fx: Fx[] }
  | { t: "PLAYER_JOINED"; seat: Seat }
  | { t: "PLAYER_LEFT"; seat: Seat; reason: "left" | "lost" }
  | { t: "PLAYER_RECONNECTED"; seat: Seat }
  | { t: "PLAYER_MOVED"; seat: Seat; pos: Position; fix?: boolean }
  | { t: "PLAYER_INTERACTED"; seat: Seat; prop: string }
  | { t: "SHARED_INVENTORY_UPDATED"; inv: Record<string, number> }
  | { t: "CHECKPOINT_CONTRIBUTION"; stage: string; role: Role }
  | { t: "CHECKPOINT_COMPLETED"; stage: string; title: string }
  | { t: "STORY_CHOICE"; id: string; option: string }
  | { t: "CHAPTER_UNLOCKED"; chapter: number }
  | { t: "CHAPTER_COMPLETED"; result: ChapterResult }
  /** Either somebody is missing, or somebody pressed pause. */
  | { t: "PAUSED"; waitingFor: Seat[]; by: Seat | null }
  | { t: "RESUMED" }
  | { t: "CHAT"; msg: ChatMsg }
  | { t: "QUICK"; seat: Seat; id: string }
  | { t: "EMOTE"; seat: Seat; id: string }
  | { t: "WORLD_PING"; seat: Seat; scene: string; x: number; z: number }
  | { t: "ERROR"; code: string; message: string };
export interface ChatMsg { id: string; seat: Seat; text: string; at: number }
export type Envelope<M> = { v: number } & M;

export const CLOSE = { replaced: 4001, unauthorised: 4003, protocol: 4004, removed: 4005 } as const;
export const EMOTES = ["wave", "point", "cheer", "shrug", "sit", "dance"] as const;

/* -------------------------------------------------------------- View patches */
export function diffView(a: ClientView | null, b: ClientView): { full: boolean; view: Partial<ClientView> } | null {
  if (!a || a.chapter !== b.chapter || a.beat !== b.beat) return { full: true, view: b };
  const out: Record<string, unknown> = {};
  let changed = false;
  for (const k of Object.keys(b) as (keyof ClientView)[]) {
    // Positions travel in PLAYER_MOVED; the clock runs locally between updates.
    if (k === "gt" || k === "pos") continue;
    if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) { out[k] = b[k]; changed = true; }
  }
  const moved = (["p1", "p2"] as const).some((s) => a.pos[s].scene !== b.pos[s].scene);
  if (!changed && !moved) return null;
  out.gt = b.gt;
  if (moved) out.pos = b.pos;
  return { full: false, view: out as Partial<ClientView> };
}
export function applyView(a: ClientView | null, m: { full: boolean; view: Partial<ClientView> }): ClientView | null {
  return m.full ? (m.view as ClientView) : a ? { ...a, ...m.view } : a;
}
