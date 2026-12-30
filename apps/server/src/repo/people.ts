import { schema as t, sqlTools as q, type Db } from "@tuntun/db";
import { DEFAULT_LOOK, DEFAULT_SETTINGS, OUTFITS, withDefaults, type Look, type Me, type PublicPlayer } from "@tuntun/protocol";

const A = ["brass", "quiet", "salt", "amber", "copper", "misty", "lucky", "windy", "velvet", "crooked", "gentle", "marble", "paper", "silver", "sleepy", "stormy"];
const B = ["heron", "lantern", "teapot", "anchor", "kettle", "gull", "compass", "beacon", "otter", "button", "thimble", "fiddle", "harbour", "puffin", "pebble", "wren"];
export function makeHandle() {
  const r = crypto.getRandomValues(new Uint16Array(3));
  return `${A[r[0] % A.length]}-${B[r[1] % B.length]}-${100 + (r[2] % 9900)}`;
}
type CustomRow = typeof t.characterCustomizations.$inferSelect;
export const lookOf = (r: CustomRow | null | undefined): Look => (r ? { build: r.build, height: r.height, skin: r.skin, hair: r.hair, hairColour: r.hairColour, face: r.face, accent: r.accent, extra: r.extra, outfit: r.outfitId } : DEFAULT_LOOK);
const lookRow = (l: Look) => ({ build: l.build, height: l.height, skin: l.skin, hair: l.hair, hairColour: l.hairColour, face: l.face, accent: l.accent, extra: l.extra, outfitId: l.outfit });

export async function createUser(db: Db, o: { email: string | null; passwordHash: string | null; name: string }) {
  const id = crypto.randomUUID();
  await db.batch([
    db.insert(t.users).values({ id, email: o.email, passwordHash: o.passwordHash, lastSeenAt: new Date() }),
    db.insert(t.playerProfiles).values({ userId: id, handle: makeHandle(), displayName: o.name }),
    db.insert(t.playerSettings).values({ userId: id, settings: DEFAULT_SETTINGS }),
    db.insert(t.characterCustomizations).values({ userId: id, ...lookRow(DEFAULT_LOOK) }),
  ]);
  return id;
}
export async function loadMe(db: Db, userId: string): Promise<Me | null> {
  const [rows, unlocks, earned] = await db.batch([
    db.select().from(t.users).innerJoin(t.playerProfiles, q.eq(t.playerProfiles.userId, t.users.id)).leftJoin(t.playerSettings, q.eq(t.playerSettings.userId, t.users.id)).leftJoin(t.characterCustomizations, q.eq(t.characterCustomizations.userId, t.users.id)).where(q.eq(t.users.id, userId)),
    db.select({ id: t.characterUnlocks.outfitId }).from(t.characterUnlocks).where(q.eq(t.characterUnlocks.userId, userId)),
    db.select({ id: t.playerAchievements.achievementId }).from(t.playerAchievements).where(q.eq(t.playerAchievements.userId, userId)),
  ]);
  const r = rows[0];
  if (!r) return null;
  return {
    id: userId, name: r.player_profiles.displayName, handle: r.player_profiles.handle, pronouns: r.player_profiles.pronouns, email: r.users.email, guest: r.users.email === null,
    look: lookOf(r.character_customizations), settings: withDefaults(r.player_settings?.settings), achievements: earned.map((x) => x.id),
    outfits: [...OUTFITS.filter((o) => !o.unlock).map((o) => o.id), ...unlocks.map((u) => u.id)],
  };
}
export async function publicPlayers(db: Db, ids: string[]): Promise<Map<string, PublicPlayer & { lastSeen: string | null }>> {
  if (!ids.length) return new Map();
  const rows = await db.select().from(t.playerProfiles).innerJoin(t.users, q.eq(t.users.id, t.playerProfiles.userId)).leftJoin(t.characterCustomizations, q.eq(t.characterCustomizations.userId, t.playerProfiles.userId)).where(q.inArray(t.playerProfiles.userId, ids));
  return new Map(rows.map((r) => [r.users.id, { id: r.users.id, name: r.player_profiles.displayName, handle: r.player_profiles.handle, pronouns: r.player_profiles.pronouns, look: lookOf(r.character_customizations), lastSeen: r.users.lastSeenAt?.toISOString() ?? null }]));
}
export const saveLook = (db: Db, userId: string, look: Look) =>
  db.insert(t.characterCustomizations).values({ userId, ...lookRow(look) }).onConflictDoUpdate({ target: t.characterCustomizations.userId, set: { ...lookRow(look), updatedAt: new Date() } });
