import { sql } from "drizzle-orm";
import { type AnyPgColumn, bigserial, boolean, check, index, integer, jsonb, pgEnum, pgTable, primaryKey, real, smallint, text, timestamp, unique, uniqueIndex, uuid } from "drizzle-orm/pg-core";

/**
 * Deletion policy: nothing a player did is ever hard-deleted by the application. People, duos and campaigns are
 * archived (`deleted_at` / `archived_at`), and history references them with RESTRICT. Only rows that are
 * meaningless without their parent (settings, positions, live puzzle state) cascade.
 */
const id = () => uuid().primaryKey().defaultRandom();
const at = () => timestamp({ withTimezone: true, mode: "date" });
const created = () => at().notNull().defaultNow();

export const seat = pgEnum("seat", ["p1", "p2"]);
export const difficulty = pgEnum("difficulty", ["casual", "adventure", "challenge"]);
export const inviteStatus = pgEnum("invite_status", ["pending", "accepted", "rejected", "revoked"]);
export const chapterStatus = pgEnum("chapter_status", ["playable", "upcoming"]);
export const progressStatus = pgEnum("progress_status", ["not_started", "in_progress", "complete"]);
export const sessionStatus = pgEnum("session_status", ["active", "complete", "abandoned"]);

/* ---------------------------------------------------------------- People */
export const users = pgTable("users", {
  id: id(),
  /** Lower-cased. Null for a guest who has not claimed the account yet. */
  email: text(),
  passwordHash: text(),
  createdAt: created(),
  updatedAt: created(),
  lastSeenAt: at(),
  deletedAt: at(),
}, (t) => [
  uniqueIndex("users_email_live").on(t.email).where(sql`${t.deletedAt} is null`),
  check("users_email_lower", sql`${t.email} = lower(${t.email})`),
  check("users_credentials_together", sql`(${t.email} is null) = (${t.passwordHash} is null)`),
]);

export const userSessions = pgTable("user_sessions", {
  id: id(),
  userId: uuid().notNull().references(() => users.id, { onDelete: "cascade" }),
  /** SHA-256 of the bearer token. The token itself is never stored. */
  tokenHash: text().notNull().unique(),
  client: text().notNull().default("web"),
  createdAt: created(),
  lastSeenAt: created(),
  expiresAt: at().notNull(),
  revokedAt: at(),
}, (t) => [index("user_sessions_user").on(t.userId), check("user_sessions_client", sql`${t.client} in ('web','native')`)]);

export const authenticationEvents = pgTable("authentication_events", {
  id: bigserial({ mode: "number" }).primaryKey(),
  userId: uuid().references(() => users.id, { onDelete: "set null" }),
  kind: text().notNull(),
  success: boolean().notNull(),
  /** Keyed hash, so attempts can be correlated without storing who was targeted. */
  subjectHash: text(),
  createdAt: created(),
}, (t) => [index("authentication_events_user").on(t.userId, t.createdAt), index("authentication_events_subject").on(t.subjectHash, t.createdAt)]);

export const playerProfiles = pgTable("player_profiles", {
  userId: uuid().primaryKey().references(() => users.id, { onDelete: "cascade" }),
  handle: text().notNull().unique(),
  displayName: text().notNull(),
  pronouns: text().notNull().default("they/them"),
  createdAt: created(),
  updatedAt: created(),
}, (t) => [check("player_profiles_name_length", sql`char_length(${t.displayName}) between 1 and 20`)]);

export const playerSettings = pgTable("player_settings", {
  userId: uuid().primaryKey().references(() => users.id, { onDelete: "cascade" }),
  settings: jsonb().notNull(),
  updatedAt: created(),
});

/* ---------------------------------------------------------------- Appearance */
export const characterOutfits = pgTable("character_outfits", {
  id: text().primaryKey(),
  name: text().notNull(),
  blurb: text().notNull(),
  unlockAchievementId: text().references(() => achievements.id, { onDelete: "restrict" }),
  position: smallint().notNull(),
});
export const characterCustomizations = pgTable("character_customizations", {
  userId: uuid().primaryKey().references(() => users.id, { onDelete: "cascade" }),
  build: smallint().notNull(), height: smallint().notNull(), skin: smallint().notNull(), hair: smallint().notNull(), hairColour: smallint().notNull(),
  face: smallint().notNull(), accent: smallint().notNull(), extra: smallint().notNull(),
  outfitId: text().notNull().references(() => characterOutfits.id, { onDelete: "restrict" }),
  updatedAt: created(),
}, (t) => [check("character_customizations_ranges", sql`${t.build} between 0 and 9 and ${t.height} between 0 and 9 and ${t.skin} between 0 and 19 and ${t.hair} between 0 and 19 and ${t.hairColour} between 0 and 19 and ${t.face} between 0 and 9 and ${t.accent} between 0 and 19 and ${t.extra} between 0 and 19`)]);
export const characterUnlocks = pgTable("character_unlocks", {
  userId: uuid().notNull().references(() => users.id, { onDelete: "cascade" }),
  outfitId: text().notNull().references(() => characterOutfits.id, { onDelete: "restrict" }),
  unlockedAt: created(),
}, (t) => [primaryKey({ columns: [t.userId, t.outfitId] })]);

/* ---------------------------------------------------------------- Duos */
export const duoPairs = pgTable("duo_pairs", {
  id: id(),
  createdBy: uuid().notNull().references(() => users.id, { onDelete: "restrict" }),
  /** The duo's private voice room at the voice provider. Never sent to anyone outside the duo. */
  voiceMeetingId: text(),
  createdAt: created(),
  archivedAt: at(),
});
export const duoMembers = pgTable("duo_members", {
  duoId: uuid().notNull().references(() => duoPairs.id, { onDelete: "restrict" }),
  userId: uuid().notNull().references(() => users.id, { onDelete: "restrict" }),
  seat: seat().notNull(),
  joinedAt: created(),
  leftAt: at(),
}, (t) => [
  primaryKey({ columns: [t.duoId, t.userId] }),
  // The database itself guarantees a duo can never hold a third person.
  unique("duo_members_one_per_seat").on(t.duoId, t.seat),
  index("duo_members_user").on(t.userId),
]);
export const duoInvitations = pgTable("duo_invitations", {
  id: id(),
  duoId: uuid().notNull().references(() => duoPairs.id, { onDelete: "restrict" }),
  /** The secret part of an invitation link. Whoever has it may join. */
  code: text().notNull().unique(),
  /** Two digits to say out loud, lent out for a short while. Too short to be a secret: typing it only knocks on the door. */
  number: text(),
  numberUntil: at(),
  createdBy: uuid().notNull().references(() => users.id, { onDelete: "restrict" }),
  /** Set when a registered player was invited by name; then only they may accept. */
  inviteeId: uuid().references(() => users.id, { onDelete: "restrict" }),
  status: inviteStatus().notNull().default("pending"),
  createdAt: created(),
  expiresAt: at().notNull(),
  respondedAt: at(),
}, (t) => [
  uniqueIndex("duo_invitations_one_open").on(t.duoId).where(sql`${t.status} = 'pending'`),
  index("duo_invitations_invitee").on(t.inviteeId, t.status),
  uniqueIndex("duo_invitations_number").on(t.number).where(sql`${t.number} is not null and ${t.status} = 'pending'`),
  check("duo_invitations_number_shape", sql`${t.number} is null or (${t.number} ~ '^[1-9][0-9]$' and ${t.numberUntil} is not null)`),
  check("duo_invitations_code_shape", sql`${t.code} ~ '^[A-Z2-9]{8}$'`),
  check("duo_invitations_not_self", sql`${t.inviteeId} is null or ${t.inviteeId} <> ${t.createdBy}`),
]);

/* ---------------------------------------------------------------- Chapter catalogue (seeded from packages/content) */
export const chapters = pgTable("chapters", {
  id: smallint().primaryKey(),
  slug: text().notNull().unique(),
  title: text().notNull(),
  status: chapterStatus().notNull(),
}, (t) => [check("chapters_range", sql`${t.id} between 1 and 18`)]);
export const chapterMetadata = pgTable("chapter_metadata", {
  chapterId: smallint().primaryKey().references(() => chapters.id, { onDelete: "cascade" }),
  category: text().notNull(),
  premise: text().notNull(),
  connection: text().notNull(),
  plannedAssets: jsonb().$type<string[]>().notNull(),
  mapX: real().notNull(),
  mapY: real().notNull(),
});
export const chapterCatalog = pgTable("chapter_catalog", {
  release: text().notNull(),
  chapterId: smallint().notNull().references(() => chapters.id, { onDelete: "restrict" }),
  position: smallint().notNull(),
  /** Completing this chapter opens the next one. Null for the first. */
  requiresChapterId: smallint().references(() => chapters.id, { onDelete: "restrict" }),
  publishedAt: created(),
}, (t) => [primaryKey({ columns: [t.release, t.chapterId] }), unique("chapter_catalog_position").on(t.release, t.position)]);

/* ---------------------------------------------------------------- Campaign: the duo's shared, permanent progress */
export const campaigns = pgTable("campaigns", {
  id: id(),
  duoId: uuid().notNull().references(() => duoPairs.id, { onDelete: "restrict" }),
  journal: jsonb().$type<string[]>().notNull().default([]),
  createdAt: created(),
  updatedAt: created(),
  archivedAt: at(),
}, (t) => [uniqueIndex("campaigns_one_live_per_duo").on(t.duoId).where(sql`${t.archivedAt} is null`)]);
export const campaignPlayers = pgTable("campaign_players", {
  campaignId: uuid().notNull().references(() => campaigns.id, { onDelete: "cascade" }),
  userId: uuid().notNull().references(() => users.id, { onDelete: "restrict" }),
  seat: seat().notNull(),
  contributions: integer().notNull().default(0),
  actions: integer().notNull().default(0),
  hintsUsed: integer().notNull().default(0),
}, (t) => [primaryKey({ columns: [t.campaignId, t.userId] }), unique("campaign_players_seat").on(t.campaignId, t.seat), check("campaign_players_counts", sql`${t.contributions} >= 0 and ${t.actions} >= 0 and ${t.hintsUsed} >= 0`)]);
export const chapterUnlocks = pgTable("chapter_unlocks", {
  campaignId: uuid().notNull().references(() => campaigns.id, { onDelete: "cascade" }),
  chapterId: smallint().notNull().references(() => chapters.id, { onDelete: "restrict" }),
  unlockedAt: created(),
}, (t) => [primaryKey({ columns: [t.campaignId, t.chapterId] })]);
export const chapterProgress = pgTable("chapter_progress", {
  campaignId: uuid().notNull().references(() => campaigns.id, { onDelete: "cascade" }),
  chapterId: smallint().notNull().references(() => chapters.id, { onDelete: "restrict" }),
  status: progressStatus().notNull().default("not_started"),
  stageId: text(),
  completions: integer().notNull().default(0),
  bestMs: integer(),
  fewestMistakes: integer(),
  firstCompletedAt: at(),
  updatedAt: created(),
}, (t) => [
  primaryKey({ columns: [t.campaignId, t.chapterId] }),
  check("chapter_progress_counts", sql`${t.completions} >= 0 and (${t.bestMs} is null or ${t.bestMs} > 0) and (${t.fewestMistakes} is null or ${t.fewestMistakes} >= 0)`),
  check("chapter_progress_complete_has_date", sql`${t.completions} = 0 or ${t.firstCompletedAt} is not null`),
]);
export const storyFlags = pgTable("story_flags", {
  campaignId: uuid().notNull().references(() => campaigns.id, { onDelete: "cascade" }),
  key: text().notNull(),
  value: text().notNull(),
  updatedAt: created(),
}, (t) => [primaryKey({ columns: [t.campaignId, t.key] })]);

/* ---------------------------------------------------------------- Playthroughs */
export const gameSessions = pgTable("game_sessions", {
  id: id(),
  campaignId: uuid().notNull().references(() => campaigns.id, { onDelete: "restrict" }),
  chapterId: smallint().notNull().references(() => chapters.id, { onDelete: "restrict" }),
  status: sessionStatus().notNull().default("active"),
  difficulty: difficulty().notNull(),
  seed: integer().notNull(),
  playMs: integer().notNull().default(0),
  mistakes: integer().notNull().default(0),
  startedAt: created(),
  updatedAt: created(),
  endedAt: at(),
}, (t) => [
  uniqueIndex("game_sessions_one_active").on(t.campaignId).where(sql`${t.status} = 'active'`),
  index("game_sessions_campaign").on(t.campaignId, t.startedAt),
  check("game_sessions_ended", sql`(${t.status} = 'active') = (${t.endedAt} is null)`),
]);
export const sessionPlayers = pgTable("session_players", {
  sessionId: uuid().notNull().references(() => gameSessions.id, { onDelete: "cascade" }),
  userId: uuid().notNull().references(() => users.id, { onDelete: "restrict" }),
  seat: seat().notNull(),
  contributions: integer().notNull().default(0),
  actions: integer().notNull().default(0),
  hintsUsed: integer().notNull().default(0),
}, (t) => [primaryKey({ columns: [t.sessionId, t.userId] }), unique("session_players_seat").on(t.sessionId, t.seat)]);
export const gameCheckpoints = pgTable("game_checkpoints", {
  id: id(),
  sessionId: uuid().notNull().references(() => gameSessions.id, { onDelete: "cascade" }),
  stageId: text().notNull(),
  beat: smallint().notNull(),
  /** Both must be true: a checkpoint only one person worked for cannot be stored. */
  contributedP1: boolean().notNull(),
  contributedP2: boolean().notNull(),
  /** The whole authoritative state, so a room can be rebuilt from the database alone. */
  state: jsonb().notNull(),
  createdAt: created(),
}, (t) => [unique("game_checkpoints_stage").on(t.sessionId, t.stageId), check("game_checkpoints_both", sql`${t.contributedP1} and ${t.contributedP2}`)]);
export const playerPositions = pgTable("player_positions", {
  sessionId: uuid().notNull().references(() => gameSessions.id, { onDelete: "cascade" }),
  userId: uuid().notNull().references(() => users.id, { onDelete: "cascade" }),
  scene: text().notNull(),
  x: real().notNull(),
  z: real().notNull(),
  heading: real().notNull(),
  updatedAt: created(),
}, (t) => [primaryKey({ columns: [t.sessionId, t.userId] })]);
export const puzzleStates = pgTable("puzzle_states", {
  sessionId: uuid().notNull().references(() => gameSessions.id, { onDelete: "cascade" }),
  stageId: text().notNull(),
  mechanic: text().notNull(),
  state: jsonb().notNull(),
  mistakes: integer().notNull().default(0),
  solvedAt: at(),
  updatedAt: created(),
}, (t) => [primaryKey({ columns: [t.sessionId, t.stageId] })]);
export const sharedInventory = pgTable("shared_inventory", {
  sessionId: uuid().notNull().references(() => gameSessions.id, { onDelete: "cascade" }),
  item: text().notNull(),
  quantity: integer().notNull(),
  updatedAt: created(),
}, (t) => [primaryKey({ columns: [t.sessionId, t.item] }), check("shared_inventory_quantity", sql`${t.quantity} >= 0`)]);
export const storyChoices = pgTable("story_choices", {
  id: id(),
  sessionId: uuid().notNull().references(() => gameSessions.id, { onDelete: "cascade" }),
  choiceId: text().notNull(),
  optionId: text().notNull(),
  createdAt: created(),
}, (t) => [unique("story_choices_once").on(t.sessionId, t.choiceId)]);
export const collectibles = pgTable("collectibles", {
  campaignId: uuid().notNull().references(() => campaigns.id, { onDelete: "cascade" }),
  keepsakeId: text().notNull(),
  chapterId: smallint().notNull().references(() => chapters.id, { onDelete: "restrict" }),
  foundBy: uuid().references(() => users.id, { onDelete: "set null" }),
  foundAt: created(),
}, (t) => [primaryKey({ columns: [t.campaignId, t.keepsakeId] })]);
export const gameEvents = pgTable("game_events", {
  id: bigserial({ mode: "number" }).primaryKey(),
  sessionId: uuid().notNull().references(() => gameSessions.id, { onDelete: "restrict" }),
  /** Position in the session's own event stream; makes retried writes harmless. */
  n: integer().notNull(),
  userId: uuid().references(() => users.id, { onDelete: "set null" }),
  type: text().notNull(),
  payload: jsonb().notNull().default({}),
  createdAt: created(),
}, (t) => [unique("game_events_order").on(t.sessionId, t.n)]);

/* ---------------------------------------------------------------- Rewards */
export const achievements = pgTable("achievements", {
  id: text().primaryKey(),
  name: text().notNull(),
  description: text().notNull(),
  position: smallint().notNull(),
});
export const playerAchievements = pgTable("player_achievements", {
  userId: uuid().notNull().references(() => users.id, { onDelete: "cascade" }),
  achievementId: text().notNull().references(() => achievements.id, { onDelete: "restrict" }),
  earnedAt: created(),
}, (t) => [primaryKey({ columns: [t.userId, t.achievementId] })]);
export const duoAchievements = pgTable("duo_achievements", {
  duoId: uuid().notNull().references(() => duoPairs.id, { onDelete: "restrict" }),
  achievementId: text().notNull().references(() => achievements.id, { onDelete: "restrict" }),
  sessionId: uuid().references((): AnyPgColumn => gameSessions.id, { onDelete: "set null" }),
  earnedAt: created(),
}, (t) => [primaryKey({ columns: [t.duoId, t.achievementId] })]);

/* ---------------------------------------------------------------- Operations */
export const assetManifest = pgTable("asset_manifest", {
  id: text().primaryKey(),
  kind: text().notNull(),
  path: text().notNull(),
  source: text().notNull(),
  licence: text().notNull(),
  bytes: integer(),
  sha256: text(),
  updatedAt: created(),
}, (t) => [check("asset_manifest_kind", sql`${t.kind} in ('music','ambience','sfx','font','icon','model','image')`)]);
export const auditLogs = pgTable("audit_logs", {
  id: bigserial({ mode: "number" }).primaryKey(),
  userId: uuid().references(() => users.id, { onDelete: "set null" }),
  action: text().notNull(),
  entity: text().notNull(),
  entityId: text(),
  detail: jsonb().notNull().default({}),
  createdAt: created(),
}, (t) => [index("audit_logs_entity").on(t.entity, t.entityId), index("audit_logs_user").on(t.userId, t.createdAt)]);
export const moderationReports = pgTable("moderation_reports", {
  id: id(),
  reporterId: uuid().notNull().references(() => users.id, { onDelete: "restrict" }),
  reportedId: uuid().notNull().references(() => users.id, { onDelete: "restrict" }),
  duoId: uuid().references(() => duoPairs.id, { onDelete: "restrict" }),
  reason: text().notNull(),
  details: text().notNull().default(""),
  status: text().notNull().default("open"),
  createdAt: created(),
  resolvedAt: at(),
}, (t) => [index("moderation_reports_open").on(t.status, t.createdAt), check("moderation_reports_not_self", sql`${t.reporterId} <> ${t.reportedId}`), check("moderation_reports_status", sql`${t.status} in ('open','reviewing','resolved','dismissed')`)]);
