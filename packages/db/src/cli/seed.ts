import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { sql } from "drizzle-orm";
import { ACHIEVEMENTS, CHAPTER_REGISTRY } from "@tuntun/content";
import { OUTFITS } from "@tuntun/protocol";
import { connect, schema as t } from "../index";
import { databaseUrl } from "./env";

/** Safe to run any number of times: reference data only, always upserted, never deleted. */
const db = connect(databaseUrl());
const set = (...cols: string[]) => Object.fromEntries(cols.map((c) => [c, sql.raw(`excluded.${c.replace(/[A-Z]/g, (x) => `_${x.toLowerCase()}`)}`)]));

await db.batch([
  db.insert(t.chapters).values(CHAPTER_REGISTRY.map((c) => ({ id: c.number, slug: c.id, title: c.title, status: c.status }))).onConflictDoUpdate({ target: t.chapters.id, set: set("slug", "title", "status") }),
  db.insert(t.chapterMetadata).values(CHAPTER_REGISTRY.map((c) => ({ chapterId: c.number, category: c.category, premise: c.premise, connection: c.connection, plannedAssets: c.plannedAssets, mapX: c.station.x, mapY: c.station.y }))).onConflictDoUpdate({ target: t.chapterMetadata.chapterId, set: set("category", "premise", "connection", "plannedAssets", "mapX", "mapY") }),
  db.insert(t.chapterCatalog).values(CHAPTER_REGISTRY.map((c) => ({ release: "1", chapterId: c.number, position: c.number, requiresChapterId: c.number > 1 ? c.number - 1 : null }))).onConflictDoUpdate({ target: [t.chapterCatalog.release, t.chapterCatalog.chapterId], set: set("position", "requiresChapterId") }),
  db.insert(t.achievements).values(ACHIEVEMENTS.map((a, i) => ({ id: a.id, name: a.name, description: a.text, position: i }))).onConflictDoUpdate({ target: t.achievements.id, set: set("name", "description", "position") }),
  db.insert(t.characterOutfits).values(OUTFITS.map((o, i) => ({ id: o.id, name: o.name, blurb: o.blurb, unlockAchievementId: o.unlock, position: i }))).onConflictDoUpdate({ target: t.characterOutfits.id, set: set("name", "blurb", "unlockAchievementId", "position") }),
]);
const manifest = fileURLToPath(new URL("../../../../apps/game/assets/manifest.json", import.meta.url));
let assets = 0;
if (existsSync(manifest)) {
  const rows = JSON.parse(readFileSync(manifest, "utf8")).assets as (typeof t.assetManifest.$inferInsert)[];
  for (let i = 0; i < rows.length; i += 100) await db.insert(t.assetManifest).values(rows.slice(i, i + 100)).onConflictDoUpdate({ target: t.assetManifest.id, set: set("kind", "path", "source", "licence", "bytes", "sha256") });
  assets = rows.length;
}
console.log(`Seeded ${CHAPTER_REGISTRY.length} chapters, ${ACHIEVEMENTS.length} achievements, ${OUTFITS.length} outfits, ${assets} assets.`);
