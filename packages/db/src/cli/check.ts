import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
/** Applies every migration, in order, to a brand-new Postgres (in WebAssembly) and checks the result. */
const dir = fileURLToPath(new URL("../../drizzle/", import.meta.url));
const journal = JSON.parse(readFileSync(`${dir}meta/_journal.json`, "utf8")) as { entries: { tag: string }[] };
const pg = new PGlite();
for (const { tag } of journal.entries) {
  await pg.exec(readFileSync(`${dir}${tag}.sql`, "utf8"));
  console.log(`applied ${tag}`);
}
const REQUIRED = "users user_sessions player_profiles player_settings duo_pairs duo_invitations duo_members campaigns campaign_players chapters chapter_unlocks chapter_progress story_flags story_choices game_sessions session_players game_checkpoints player_positions puzzle_states shared_inventory collectibles game_events character_customizations character_outfits character_unlocks achievements player_achievements duo_achievements chapter_catalog chapter_metadata asset_manifest audit_logs moderation_reports authentication_events".split(" ");
const { rows } = await pg.query<{ table_name: string }>("select table_name from information_schema.tables where table_schema='public'");
const have = new Set(rows.map((r) => r.table_name));
const missing = REQUIRED.filter((t) => !have.has(t));
if (missing.length) { console.error(`Missing tables: ${missing.join(", ")}`); process.exit(1); }
console.log(`${REQUIRED.length} required tables present.`);
await pg.close();
