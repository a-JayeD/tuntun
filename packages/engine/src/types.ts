/** A seat is a permanent place in the duo (the account). A role is a responsibility in a chapter, and can be swapped. */
export type Seat = "p1" | "p2";
export type Role = "A" | "B";
export type Difficulty = "casual" | "adventure" | "challenge";
export type Mood = "calm" | "explore" | "mystery" | "puzzle" | "danger" | "emotional" | "victory" | "funny";
export type TuntunMood = "idle" | "happy" | "scared" | "curious" | "sleepy" | "proud" | "sad" | "mischief" | "hiding";

export const other = (r: Role): Role => (r === "A" ? "B" : "A");
export const otherSeat = (s: Seat): Seat => (s === "p1" ? "p2" : "p1");

/** An action a player asks the server to perform. Always validated by the mechanic that owns the stage. */
export type Action = { type: string } & Record<string, unknown>;

/** Short-lived things clients should play once (sound, a bubble, a camera shake). Never authoritative state. */
export type Fx =
  | { t: "sfx"; id: string; to?: Role }
  | { t: "bubble"; who: string; text: string; to?: Role }
  | { t: "toast"; text: string; tone?: "good" | "bad" | "info"; to?: Role }
  | { t: "shake"; power: number; to?: Role }
  | { t: "burst"; kind: "sparks" | "steam" | "splash" | "feathers" | "crumbs" | "stars" | "petals"; x?: number; z?: number; to?: Role };

/** Something in the world a player can walk to and use. */
export interface Prop {
  id: string;
  kind: string;
  /** Position on the scene's ground plane, in metres from its centre. */
  x: number;
  z: number;
  /** Facing, in radians. */
  ry?: number;
  label: string;
  /** Open the close-up for this stage, optionally a specific page of it. */
  opens?: string;
  /** Or perform an action directly in the world. */
  act?: Action;
  /** Or walk through to another scene. */
  goto?: { scene: string; x: number; z: number };
  /** Hold-to-interact duration in ms. */
  hold?: number;
  /** Visual state for the renderer (open, lit, broken, amount…). */
  look?: Record<string, string | number | boolean>;
  disabled?: boolean;
}

export interface Line {
  who: string;
  text: string;
  /** Emotion for the speaker's portrait and body language. */
  face?: string;
  tt?: TuntunMood;
  fx?: Fx[];
  /** Renderer cue: change of backdrop or camera. */
  cue?: string;
  scene?: string;
  mood?: Mood;
}

export interface ChoiceDef {
  id: string;
  prompt: string;
  options: { id: string; label: string; reply?: string }[];
}

export interface CutsceneBeat {
  type: "cutscene";
  id: string;
  scene: string;
  mood: Mood;
  title?: string;
  lines: Line[];
  choice?: ChoiceDef;
  journal?: string[];
  /** Only told if the pair chose this earlier. Otherwise the story goes straight on. */
  when?: { flag: string; is: string };
}

export interface KeepsakeDef {
  id: string;
  /** Who can dig for it. The partner is the one who gets the clue. */
  finder: Role;
  clue: string;
  spots: { id: string; x: number; z: number; label: string; kind: string; junk?: string }[];
  answer: string;
}

export interface StageBeat {
  type: "stage";
  id: string;
  mechanic: string;
  title: string;
  mood: Mood;
  cfg?: Record<string, unknown>;
  scene: Record<Role, string>;
  start?: Partial<Record<Role, [x: number, z: number]>>;
  objective: Record<Role, string>;
  /** What a puzzle that appears in several chapters is called here: its costume, its buttons. */
  terms?: Record<string, string>;
  checkpoint: { title: string; A: string; B: string; joint: string };
  props: Record<Role, Prop[]>;
  hints: Record<Role, string[]>;
  /** Exchange responsibilities from this stage on (toggles). */
  swap?: boolean;
  /** Which role Tuntun keeps company. */
  tuntun?: Role;
  keepsake?: KeepsakeDef;
  journal?: string[];
}

export type Beat = CutsceneBeat | StageBeat;

export interface ChapterDef {
  number: number;
  id: string;
  title: string;
  roles: Record<Role, { name: string; blurb: string; duties: string[] }>;
  beats: Beat[];
  /** Walkable size in metres of every scene used by the chapter (x by z, centred on the origin). */
  scenes: Record<string, { w: number; d: number; name: string }>;
  achievements: { id: string; when: "complete" | "noMistakes" | "allKeepsakes" }[];
}

/** `ry` is the heading in radians: 0 looks towards +z (the camera). */
export interface Position { scene: string; x: number; z: number; ry: number; anim: string }

export interface StageState {
  id: string;
  kind: string;
  s: any;
  contrib: Record<Role, string[]>;
  startedAt: number;
  mistakes: number;
  hints: Record<Role, number>;
  hintAt: Record<Role, number>;
  keepsake: "none" | "hidden" | "found";
  dug: string[];
  solvedAt?: number;
}

export interface CutsceneState {
  id: string;
  line: number;
  lineAt: number;
  skip: Record<Seat, boolean>;
  votes: Partial<Record<Seat, string>>;
  chosen?: string;
}

export interface GameState {
  v: 1;
  chapter: number;
  difficulty: Difficulty;
  seed: number;
  rng: number;
  /** Game time in ms. Only advances while both players are present. */
  gt: number;
  beat: number;
  status: "playing" | "complete";
  roles: Record<Seat, Role>;
  cutscene: CutsceneState | null;
  stage: StageState | null;
  inv: Record<string, number>;
  journal: string[];
  keepsakes: string[];
  flags: Record<string, string>;
  pos: Record<Seat, Position>;
  lastSeq: Record<Seat, number>;
  tuntun: { mood: TuntunMood; near: Role; until: number };
  mistakes: number;
  /** Per seat totals, so both players can see that both mattered. */
  tally: Record<Seat, { contributions: number; actions: number; hints: number }>;
  completedStages: string[];
}

/** What the chapter-specific logic is allowed to touch. */
export interface Ctx<C = any> {
  cfg: C;
  difficulty: Difficulty;
  gt: number;
  inv: Record<string, number>;
  flags: Record<string, string>;
  pos: Record<Role, Position>;
  /** Time multiplier: >1 is more generous. */
  ease: number;
  rand(): number;
  int(min: number, max: number): number;
  pick<T>(xs: readonly T[]): T;
  shuffle<T>(xs: readonly T[]): T[];
  contribute(role: Role, key: string): void;
  mistake(): void;
  fx(f: Fx): void;
  tuntun(mood: TuntunMood, text?: string, ms?: number): void;
  place(role: Role, x: number, z: number, scene?: string): void;
}

export interface Mechanic<S = any> {
  kind: string;
  /** Set when time passes in this stage. */
  tickMs?: number;
  init(ctx: Ctx): S;
  /** Mutates `s`. Throw `Reject` for an impossible request. */
  act(s: S, role: Role, a: Action, ctx: Ctx): void;
  tick?(s: S, dt: number, ctx: Ctx): void;
  /** Only what this role may know. This is the only thing that ever reaches their device. */
  view(s: S, role: Role, ctx: Ctx): Record<string, unknown>;
  solved(s: S): boolean;
  /** Extra or changed world props, derived from state. */
  props?(s: S, role: Role, ctx: Ctx, base: Prop[]): Prop[];
}

export class Reject extends Error {
  constructor(public code: string, message?: string) {
    super(message ?? code);
    this.name = "Reject";
  }
}

export interface ClientView {
  chapter: number;
  beat: number;
  beats: number;
  status: GameState["status"];
  difficulty: Difficulty;
  seat: Seat;
  role: Role;
  gt: number;
  mood: Mood;
  cutscene: null | {
    id: string; title?: string; scene: string; index: number; total: number; line: Line | null;
    skip: Record<Seat, boolean>; choice: null | (ChoiceDef & { mine?: string; partner?: string; chosen?: string });
  };
  stage: null | {
    id: string; kind: string; title: string; index: number; total: number; scene: string; partnerScene: string;
    objective: string; partnerObjective: string; terms: Record<string, string>;
    checkpoint: StageBeat["checkpoint"]; contributed: Record<Role, boolean>;
    view: Record<string, unknown>; props: Prop[]; hints: string[]; hintsLeft: number; hintReadyAt: number;
    clue?: string; solved: boolean;
  };
  inv: Record<string, number>;
  journal: string[];
  keepsakes: string[];
  flags: Record<string, string>;
  tuntun: { mood: TuntunMood; near: Role };
  pos: Record<Seat, Position>;
  tally: GameState["tally"];
  mistakes: number;
}
