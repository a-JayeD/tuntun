import { z } from "zod";
import { ACCENTS, BUILDS, EMOTES, EXTRAS, FACES, HAIR_COLOURS, HAIR_STYLES, HEIGHTS, OUTFITS, PRONOUNS, SKINS, type ClientMsg, type Look, type Settings } from "./index";

const index = (xs: readonly unknown[]) => z.number().int().min(0).max(xs.length - 1);
const unit = z.number().min(0).max(1);
const seq = z.number().int().min(1).max(2 ** 40);
const id = z.string().min(1).max(40).regex(/^[\w-]+$/);
const coord = z.number().min(-200).max(200);
/** Mechanic payloads are small and flat; the owning mechanic validates the fields themselves. */
const action = z.object({ type: z.string().min(1).max(24).regex(/^[a-z][\w-]*$/i) }).catchall(
  z.union([z.number(), z.string().max(64), z.boolean(), z.array(z.union([z.number(), z.string().max(64)])).max(16), z.null()]),
);
const difficulty = z.enum(["casual", "adventure", "challenge"]);

export const clientMsg = z.discriminatedUnion("t", [
  z.object({ t: z.literal("RESYNC") }),
  z.object({ t: z.literal("PLAYER_MOVED"), x: coord, z: coord, ry: z.number().min(-1000).max(1000), anim: z.enum(["idle", "walk", "run", "use", "carry"]) }),
  z.object({ t: z.literal("PLAYER_INTERACTED"), seq, prop: id }),
  z.object({ t: z.literal("PUZZLE_ACTION"), seq, action }),
  z.object({ t: z.literal("STORY_ADVANCE"), seq, line: z.number().int().min(0).max(500) }),
  z.object({ t: z.literal("STORY_SKIP"), seq }),
  z.object({ t: z.literal("STORY_CHOICE"), seq, option: id }),
  z.object({ t: z.literal("LOBBY_READY"), ready: z.boolean() }),
  z.object({ t: z.literal("LOBBY_SELECT"), chapter: z.number().int().min(1).max(18).optional(), difficulty: difficulty.optional(), swap: z.boolean().optional() }),
  z.object({ t: z.literal("LOBBY_START"), resume: z.boolean() }),
  z.object({ t: z.literal("LEAVE_VOTE"), on: z.boolean() }),
  z.object({ t: z.literal("PAUSE"), on: z.boolean() }),
  z.object({ t: z.literal("TO_LOBBY") }),
  z.object({ t: z.literal("CHAT"), text: z.string().trim().min(1).max(300) }),
  z.object({ t: z.literal("QUICK"), id }),
  z.object({ t: z.literal("WORLD_PING"), x: coord, z: coord }),
  z.object({ t: z.literal("EMOTE"), id: z.enum(EMOTES) }),
  z.object({ t: z.literal("VOICE_PRESENCE"), voice: z.object({ joined: z.boolean(), muted: z.boolean(), deafened: z.boolean() }) }),
]) satisfies z.ZodType<ClientMsg>;

export const look = z.object({
  build: index(BUILDS), height: index(HEIGHTS), skin: index(SKINS), hair: index(HAIR_STYLES), hairColour: index(HAIR_COLOURS), face: index(FACES),
  outfit: z.enum(OUTFITS.map((o) => o.id) as [string, ...string[]]), accent: index(ACCENTS), extra: index(EXTRAS),
}) satisfies z.ZodType<Look>;

export const settings = z.object({
  audio: z.object({ music: unit, effects: unit, voice: unit, ambient: unit }),
  voice: z.object({ mode: z.enum(["open", "ptt"]), key: z.string().max(24), autoJoin: z.boolean(), echoCancellation: z.boolean(), noiseSuppression: z.boolean(), partnerVolume: z.number().min(0).max(2) }),
  graphics: z.object({ quality: z.enum(["auto", "low", "medium", "high"]), shake: z.boolean(), blur: z.boolean().default(true) }),
  controls: z.object({ stick: z.enum(["left", "right"]), stickSize: z.number().min(0.7).max(1.5), tapToWalk: z.boolean(), haptics: z.boolean() }),
  access: z.object({ textScale: z.number().min(0.85).max(1.6), reduceMotion: z.boolean(), highContrast: z.boolean(), dyslexic: z.boolean(), subtitles: z.boolean(), textSpeed: z.number().min(0.5).max(3), bangla: z.boolean().default(true) }),
}) satisfies z.ZodType<Settings>;

const email = z.email().max(200).transform((s) => s.toLowerCase());
const password = z.string().min(8, "Use at least 8 characters.").max(200);
export const playerName = z.string().trim().min(1, "Tell us what to call you.").max(20, "Keep it to 20 characters.").regex(/^[^<>{}\p{C}]+$/u, "Please use letters, numbers or simple symbols.");
export const api = {
  register: z.object({ email, password, name: playerName }),
  login: z.object({ email, password: z.string().min(1).max(200) }),
  guest: z.object({ name: playerName }),
  claim: z.object({ email, password }),
  profile: z.object({ name: playerName.optional(), pronouns: z.enum(PRONOUNS as [string, ...string[]]).optional() }),
  invite: z.object({ handle: z.string().trim().max(32).optional() }),
  knock: z.object({ yes: z.boolean() }),
  report: z.object({ duoId: z.uuid(), reason: z.enum(["harassment", "hate", "cheating", "other"]), details: z.string().trim().max(1000).default("") }),
};
