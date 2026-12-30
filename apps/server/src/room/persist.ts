import { KEEPSAKES } from "@tuntun/content";
import { schema as t, sqlTools as q, type Db } from "@tuntun/db";
import type { GameState, Seat } from "@tuntun/engine";

/**
 * Everything a room writes to the database goes through these jobs. They are queued in the room's own storage first
 * and replayed until they succeed, so each one is written to be harmless when it runs twice.
 */
export interface Who { userId: string; seat: Seat }
export type Job =
  | { k: "session"; id: string; campaignId: string; chapter: number; difficulty: GameState["difficulty"]; seed: number; players: Who[] }
  | { k: "checkpoint"; id: string; campaignId: string; stage: string; players: Who[]; state: GameState }
  | { k: "choice"; id: string; campaignId: string; choice: string; option: string }
  | { k: "keepsake"; campaignId: string; keepsake: string; chapter: number; by: string }
  | { k: "events"; id: string; rows: { n: number; userId: string | null; type: string; payload: Record<string, unknown>; at: number }[] }
  | { k: "complete"; id: string; duoId: string; campaignId: string; chapter: number; unlock: number | null; achievements: string[]; outfits: string[]; players: Who[]; state: GameState; at: number }
  | { k: "abandon"; campaignId: string; except: string | null; at: number };

const excluded = (c: string) => q.sql.raw(`excluded.${c}`);
export async function runJob(db: Db, j: Job): Promise<void> {
  const now = new Date();
  switch (j.k) {
    case "session":
      await db.batch([
        db.update(t.gameSessions).set({ status: "abandoned", endedAt: now, updatedAt: now }).where(q.and(q.eq(t.gameSessions.campaignId, j.campaignId), q.eq(t.gameSessions.status, "active"), q.ne(t.gameSessions.id, j.id))),
        db.insert(t.gameSessions).values({ id: j.id, campaignId: j.campaignId, chapterId: j.chapter, difficulty: j.difficulty, seed: j.seed }).onConflictDoNothing(),
        db.insert(t.sessionPlayers).values(j.players.map((p) => ({ sessionId: j.id, userId: p.userId, seat: p.seat }))).onConflictDoNothing(),
        // Only one chapter can be under way: whatever was put aside for this one goes back to how it was.
        db.update(t.chapterProgress).set({ status: q.sql`case when completions > 0 then 'complete' else 'not_started' end::progress_status`, stageId: null, updatedAt: now }).where(q.and(q.eq(t.chapterProgress.campaignId, j.campaignId), q.eq(t.chapterProgress.status, "in_progress"), q.ne(t.chapterProgress.chapterId, j.chapter))),
        db.insert(t.chapterProgress).values({ campaignId: j.campaignId, chapterId: j.chapter, status: "in_progress" }).onConflictDoUpdate({ target: [t.chapterProgress.campaignId, t.chapterProgress.chapterId], set: { status: "in_progress", stageId: null, updatedAt: now } }),
      ]);
      return;
    case "checkpoint": {
      const s = j.state, st = s.stage!;
      const inv = Object.entries(s.inv);
      await db.batch([
        db.insert(t.gameCheckpoints).values({ sessionId: j.id, stageId: j.stage, beat: s.beat, contributedP1: st.contrib[s.roles.p1].length > 0, contributedP2: st.contrib[s.roles.p2].length > 0, state: s }).onConflictDoNothing(),
        db.insert(t.puzzleStates).values({ sessionId: j.id, stageId: j.stage, mechanic: st.kind, state: st.s, mistakes: st.mistakes, solvedAt: now }).onConflictDoUpdate({ target: [t.puzzleStates.sessionId, t.puzzleStates.stageId], set: { state: excluded("state"), mistakes: excluded("mistakes"), solvedAt: now, updatedAt: now } }),
        db.insert(t.playerPositions).values(j.players.map((p) => ({ sessionId: j.id, userId: p.userId, scene: s.pos[p.seat].scene, x: s.pos[p.seat].x, z: s.pos[p.seat].z, heading: s.pos[p.seat].ry }))).onConflictDoUpdate({ target: [t.playerPositions.sessionId, t.playerPositions.userId], set: { scene: excluded("scene"), x: excluded("x"), z: excluded("z"), heading: excluded("heading"), updatedAt: now } }),
        db.update(t.gameSessions).set({ playMs: Math.round(s.gt), mistakes: s.mistakes, updatedAt: now }).where(q.eq(t.gameSessions.id, j.id)),
        db.update(t.chapterProgress).set({ stageId: j.stage, updatedAt: now }).where(q.and(q.eq(t.chapterProgress.campaignId, j.campaignId), q.eq(t.chapterProgress.chapterId, s.chapter))),
        db.update(t.campaigns).set({ journal: s.journal, updatedAt: now }).where(q.eq(t.campaigns.id, j.campaignId)),
        ...j.players.map((p) => db.update(t.sessionPlayers).set({ contributions: s.tally[p.seat].contributions, actions: s.tally[p.seat].actions, hintsUsed: s.tally[p.seat].hints }).where(q.and(q.eq(t.sessionPlayers.sessionId, j.id), q.eq(t.sessionPlayers.userId, p.userId)))),
        ...(inv.length ? [db.insert(t.sharedInventory).values(inv.map(([item, quantity]) => ({ sessionId: j.id, item, quantity }))).onConflictDoUpdate({ target: [t.sharedInventory.sessionId, t.sharedInventory.item], set: { quantity: excluded("quantity"), updatedAt: now } })] : []),
      ]);
      return;
    }
    case "choice":
      await db.batch([
        db.insert(t.storyChoices).values({ sessionId: j.id, choiceId: j.choice, optionId: j.option }).onConflictDoNothing(),
        db.insert(t.storyFlags).values({ campaignId: j.campaignId, key: j.choice, value: j.option }).onConflictDoUpdate({ target: [t.storyFlags.campaignId, t.storyFlags.key], set: { value: j.option, updatedAt: now } }),
      ]);
      return;
    case "keepsake":
      await db.insert(t.collectibles).values({ campaignId: j.campaignId, keepsakeId: j.keepsake, chapterId: j.chapter, foundBy: j.by }).onConflictDoNothing();
      return;
    case "events":
      await db.insert(t.gameEvents).values(j.rows.map((r) => ({ sessionId: j.id, n: r.n, userId: r.userId, type: r.type, payload: r.payload, createdAt: new Date(r.at) }))).onConflictDoNothing();
      return;
    case "complete": {
      const s = j.state, at = new Date(j.at), ms = Math.max(1, Math.round(s.gt)), found = KEEPSAKES.filter((k) => s.keepsakes.includes(k.id));
      // Totals must only be added once: they hang off the session's one-time move from active to complete.
      const first = q.sql`(select status from game_sessions where id = ${j.id}::uuid) = 'active'`;
      await db.batch([
        ...j.players.map((p) => db.update(t.campaignPlayers).set({ contributions: q.sql`contributions + ${s.tally[p.seat].contributions}::int`, actions: q.sql`actions + ${s.tally[p.seat].actions}::int`, hintsUsed: q.sql`hints_used + ${s.tally[p.seat].hints}::int` }).where(q.and(q.eq(t.campaignPlayers.campaignId, j.campaignId), q.eq(t.campaignPlayers.userId, p.userId), first))) as [any, any],
        db.update(t.chapterProgress).set({ completions: q.sql`completions + 1`, status: "complete", bestMs: q.sql`least(coalesce(best_ms, ${ms}::int), ${ms}::int)`, fewestMistakes: q.sql`least(coalesce(fewest_mistakes, ${s.mistakes}::int), ${s.mistakes}::int)`, firstCompletedAt: q.sql`coalesce(first_completed_at, ${at.toISOString()}::timestamptz)`, updatedAt: now }).where(q.and(q.eq(t.chapterProgress.campaignId, j.campaignId), q.eq(t.chapterProgress.chapterId, j.chapter), first)),
        ...j.players.map((p) => db.update(t.sessionPlayers).set({ contributions: s.tally[p.seat].contributions, actions: s.tally[p.seat].actions, hintsUsed: s.tally[p.seat].hints }).where(q.and(q.eq(t.sessionPlayers.sessionId, j.id), q.eq(t.sessionPlayers.userId, p.userId)))),
        db.update(t.gameSessions).set({ status: "complete", endedAt: at, playMs: ms, mistakes: s.mistakes, updatedAt: now }).where(q.and(q.eq(t.gameSessions.id, j.id), q.eq(t.gameSessions.status, "active"))),
        db.update(t.campaigns).set({ journal: s.journal, updatedAt: now }).where(q.eq(t.campaigns.id, j.campaignId)),
        // Each one was saved when it was found. This fills in any whose own save was lost along with the room; who found it is then unknown.
        ...(found.length ? [db.insert(t.collectibles).values(found.map((k) => ({ campaignId: j.campaignId, keepsakeId: k.id, chapterId: k.chapter }))).onConflictDoNothing()] : []),
        ...(j.unlock ? [db.insert(t.chapterUnlocks).values({ campaignId: j.campaignId, chapterId: j.unlock }).onConflictDoNothing()] : []),
        ...(j.achievements.length ? [
          db.insert(t.duoAchievements).values(j.achievements.map((a) => ({ duoId: j.duoId, achievementId: a, sessionId: j.id }))).onConflictDoNothing(),
          db.insert(t.playerAchievements).values(j.players.flatMap((p) => j.achievements.map((a) => ({ userId: p.userId, achievementId: a })))).onConflictDoNothing(),
        ] : []),
        ...(j.outfits.length ? [db.insert(t.characterUnlocks).values(j.players.flatMap((p) => j.outfits.map((o) => ({ userId: p.userId, outfitId: o })))).onConflictDoNothing()] : []),
      ]);
      return;
    }
    case "abandon":
      await db.update(t.gameSessions).set({ status: "abandoned", endedAt: new Date(j.at), updatedAt: now }).where(q.and(q.eq(t.gameSessions.campaignId, j.campaignId), q.eq(t.gameSessions.status, "active"), j.except ? q.ne(t.gameSessions.id, j.except) : undefined));
  }
}
