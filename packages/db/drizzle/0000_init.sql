CREATE TYPE "public"."chapter_status" AS ENUM('playable', 'upcoming');--> statement-breakpoint
CREATE TYPE "public"."difficulty" AS ENUM('casual', 'adventure', 'challenge');--> statement-breakpoint
CREATE TYPE "public"."invite_status" AS ENUM('pending', 'accepted', 'rejected', 'revoked');--> statement-breakpoint
CREATE TYPE "public"."progress_status" AS ENUM('not_started', 'in_progress', 'complete');--> statement-breakpoint
CREATE TYPE "public"."seat" AS ENUM('p1', 'p2');--> statement-breakpoint
CREATE TYPE "public"."session_status" AS ENUM('active', 'complete', 'abandoned');--> statement-breakpoint
CREATE TABLE "achievements" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"position" smallint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "asset_manifest" (
	"id" text PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"path" text NOT NULL,
	"source" text NOT NULL,
	"licence" text NOT NULL,
	"bytes" integer,
	"sha256" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "asset_manifest_kind" CHECK ("asset_manifest"."kind" in ('music','ambience','sfx','font','icon','model','image'))
);
--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"user_id" uuid,
	"action" text NOT NULL,
	"entity" text NOT NULL,
	"entity_id" text,
	"detail" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "authentication_events" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"user_id" uuid,
	"kind" text NOT NULL,
	"success" boolean NOT NULL,
	"subject_hash" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "campaign_players" (
	"campaign_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"seat" "seat" NOT NULL,
	"contributions" integer DEFAULT 0 NOT NULL,
	"actions" integer DEFAULT 0 NOT NULL,
	"hints_used" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "campaign_players_campaign_id_user_id_pk" PRIMARY KEY("campaign_id","user_id"),
	CONSTRAINT "campaign_players_seat" UNIQUE("campaign_id","seat"),
	CONSTRAINT "campaign_players_counts" CHECK ("campaign_players"."contributions" >= 0 and "campaign_players"."actions" >= 0 and "campaign_players"."hints_used" >= 0)
);
--> statement-breakpoint
CREATE TABLE "campaigns" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"duo_id" uuid NOT NULL,
	"journal" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"archived_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "chapter_catalog" (
	"release" text NOT NULL,
	"chapter_id" smallint NOT NULL,
	"position" smallint NOT NULL,
	"requires_chapter_id" smallint,
	"published_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chapter_catalog_release_chapter_id_pk" PRIMARY KEY("release","chapter_id"),
	CONSTRAINT "chapter_catalog_position" UNIQUE("release","position")
);
--> statement-breakpoint
CREATE TABLE "chapter_metadata" (
	"chapter_id" smallint PRIMARY KEY NOT NULL,
	"category" text NOT NULL,
	"premise" text NOT NULL,
	"connection" text NOT NULL,
	"planned_assets" jsonb NOT NULL,
	"map_x" real NOT NULL,
	"map_y" real NOT NULL
);
--> statement-breakpoint
CREATE TABLE "chapter_progress" (
	"campaign_id" uuid NOT NULL,
	"chapter_id" smallint NOT NULL,
	"status" "progress_status" DEFAULT 'not_started' NOT NULL,
	"stage_id" text,
	"completions" integer DEFAULT 0 NOT NULL,
	"best_ms" integer,
	"fewest_mistakes" integer,
	"first_completed_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chapter_progress_campaign_id_chapter_id_pk" PRIMARY KEY("campaign_id","chapter_id"),
	CONSTRAINT "chapter_progress_counts" CHECK ("chapter_progress"."completions" >= 0 and ("chapter_progress"."best_ms" is null or "chapter_progress"."best_ms" > 0) and ("chapter_progress"."fewest_mistakes" is null or "chapter_progress"."fewest_mistakes" >= 0)),
	CONSTRAINT "chapter_progress_complete_has_date" CHECK ("chapter_progress"."completions" = 0 or "chapter_progress"."first_completed_at" is not null)
);
--> statement-breakpoint
CREATE TABLE "chapter_unlocks" (
	"campaign_id" uuid NOT NULL,
	"chapter_id" smallint NOT NULL,
	"unlocked_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chapter_unlocks_campaign_id_chapter_id_pk" PRIMARY KEY("campaign_id","chapter_id")
);
--> statement-breakpoint
CREATE TABLE "chapters" (
	"id" smallint PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"status" "chapter_status" NOT NULL,
	CONSTRAINT "chapters_slug_unique" UNIQUE("slug"),
	CONSTRAINT "chapters_range" CHECK ("chapters"."id" between 1 and 18)
);
--> statement-breakpoint
CREATE TABLE "character_customizations" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"build" smallint NOT NULL,
	"height" smallint NOT NULL,
	"skin" smallint NOT NULL,
	"hair" smallint NOT NULL,
	"hair_colour" smallint NOT NULL,
	"face" smallint NOT NULL,
	"accent" smallint NOT NULL,
	"extra" smallint NOT NULL,
	"outfit_id" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "character_customizations_ranges" CHECK ("character_customizations"."build" between 0 and 9 and "character_customizations"."height" between 0 and 9 and "character_customizations"."skin" between 0 and 19 and "character_customizations"."hair" between 0 and 19 and "character_customizations"."hair_colour" between 0 and 19 and "character_customizations"."face" between 0 and 9 and "character_customizations"."accent" between 0 and 19 and "character_customizations"."extra" between 0 and 19)
);
--> statement-breakpoint
CREATE TABLE "character_outfits" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"blurb" text NOT NULL,
	"unlock_achievement_id" text,
	"position" smallint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "character_unlocks" (
	"user_id" uuid NOT NULL,
	"outfit_id" text NOT NULL,
	"unlocked_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "character_unlocks_user_id_outfit_id_pk" PRIMARY KEY("user_id","outfit_id")
);
--> statement-breakpoint
CREATE TABLE "collectibles" (
	"campaign_id" uuid NOT NULL,
	"keepsake_id" text NOT NULL,
	"chapter_id" smallint NOT NULL,
	"found_by" uuid,
	"found_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "collectibles_campaign_id_keepsake_id_pk" PRIMARY KEY("campaign_id","keepsake_id")
);
--> statement-breakpoint
CREATE TABLE "duo_achievements" (
	"duo_id" uuid NOT NULL,
	"achievement_id" text NOT NULL,
	"session_id" uuid,
	"earned_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "duo_achievements_duo_id_achievement_id_pk" PRIMARY KEY("duo_id","achievement_id")
);
--> statement-breakpoint
CREATE TABLE "duo_invitations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"duo_id" uuid NOT NULL,
	"code" text NOT NULL,
	"created_by" uuid NOT NULL,
	"invitee_id" uuid,
	"status" "invite_status" DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"responded_at" timestamp with time zone,
	CONSTRAINT "duo_invitations_code_unique" UNIQUE("code"),
	CONSTRAINT "duo_invitations_code_shape" CHECK ("duo_invitations"."code" ~ '^[A-Z2-9]{8}$'),
	CONSTRAINT "duo_invitations_not_self" CHECK ("duo_invitations"."invitee_id" is null or "duo_invitations"."invitee_id" <> "duo_invitations"."created_by")
);
--> statement-breakpoint
CREATE TABLE "duo_members" (
	"duo_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"seat" "seat" NOT NULL,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL,
	"left_at" timestamp with time zone,
	CONSTRAINT "duo_members_duo_id_user_id_pk" PRIMARY KEY("duo_id","user_id"),
	CONSTRAINT "duo_members_one_per_seat" UNIQUE("duo_id","seat")
);
--> statement-breakpoint
CREATE TABLE "duo_pairs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_by" uuid NOT NULL,
	"voice_meeting_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"archived_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "game_checkpoints" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"stage_id" text NOT NULL,
	"beat" smallint NOT NULL,
	"contributed_p_1" boolean NOT NULL,
	"contributed_p_2" boolean NOT NULL,
	"state" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "game_checkpoints_stage" UNIQUE("session_id","stage_id"),
	CONSTRAINT "game_checkpoints_both" CHECK ("game_checkpoints"."contributed_p_1" and "game_checkpoints"."contributed_p_2")
);
--> statement-breakpoint
CREATE TABLE "game_events" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"session_id" uuid NOT NULL,
	"n" integer NOT NULL,
	"user_id" uuid,
	"type" text NOT NULL,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "game_events_order" UNIQUE("session_id","n")
);
--> statement-breakpoint
CREATE TABLE "game_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"campaign_id" uuid NOT NULL,
	"chapter_id" smallint NOT NULL,
	"status" "session_status" DEFAULT 'active' NOT NULL,
	"difficulty" "difficulty" NOT NULL,
	"seed" integer NOT NULL,
	"play_ms" integer DEFAULT 0 NOT NULL,
	"mistakes" integer DEFAULT 0 NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ended_at" timestamp with time zone,
	CONSTRAINT "game_sessions_ended" CHECK (("game_sessions"."status" = 'active') = ("game_sessions"."ended_at" is null))
);
--> statement-breakpoint
CREATE TABLE "moderation_reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reporter_id" uuid NOT NULL,
	"reported_id" uuid NOT NULL,
	"duo_id" uuid,
	"reason" text NOT NULL,
	"details" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone,
	CONSTRAINT "moderation_reports_not_self" CHECK ("moderation_reports"."reporter_id" <> "moderation_reports"."reported_id"),
	CONSTRAINT "moderation_reports_status" CHECK ("moderation_reports"."status" in ('open','reviewing','resolved','dismissed'))
);
--> statement-breakpoint
CREATE TABLE "player_achievements" (
	"user_id" uuid NOT NULL,
	"achievement_id" text NOT NULL,
	"earned_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "player_achievements_user_id_achievement_id_pk" PRIMARY KEY("user_id","achievement_id")
);
--> statement-breakpoint
CREATE TABLE "player_positions" (
	"session_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"scene" text NOT NULL,
	"x" real NOT NULL,
	"z" real NOT NULL,
	"heading" real NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "player_positions_session_id_user_id_pk" PRIMARY KEY("session_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "player_profiles" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"handle" text NOT NULL,
	"display_name" text NOT NULL,
	"pronouns" text DEFAULT 'they/them' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "player_profiles_handle_unique" UNIQUE("handle"),
	CONSTRAINT "player_profiles_name_length" CHECK (char_length("player_profiles"."display_name") between 1 and 20)
);
--> statement-breakpoint
CREATE TABLE "player_settings" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"settings" jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "puzzle_states" (
	"session_id" uuid NOT NULL,
	"stage_id" text NOT NULL,
	"mechanic" text NOT NULL,
	"state" jsonb NOT NULL,
	"mistakes" integer DEFAULT 0 NOT NULL,
	"solved_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "puzzle_states_session_id_stage_id_pk" PRIMARY KEY("session_id","stage_id")
);
--> statement-breakpoint
CREATE TABLE "session_players" (
	"session_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"seat" "seat" NOT NULL,
	"contributions" integer DEFAULT 0 NOT NULL,
	"actions" integer DEFAULT 0 NOT NULL,
	"hints_used" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "session_players_session_id_user_id_pk" PRIMARY KEY("session_id","user_id"),
	CONSTRAINT "session_players_seat" UNIQUE("session_id","seat")
);
--> statement-breakpoint
CREATE TABLE "shared_inventory" (
	"session_id" uuid NOT NULL,
	"item" text NOT NULL,
	"quantity" integer NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "shared_inventory_session_id_item_pk" PRIMARY KEY("session_id","item"),
	CONSTRAINT "shared_inventory_quantity" CHECK ("shared_inventory"."quantity" >= 0)
);
--> statement-breakpoint
CREATE TABLE "story_choices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"choice_id" text NOT NULL,
	"option_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "story_choices_once" UNIQUE("session_id","choice_id")
);
--> statement-breakpoint
CREATE TABLE "story_flags" (
	"campaign_id" uuid NOT NULL,
	"key" text NOT NULL,
	"value" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "story_flags_campaign_id_key_pk" PRIMARY KEY("campaign_id","key")
);
--> statement-breakpoint
CREATE TABLE "user_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"client" text DEFAULT 'web' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "user_sessions_tokenHash_unique" UNIQUE("token_hash"),
	CONSTRAINT "user_sessions_client" CHECK ("user_sessions"."client" in ('web','native'))
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text,
	"password_hash" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "users_email_lower" CHECK ("users"."email" = lower("users"."email")),
	CONSTRAINT "users_credentials_together" CHECK (("users"."email" is null) = ("users"."password_hash" is null))
);
--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "authentication_events" ADD CONSTRAINT "authentication_events_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "campaign_players" ADD CONSTRAINT "campaign_players_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "campaign_players" ADD CONSTRAINT "campaign_players_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "campaigns" ADD CONSTRAINT "campaigns_duo_id_duo_pairs_id_fk" FOREIGN KEY ("duo_id") REFERENCES "public"."duo_pairs"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chapter_catalog" ADD CONSTRAINT "chapter_catalog_chapter_id_chapters_id_fk" FOREIGN KEY ("chapter_id") REFERENCES "public"."chapters"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chapter_catalog" ADD CONSTRAINT "chapter_catalog_requires_chapter_id_chapters_id_fk" FOREIGN KEY ("requires_chapter_id") REFERENCES "public"."chapters"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chapter_metadata" ADD CONSTRAINT "chapter_metadata_chapter_id_chapters_id_fk" FOREIGN KEY ("chapter_id") REFERENCES "public"."chapters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chapter_progress" ADD CONSTRAINT "chapter_progress_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chapter_progress" ADD CONSTRAINT "chapter_progress_chapter_id_chapters_id_fk" FOREIGN KEY ("chapter_id") REFERENCES "public"."chapters"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chapter_unlocks" ADD CONSTRAINT "chapter_unlocks_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chapter_unlocks" ADD CONSTRAINT "chapter_unlocks_chapter_id_chapters_id_fk" FOREIGN KEY ("chapter_id") REFERENCES "public"."chapters"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "character_customizations" ADD CONSTRAINT "character_customizations_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "character_customizations" ADD CONSTRAINT "character_customizations_outfit_id_character_outfits_id_fk" FOREIGN KEY ("outfit_id") REFERENCES "public"."character_outfits"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "character_outfits" ADD CONSTRAINT "character_outfits_unlock_achievement_id_achievements_id_fk" FOREIGN KEY ("unlock_achievement_id") REFERENCES "public"."achievements"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "character_unlocks" ADD CONSTRAINT "character_unlocks_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "character_unlocks" ADD CONSTRAINT "character_unlocks_outfit_id_character_outfits_id_fk" FOREIGN KEY ("outfit_id") REFERENCES "public"."character_outfits"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collectibles" ADD CONSTRAINT "collectibles_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collectibles" ADD CONSTRAINT "collectibles_chapter_id_chapters_id_fk" FOREIGN KEY ("chapter_id") REFERENCES "public"."chapters"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collectibles" ADD CONSTRAINT "collectibles_found_by_users_id_fk" FOREIGN KEY ("found_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "duo_achievements" ADD CONSTRAINT "duo_achievements_duo_id_duo_pairs_id_fk" FOREIGN KEY ("duo_id") REFERENCES "public"."duo_pairs"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "duo_achievements" ADD CONSTRAINT "duo_achievements_achievement_id_achievements_id_fk" FOREIGN KEY ("achievement_id") REFERENCES "public"."achievements"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "duo_achievements" ADD CONSTRAINT "duo_achievements_session_id_game_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."game_sessions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "duo_invitations" ADD CONSTRAINT "duo_invitations_duo_id_duo_pairs_id_fk" FOREIGN KEY ("duo_id") REFERENCES "public"."duo_pairs"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "duo_invitations" ADD CONSTRAINT "duo_invitations_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "duo_invitations" ADD CONSTRAINT "duo_invitations_invitee_id_users_id_fk" FOREIGN KEY ("invitee_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "duo_members" ADD CONSTRAINT "duo_members_duo_id_duo_pairs_id_fk" FOREIGN KEY ("duo_id") REFERENCES "public"."duo_pairs"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "duo_members" ADD CONSTRAINT "duo_members_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "duo_pairs" ADD CONSTRAINT "duo_pairs_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_checkpoints" ADD CONSTRAINT "game_checkpoints_session_id_game_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."game_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_events" ADD CONSTRAINT "game_events_session_id_game_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."game_sessions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_events" ADD CONSTRAINT "game_events_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_sessions" ADD CONSTRAINT "game_sessions_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_sessions" ADD CONSTRAINT "game_sessions_chapter_id_chapters_id_fk" FOREIGN KEY ("chapter_id") REFERENCES "public"."chapters"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "moderation_reports" ADD CONSTRAINT "moderation_reports_reporter_id_users_id_fk" FOREIGN KEY ("reporter_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "moderation_reports" ADD CONSTRAINT "moderation_reports_reported_id_users_id_fk" FOREIGN KEY ("reported_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "moderation_reports" ADD CONSTRAINT "moderation_reports_duo_id_duo_pairs_id_fk" FOREIGN KEY ("duo_id") REFERENCES "public"."duo_pairs"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player_achievements" ADD CONSTRAINT "player_achievements_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player_achievements" ADD CONSTRAINT "player_achievements_achievement_id_achievements_id_fk" FOREIGN KEY ("achievement_id") REFERENCES "public"."achievements"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player_positions" ADD CONSTRAINT "player_positions_session_id_game_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."game_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player_positions" ADD CONSTRAINT "player_positions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player_profiles" ADD CONSTRAINT "player_profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player_settings" ADD CONSTRAINT "player_settings_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "puzzle_states" ADD CONSTRAINT "puzzle_states_session_id_game_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."game_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session_players" ADD CONSTRAINT "session_players_session_id_game_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."game_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session_players" ADD CONSTRAINT "session_players_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shared_inventory" ADD CONSTRAINT "shared_inventory_session_id_game_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."game_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_choices" ADD CONSTRAINT "story_choices_session_id_game_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."game_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_flags" ADD CONSTRAINT "story_flags_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_sessions" ADD CONSTRAINT "user_sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "audit_logs_entity" ON "audit_logs" USING btree ("entity","entity_id");--> statement-breakpoint
CREATE INDEX "audit_logs_user" ON "audit_logs" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "authentication_events_user" ON "authentication_events" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "authentication_events_subject" ON "authentication_events" USING btree ("subject_hash","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "campaigns_one_live_per_duo" ON "campaigns" USING btree ("duo_id") WHERE "campaigns"."archived_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "duo_invitations_one_open" ON "duo_invitations" USING btree ("duo_id") WHERE "duo_invitations"."status" = 'pending';--> statement-breakpoint
CREATE INDEX "duo_invitations_invitee" ON "duo_invitations" USING btree ("invitee_id","status");--> statement-breakpoint
CREATE INDEX "duo_members_user" ON "duo_members" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "game_sessions_one_active" ON "game_sessions" USING btree ("campaign_id") WHERE "game_sessions"."status" = 'active';--> statement-breakpoint
CREATE INDEX "game_sessions_campaign" ON "game_sessions" USING btree ("campaign_id","started_at");--> statement-breakpoint
CREATE INDEX "moderation_reports_open" ON "moderation_reports" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "user_sessions_user" ON "user_sessions" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_live" ON "users" USING btree ("email") WHERE "users"."deleted_at" is null;