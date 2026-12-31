import { schema as t, sqlTools as q } from "@tuntun/db";
import type { DuoSummary, InviteCard } from "@tuntun/protocol";
import { api } from "@tuntun/protocol/schema";
import type { Context } from "hono";
import { limitByAddress, requireUser } from "../auth";
import { type App, Fail, body, pgCode, router } from "../http";
import { INVITE_DAYS, campaignCore, campaignView, createDuo, findInvite, isNumber, lendNumber, mayJoin, membership, openInvite, renewInvite, restorePoint, seatPartner } from "../repo/duos";
import { publicPlayers } from "../repo/people";
import { closeVoice, voiceGrant } from "../voice";

const MAX_DUOS = 12;
const uid = (c: Context<App>) => c.var.session.userId;
async function inviteeOf(c: Context<App>, handle: string | undefined) {
  if (!handle) return null;
  const [p] = await c.var.db.select({ id: t.playerProfiles.userId }).from(t.playerProfiles).where(q.eq(t.playerProfiles.handle, handle.toLowerCase().replace(/^@/, "")));
  if (!p) throw new Fail(404, "NO_PLAYER", "Nobody has that travelling name. Check the spelling, or send the code instead.");
  if (p.id === uid(c)) throw new Fail(409, "OWN_INVITE", "That is you.");
  return p.id;
}

export const duos = router();
duos.use(requireUser);
duos.get("/", async (c) => {
  const db = c.var.db, me = uid(c);
  const mine = await db.select({ id: t.duoPairs.id, seat: t.duoMembers.seat, at: t.duoPairs.createdAt }).from(t.duoMembers).innerJoin(t.duoPairs, q.eq(t.duoPairs.id, t.duoMembers.duoId)).where(q.and(q.eq(t.duoMembers.userId, me), q.isNull(t.duoMembers.leftAt), q.isNull(t.duoPairs.archivedAt))).orderBy(q.desc(t.duoPairs.createdAt));
  if (!mine.length) return c.json({ duos: [] });
  const ids = mine.map((d) => d.id);
  const [others, codes, progress] = await db.batch([
    db.select({ duoId: t.duoMembers.duoId, userId: t.duoMembers.userId }).from(t.duoMembers).where(q.and(q.inArray(t.duoMembers.duoId, ids), q.ne(t.duoMembers.userId, me))),
    db.select({ duoId: t.duoInvitations.duoId, code: t.duoInvitations.code }).from(t.duoInvitations).where(q.and(q.inArray(t.duoInvitations.duoId, ids), q.eq(t.duoInvitations.status, "pending"), q.gt(t.duoInvitations.expiresAt, new Date()))),
    db.select({ duoId: t.campaigns.duoId, updatedAt: t.campaigns.updatedAt, chapter: t.chapterUnlocks.chapterId, done: t.chapterProgress.completions }).from(t.campaigns).innerJoin(t.chapterUnlocks, q.eq(t.chapterUnlocks.campaignId, t.campaigns.id)).leftJoin(t.chapterProgress, q.and(q.eq(t.chapterProgress.campaignId, t.campaigns.id), q.eq(t.chapterProgress.chapterId, t.chapterUnlocks.chapterId))).where(q.and(q.inArray(t.campaigns.duoId, ids), q.isNull(t.campaigns.archivedAt))),
  ]);
  const people = await publicPlayers(db, [...new Set(others.map((o) => o.userId))]);
  const list = await Promise.all(mine.map(async (d): Promise<DuoSummary> => {
    const partner = people.get(others.find((o) => o.duoId === d.id)?.userId ?? "");
    const room = await c.env.DUO_ROOM.getByName(d.id).presence();
    const p = progress.filter((x) => x.duoId === d.id);
    return {
      id: d.id, seat: d.seat, partner: partner ? { ...partner, online: room.online.some((s) => s !== d.seat) } : null, code: codes.find((x) => x.duoId === d.id)?.code ?? null,
      chapter: Math.max(1, ...p.map((x) => x.chapter)), completed: p.filter((x) => (x.done ?? 0) > 0).map((x) => x.chapter).sort((a, b) => a - b), updatedAt: (p[0]?.updatedAt ?? d.at).toISOString(), live: room.live,
    };
  }));
  return c.json({ duos: list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)) });
});
duos.post("/", async (c) => {
  const b = await body(c.req.raw, api.invite);
  await limitByAddress(c, "duo", 40, 3600_000);
  const [{ n }] = await c.var.db.select({ n: q.count() }).from(t.duoMembers).innerJoin(t.duoPairs, q.eq(t.duoPairs.id, t.duoMembers.duoId)).where(q.and(q.eq(t.duoMembers.userId, uid(c)), q.isNull(t.duoPairs.archivedAt)));
  if (n >= MAX_DUOS) throw new Fail(409, "TOO_MANY", "You have a lot of journeys going. Archive one before starting another.");
  return c.json(await createDuo(c.var.db, uid(c), await inviteeOf(c, b.handle)), 201);
});
duos.post("/:id/invite", async (c) => {
  const b = await body(c.req.raw, api.invite);
  const m = await membership(c.var.db, c.req.param("id"), uid(c));
  if (m.members.length > 1) throw new Fail(409, "FULL", "This journey already has two people.");
  return c.json({ code: await renewInvite(c.var.db, c.req.param("id"), uid(c), await inviteeOf(c, b.handle)) });
});
/** Two digits to say out loud. Asking again keeps the same number for longer. */
duos.post("/:id/number", async (c) => {
  const m = await membership(c.var.db, c.req.param("id"), uid(c));
  if (m.members.length > 1) throw new Fail(409, "FULL", "This journey already has two people.");
  return c.json(await lendNumber(c.var.db, c.req.param("id")));
});
duos.get("/:id/knocks", async (c) => { await membership(c.var.db, c.req.param("id"), uid(c)); return c.json({ knocks: await c.env.DUO_ROOM.getByName(c.req.param("id")).knocking() }); });
duos.post("/:id/knocks/:knock", async (c) => {
  const b = await body(c.req.raw, api.knock), id = c.req.param("id"), knock = c.req.param("knock"), db = c.var.db;
  await membership(db, id, uid(c));
  const room = c.env.DUO_ROOM.getByName(id), who = (await room.knocking()).find((k) => k.id === knock)?.who;
  if (!who) throw new Fail(410, "KNOCK_GONE", "They are not waiting any more. Ask them to type the number again.");
  if (b.yes) await seated(async () => seatPartner(db, await openInvite(db, id), who.id));
  await room.answered(knock, b.yes ? "yes" : "no");
  return c.json({ ok: true });
});
duos.get("/:id/campaign", async (c) => {
  const m = await membership(c.var.db, c.req.param("id"), uid(c));
  return c.json({ campaign: await campaignView(c.var.db, c.req.param("id"), m.members), result: await c.env.DUO_ROOM.getByName(c.req.param("id")).lastResult() });
});
/** A single-use ticket for the room's WebSocket. This is the only way in. */
duos.post("/:id/ticket", async (c) => {
  const id = c.req.param("id");
  const m = await membership(c.var.db, id, uid(c));
  const [people, campaign] = await Promise.all([publicPlayers(c.var.db, m.members.map((x) => x.userId)), campaignCore(c.var.db, id)]);
  const room = c.env.DUO_ROOM.getByName(id);
  const members = m.members.map((x) => { const { lastSeen: _, ...p } = people.get(x.userId)!; return { ...p, seat: x.seat }; });
  if (await room.configure({ duoId: id, members, campaign })) await room.restore(await restorePoint(c.var.db, campaign.id));
  return c.json({ ticket: await room.issueTicket(uid(c)), seat: m.seat });
});
duos.post("/:id/voice", async (c) => {
  const m = await membership(c.var.db, c.req.param("id"), uid(c));
  if (m.members.length < 2) throw new Fail(409, "NEED_PARTNER", "Voice starts when your partner joins the journey.");
  await limitByAddress(c, "voice", 120, 3600_000);
  return c.json(await voiceGrant(c.env, c.var.db, c.req.param("id"), uid(c), m.seat, m.voiceMeetingId));
});
/** Leaving archives the journey for both players. Nothing is deleted. */
duos.post("/:id/archive", async (c) => {
  const id = c.req.param("id"), db = c.var.db, now = new Date();
  const m = await membership(db, id, uid(c));
  await db.batch([
    db.update(t.duoPairs).set({ archivedAt: now }).where(q.eq(t.duoPairs.id, id)),
    db.update(t.campaigns).set({ archivedAt: now, updatedAt: now }).where(q.and(q.eq(t.campaigns.duoId, id), q.isNull(t.campaigns.archivedAt))),
    db.update(t.duoInvitations).set({ status: "revoked", respondedAt: now }).where(q.and(q.eq(t.duoInvitations.duoId, id), q.eq(t.duoInvitations.status, "pending"))),
    db.insert(t.auditLogs).values({ userId: uid(c), action: "duo.archive", entity: "duo", entityId: id }),
  ]);
  await c.env.DUO_ROOM.getByName(id).closeDown();
  if (m.voiceMeetingId) c.executionCtx.waitUntil(closeVoice(c.env, m.voiceMeetingId).catch(() => {}));
  return c.json({ ok: true });
});
duos.post("/reports", async (c) => {
  const b = await body(c.req.raw, api.report);
  const m = await membership(c.var.db, b.duoId, uid(c));
  const other = m.members.find((x) => x.userId !== uid(c));
  if (!other) throw new Fail(409, "NEED_PARTNER", "There is nobody else in this journey.");
  await limitByAddress(c, "report", 10, 3600_000);
  await c.var.db.insert(t.moderationReports).values({ reporterId: uid(c), reportedId: other.userId, duoId: b.duoId, reason: b.reason, details: b.details });
  return c.json({ ok: true }, 201);
});

export const invites = router();
invites.use(requireUser);
invites.get("/", async (c) => {
  const db = c.var.db;
  const rows = await db.select().from(t.duoInvitations).innerJoin(t.duoPairs, q.eq(t.duoPairs.id, t.duoInvitations.duoId)).where(q.and(q.eq(t.duoInvitations.inviteeId, uid(c)), q.eq(t.duoInvitations.status, "pending"), q.gt(t.duoInvitations.expiresAt, new Date()), q.isNull(t.duoPairs.archivedAt)));
  const people = await publicPlayers(db, [...new Set(rows.map((r) => r.duo_invitations.createdBy))]);
  return c.json({ invites: rows.map(({ duo_invitations: i }): InviteCard => { const { lastSeen: _, ...from } = people.get(i.createdBy)!; return { code: i.code, duoId: i.duoId, from, expiresAt: i.expiresAt.toISOString(), direct: true }; }) });
});
/** Few people ever need more than a try or two, and there are only ninety numbers to try. */
const limitGuess = (c: Context<App>, code: string) => (isNumber(code) ? limitByAddress(c, "number", 24, 10 * 60_000) : limitByAddress(c, "code", 40, 10 * 60_000));
const seated = async (join: () => Promise<string>) => { try { return await join(); } catch (e) { if (pgCode(e) === "23505") throw new Fail(409, "FULL", "Somebody has already joined this journey."); throw e; } };
invites.get("/knocks/:duo/:knock", async (c) => {
  const id = c.req.param("duo");
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new Fail(404, "NOT_FOUND", "We could not find that journey.");
  const s = await c.env.DUO_ROOM.getByName(id).knockState(c.req.param("knock"), uid(c));
  return c.json({ ...s, duoId: s.state === "yes" ? id : null });
});
invites.get("/:code", async (c) => {
  await limitGuess(c, c.req.param("code"));
  const i = await findInvite(c.var.db, c.req.param("code"));
  if (i.inviteeId && i.inviteeId !== uid(c) && i.createdBy !== uid(c)) throw new Fail(403, "NOT_FOR_YOU", "That invitation was sent to somebody else.");
  const { lastSeen: _, ...from } = (await publicPlayers(c.var.db, [i.createdBy])).get(i.createdBy)!;
  // Whoever only knows the number is not told the link: that one opens the door by itself.
  return c.json({ invite: { code: isNumber(c.req.param("code")) ? i.number! : i.code, duoId: i.duoId, from, expiresAt: i.expiresAt.toISOString(), direct: !!i.inviteeId } satisfies InviteCard, mine: i.createdBy === uid(c), days: INVITE_DAYS });
});
/** For a number: ask to be let in, and keep asking `/invites/knocks/…` for the answer. */
invites.post("/:code/knock", async (c) => {
  const code = c.req.param("code");
  if (!isNumber(code)) throw new Fail(404, "NO_INVITE", "That is not a number we know.");
  await limitGuess(c, code);
  const i = await findInvite(c.var.db, code), { lastSeen: _, ...who } = (await publicPlayers(c.var.db, [uid(c)])).get(uid(c))!;
  mayJoin(i, uid(c));
  const k = await c.env.DUO_ROOM.getByName(i.duoId).knock(who);
  return c.json({ knock: `${i.duoId}/${k.id}`, state: k.state, here: k.here });
});
invites.post("/:code/accept", async (c) => {
  const code = c.req.param("code");
  if (isNumber(code)) throw new Fail(409, "KNOCK_FIRST", "A number only knocks. The person who invited you has to let you in.");
  await limitGuess(c, code);
  return c.json({ duoId: await seated(async () => seatPartner(c.var.db, await findInvite(c.var.db, code), uid(c))) });
});
invites.post("/:code/reject", async (c) => {
  const i = await findInvite(c.var.db, c.req.param("code"));
  if (i.inviteeId !== uid(c)) throw new Fail(403, "NOT_FOR_YOU", "Only the person who was invited can turn it down.");
  await c.var.db.update(t.duoInvitations).set({ status: "rejected", respondedAt: new Date() }).where(q.and(q.eq(t.duoInvitations.id, i.id), q.eq(t.duoInvitations.status, "pending")));
  return c.json({ ok: true });
});
