import { schema as t, sqlTools as q, type Db } from "@tuntun/db";
import { CHAPTER_REGISTRY } from "@tuntun/content";
import type { CampaignView, ChapterCard } from "@tuntun/protocol";
import type { GameState, Seat } from "@tuntun/engine";
import { inviteCode } from "../crypto";
import { Fail, pgCode } from "../http";

export const INVITE_DAYS = 7;
const NUMBER_MINUTES = 30;
export const isNumber = (code: string) => /^\d{2}$/.test(code.trim());
const inDays = (n: number) => new Date(Date.now() + n * 86400_000);

export async function createDuo(db: Db, userId: string, inviteeId: string | null) {
  const duoId = crypto.randomUUID(), campaignId = crypto.randomUUID(), code = inviteCode();
  await db.batch([
    db.insert(t.duoPairs).values({ id: duoId, createdBy: userId }),
    db.insert(t.duoMembers).values({ duoId, userId, seat: "p1" }),
    db.insert(t.campaigns).values({ id: campaignId, duoId }),
    db.insert(t.campaignPlayers).values({ campaignId, userId, seat: "p1" }),
    db.insert(t.chapterUnlocks).values({ campaignId, chapterId: 1 }),
    db.insert(t.duoInvitations).values({ duoId, code, createdBy: userId, inviteeId, expiresAt: inDays(INVITE_DAYS) }),
    db.insert(t.auditLogs).values({ userId, action: "duo.create", entity: "duo", entityId: duoId }),
  ]);
  return { duoId, code };
}
/** Replace any open invitation with a fresh one. */
export async function renewInvite(db: Db, duoId: string, userId: string, inviteeId: string | null) {
  const code = inviteCode();
  await db.batch([
    db.update(t.duoInvitations).set({ status: "revoked", respondedAt: new Date() }).where(q.and(q.eq(t.duoInvitations.duoId, duoId), q.eq(t.duoInvitations.status, "pending"))),
    db.insert(t.duoInvitations).values({ duoId, code, createdBy: userId, inviteeId, expiresAt: inDays(INVITE_DAYS) }),
  ]);
  return code;
}
/** Lend this journey's open invitation a two-digit number, or let it keep the one it has for longer. Null when all ninety are out. */
export async function lendNumber(db: Db, duoId: string): Promise<{ number: string | null; until: string | null }> {
  const inv = t.duoInvitations, now = new Date(), until = new Date(now.getTime() + NUMBER_MINUTES * 60_000);
  const [, taken, [mine]] = await db.batch([
    db.update(inv).set({ number: null, numberUntil: null }).where(q.and(q.ne(inv.duoId, duoId), q.lt(inv.numberUntil, now))),
    db.select({ number: inv.number }).from(inv).where(q.and(q.eq(inv.status, "pending"), q.isNotNull(inv.number))),
    db.select({ id: inv.id, number: inv.number }).from(inv).where(q.and(q.eq(inv.duoId, duoId), q.eq(inv.status, "pending"), q.gt(inv.expiresAt, now))),
  ]);
  if (!mine) throw new Fail(410, "INVITE_EXPIRED", "That invitation has expired. Make a new one.");
  const used = new Set(taken.map((x) => x.number)), free = Array.from({ length: 90 }, (_, i) => String(i + 10)).filter((n) => !used.has(n));
  const order = crypto.getRandomValues(new Uint32Array(6));
  for (const number of mine.number ? [mine.number] : [...order].flatMap((r) => (free.length ? free.splice(r % free.length, 1) : []))) {
    // Somebody else may be given the same number at the same moment: the database lets only one of them have it.
    try { await db.update(inv).set({ number, numberUntil: until }).where(q.eq(inv.id, mine.id)); return { number, until: until.toISOString() }; } catch (e) { if (pgCode(e) !== "23505") throw e; }
  }
  return { number: null, until: null };
}
/** The caller's place in a live duo, or a 404 that does not reveal whether the duo exists. */
export async function membership(db: Db, duoId: string, userId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(duoId)) throw new Fail(404, "NOT_FOUND", "We could not find that journey.");
  const rows = await db.select({ userId: t.duoMembers.userId, seat: t.duoMembers.seat, voice: t.duoPairs.voiceMeetingId })
    .from(t.duoMembers).innerJoin(t.duoPairs, q.eq(t.duoPairs.id, t.duoMembers.duoId))
    .where(q.and(q.eq(t.duoMembers.duoId, duoId), q.isNull(t.duoMembers.leftAt), q.isNull(t.duoPairs.archivedAt)));
  const me = rows.find((r) => r.userId === userId);
  if (!me) throw new Fail(404, "NOT_FOUND", "We could not find that journey.");
  return { seat: me.seat as Seat, members: rows.map((r) => ({ userId: r.userId, seat: r.seat as Seat })), voiceMeetingId: me.voice };
}
export async function findInvite(db: Db, code: string) {
  if (isNumber(code)) {
    const inv = t.duoInvitations, [row] = await db.select().from(inv).innerJoin(t.duoPairs, q.eq(t.duoPairs.id, inv.duoId)).where(q.and(q.eq(inv.number, code.trim()), q.eq(inv.status, "pending"), q.gt(inv.numberUntil, new Date()), q.gt(inv.expiresAt, new Date()), q.isNull(t.duoPairs.archivedAt)));
    if (!row) throw new Fail(404, "NO_INVITE", "Nobody is waiting behind that number. Check it with your partner.");
    return row.duo_invitations;
  }
  const [row] = await db.select().from(t.duoInvitations).innerJoin(t.duoPairs, q.eq(t.duoPairs.id, t.duoInvitations.duoId)).where(q.eq(t.duoInvitations.code, code.trim().toUpperCase()));
  if (!row) throw new Fail(404, "NO_INVITE", "That code does not match an invitation. Check it with your partner.");
  const i = row.duo_invitations;
  if (i.status !== "pending" || row.duo_pairs.archivedAt) throw new Fail(410, "INVITE_USED", "That invitation has already been used or withdrawn.");
  if (i.expiresAt < new Date()) throw new Fail(410, "INVITE_EXPIRED", "That invitation has expired. Ask your partner for a new one.");
  return i;
}
type Invite = typeof t.duoInvitations.$inferSelect;
export function mayJoin(i: Invite, userId: string) {
  if (i.createdBy === userId) throw new Fail(409, "OWN_INVITE", "This is your own invitation. Send it to somebody else.");
  if (i.inviteeId && i.inviteeId !== userId) throw new Fail(403, "NOT_FOR_YOU", "That invitation was sent to somebody else.");
}
/** The open invitation of a journey, for letting in somebody who knocked. */
export async function openInvite(db: Db, duoId: string): Promise<Invite> {
  const inv = t.duoInvitations, [i] = await db.select().from(inv).where(q.and(q.eq(inv.duoId, duoId), q.eq(inv.status, "pending"), q.gt(inv.expiresAt, new Date())));
  if (!i) throw new Fail(410, "INVITE_USED", "That invitation has already been used or withdrawn.");
  return i;
}
export async function seatPartner(db: Db, i: Invite, userId: string) {
  mayJoin(i, userId);
  // One transaction: the seat constraint makes a race between two people safe, and the loser's changes all roll back.
  await db.batch([
    db.insert(t.duoMembers).values({ duoId: i.duoId, userId, seat: "p2" }),
    db.insert(t.campaignPlayers).select(db.select({ campaignId: t.campaigns.id, userId: q.sql<string>`${userId}::uuid`.as("user_id"), seat: q.sql<"p2">`'p2'::seat`.as("seat"), contributions: q.sql<number>`0`.as("contributions"), actions: q.sql<number>`0`.as("actions"), hintsUsed: q.sql<number>`0`.as("hints_used") }).from(t.campaigns).where(q.and(q.eq(t.campaigns.duoId, i.duoId), q.isNull(t.campaigns.archivedAt)))),
    db.update(t.duoInvitations).set({ status: "accepted", inviteeId: userId, respondedAt: new Date() }).where(q.eq(t.duoInvitations.id, i.id)),
    db.insert(t.auditLogs).values({ userId, action: "duo.join", entity: "duo", entityId: i.duoId }),
  ]);
  return i.duoId;
}

export interface CampaignCore { id: string; unlocked: number[]; completed: number[]; journal: string[]; keepsakes: string[]; flags: Record<string, string>; achievements: string[] }
export async function campaignCore(db: Db, duoId: string): Promise<CampaignCore> {
  const [c] = await db.select().from(t.campaigns).where(q.and(q.eq(t.campaigns.duoId, duoId), q.isNull(t.campaigns.archivedAt)));
  if (!c) throw new Fail(404, "NOT_FOUND", "We could not find that journey.");
  const [un, pr, ke, fl, ac] = await db.batch([
    db.select({ n: t.chapterUnlocks.chapterId }).from(t.chapterUnlocks).where(q.eq(t.chapterUnlocks.campaignId, c.id)),
    db.select({ n: t.chapterProgress.chapterId }).from(t.chapterProgress).where(q.and(q.eq(t.chapterProgress.campaignId, c.id), q.gt(t.chapterProgress.completions, 0))),
    db.select({ id: t.collectibles.keepsakeId }).from(t.collectibles).where(q.eq(t.collectibles.campaignId, c.id)),
    db.select().from(t.storyFlags).where(q.eq(t.storyFlags.campaignId, c.id)),
    db.select({ id: t.duoAchievements.achievementId }).from(t.duoAchievements).where(q.eq(t.duoAchievements.duoId, duoId)),
  ]);
  return { id: c.id, unlocked: un.map((x) => x.n).sort((a, b) => a - b), completed: pr.map((x) => x.n), journal: c.journal, keepsakes: ke.map((x) => x.id), flags: Object.fromEntries(fl.map((f) => [f.key, f.value])), achievements: ac.map((a) => a.id) };
}
export async function campaignView(db: Db, duoId: string, members: { userId: string; seat: Seat }[]): Promise<CampaignView> {
  const core = await campaignCore(db, duoId);
  const [progress, found, badges, sessions, players, perSession] = await db.batch([
    db.select().from(t.chapterProgress).where(q.eq(t.chapterProgress.campaignId, core.id)),
    db.select().from(t.collectibles).where(q.eq(t.collectibles.campaignId, core.id)).orderBy(t.collectibles.foundAt),
    db.select().from(t.duoAchievements).where(q.eq(t.duoAchievements.duoId, duoId)).orderBy(t.duoAchievements.earnedAt),
    db.select({ id: t.gameSessions.id, chapter: t.gameSessions.chapterId, status: t.gameSessions.status, ms: t.gameSessions.playMs, mistakes: t.gameSessions.mistakes, endedAt: t.gameSessions.endedAt }).from(t.gameSessions).where(q.eq(t.gameSessions.campaignId, core.id)).orderBy(q.desc(t.gameSessions.startedAt)).limit(200),
    db.select().from(t.campaignPlayers).where(q.eq(t.campaignPlayers.campaignId, core.id)),
    db.select({ sessionId: t.sessionPlayers.sessionId, seat: t.sessionPlayers.seat, n: t.sessionPlayers.contributions }).from(t.sessionPlayers).innerJoin(t.gameSessions, q.eq(t.gameSessions.id, t.sessionPlayers.sessionId)).where(q.eq(t.gameSessions.campaignId, core.id)),
  ]);
  const chapters = CHAPTER_REGISTRY.map((c): ChapterCard => {
    const p = progress.find((x) => x.chapterId === c.number);
    const status = c.status === "upcoming" ? "upcoming" : p?.completions ? "complete" : p?.status === "in_progress" ? "in-progress" : core.unlocked.includes(c.number) ? "unlocked" : "locked";
    return { number: c.number, status, stage: p?.stageId ?? null, completions: p?.completions ?? 0, bestMs: p?.bestMs ?? null, mistakes: p?.fewestMistakes ?? null };
  });
  const share = (id: string) => ({ p1: perSession.find((x) => x.sessionId === id && x.seat === "p1")?.n ?? 0, p2: perSession.find((x) => x.sessionId === id && x.seat === "p2")?.n ?? 0 });
  return {
    duoId, chapters, journal: core.journal, choices: core.flags, achievements: badges.map((b) => ({ id: b.achievementId, at: b.earnedAt.toISOString() })),
    keepsakes: found.map((k) => ({ id: k.keepsakeId, chapter: k.chapterId, by: members.find((m) => m.userId === k.foundBy)?.seat ?? null, at: k.foundAt.toISOString() })),
    totals: { playMs: sessions.reduce((n, s) => n + s.ms, 0), sessions: sessions.length, contributions: { p1: players.find((p) => p.seat === "p1")?.contributions ?? 0, p2: players.find((p) => p.seat === "p2")?.contributions ?? 0 } },
    memories: sessions.filter((s) => s.status === "complete").map((s) => ({ chapter: s.chapter, completedAt: s.endedAt!.toISOString(), ms: s.ms, mistakes: s.mistakes, contributions: share(s.id) })),
  };
}
/** The newest complete checkpoint of an unfinished playthrough: enough to rebuild a room from nothing. */
export async function restorePoint(db: Db, campaignId: string): Promise<{ sessionId: string; state: GameState } | null> {
  const [row] = await db.select({ sessionId: t.gameSessions.id, state: t.gameCheckpoints.state }).from(t.gameSessions).innerJoin(t.gameCheckpoints, q.eq(t.gameCheckpoints.sessionId, t.gameSessions.id))
    .where(q.and(q.eq(t.gameSessions.campaignId, campaignId), q.eq(t.gameSessions.status, "active"))).orderBy(q.desc(t.gameCheckpoints.beat)).limit(1);
  return row ? { sessionId: row.sessionId, state: row.state as GameState } : null;
}
