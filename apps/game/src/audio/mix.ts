import type { Mood } from "@tuntun/engine";
import type { Stem } from "./files";

/** How loud each layer of a track is in each mood. The score never restarts: it leans one way or another. */
export const MOODS: Record<Mood | "menu", Record<Stem, number>> = {
  menu: { pad: 0.75, lead: 0.55, soft: 0.35, pulse: 0.3, dark: 0, drums: 0 },
  calm: { pad: 0.75, lead: 0.12, soft: 0.6, pulse: 0.12, dark: 0, drums: 0 },
  explore: { pad: 0.65, lead: 0.6, soft: 0, pulse: 0.55, dark: 0, drums: 0 },
  mystery: { pad: 0.45, lead: 0, soft: 0.22, pulse: 0.12, dark: 0.85, drums: 0 },
  puzzle: { pad: 0.5, lead: 0.08, soft: 0.1, pulse: 0.7, dark: 0.18, drums: 0 },
  danger: { pad: 0.4, lead: 0.12, soft: 0, pulse: 0.6, dark: 0.45, drums: 0.85 },
  emotional: { pad: 0.7, lead: 0, soft: 0.95, pulse: 0, dark: 0, drums: 0 },
  victory: { pad: 0.7, lead: 0.85, soft: 0, pulse: 0.7, dark: 0, drums: 0.4 },
  funny: { pad: 0.25, lead: 0.5, soft: 0, pulse: 0.8, dark: 0, drums: 0.22 },
};
/** What a place sounds like. */
export const PLACE: Record<string, string> = {
  title: "sea", map: "sea", ab_harbor: "storm", ab_lamp: "tower", ab_archive: "tower", ab_engine: "engine", ab_stair: "tower", ab_sea: "storm",
  isl_beach: "shore", isl_camp: "night", isl_forest: "jungle", isl_ravine: "jungle", isl_mouth: "jungle", isl_cave: "cave", isl_summit: "storm",
  pt_market: "town", pt_dining: "town", pt_kitchen: "kitchen", pt_cellar: "cave", ct_square: "square", ct_workshop: "clock", ct_archive: "clock", ct_under: "clock",
  ht_cliff: "shore", ht_lobby: "hotel", ht_parlour: "hotel", ht_gallery: "hotel", ht_lift: "hotel", ht_ballroom: "hotel", ht_heart: "cave", ht_balcony: "sea",
};
/** While somebody talks, everything that is not a voice steps back. */
export const DUCK = { music: 0.38, ambient: 0.45, effects: 0.7 };
export interface Volumes { music: number; effects: number; ambient: number }
export interface SoundEngine {
  /** Browsers stay silent until the first touch. */
  unlock(): void;
  play(id: string, o?: { vol?: number; rate?: number; pan?: number }): void;
  ui(id: "tap" | "open" | "ping" | "chat" | "join" | "leave" | "hint" | "no" | "chapter" | "typewriter"): void;
  scene(track: string | null, mood: Mood | "menu", place: string | null): void;
  duck(on: boolean): void;
  volumes(v: Volumes): void;
  /** Quiet everything while the app is out of sight. */
  sleep(on: boolean): void;
}
