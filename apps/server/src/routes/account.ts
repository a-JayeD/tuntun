import { schema as t, sqlTools as q } from "@tuntun/db";
import { api, look, settings } from "@tuntun/protocol/schema";
import { endSession, limitByAddress, logAuth, requireUser, startSession } from "../auth";
import { hmac } from "../crypto";
import { type App, Fail, body, pgCode, router } from "../http";
import { createUser, loadMe, publicPlayers, saveLook } from "../repo/people";
import type { Context } from "hono";

export const auth = router();
const HOUR = 3600_000;
const guardFor = async (c: Context<App>, email: string) => c.env.AUTH_GUARD.getByName(`email:${await hmac(c.env.AUTH_SECRET, email)}`);
const taken = () => new Fail(409, "EMAIL_TAKEN", "There is already an account with that email. Try signing in.");

auth.post("/register", async (c) => {
  const b = await body(c.req.raw, api.register);
  await limitByAddress(c, "register", 12, HOUR);
  const passwordHash = await (await guardFor(c, b.email)).hash(b.password);
  let userId: string;
  try { userId = await createUser(c.var.db, { email: b.email, passwordHash, name: b.name }); } catch (e) { if (pgCode(e) === "23505") throw taken(); throw e; }
  const token = await startSession(c, userId);
  await logAuth(c, "register", true, userId, b.email);
  return c.json({ me: await loadMe(c.var.db, userId), token }, 201);
});
auth.post("/guest", async (c) => {
  const b = await body(c.req.raw, api.guest);
  await limitByAddress(c, "guest", 30, HOUR);
  const userId = await createUser(c.var.db, { email: null, passwordHash: null, name: b.name });
  const token = await startSession(c, userId);
  await logAuth(c, "guest", true, userId);
  return c.json({ me: await loadMe(c.var.db, userId), token }, 201);
});
auth.post("/login", async (c) => {
  const b = await body(c.req.raw, api.login);
  await limitByAddress(c, "login", 60, HOUR);
  const [u] = await c.var.db.select({ id: t.users.id, hash: t.users.passwordHash }).from(t.users).where(q.and(q.eq(t.users.email, b.email), q.isNull(t.users.deletedAt)));
  const r = await (await guardFor(c, b.email)).verify(b.password, u?.hash ?? null);
  await logAuth(c, "login", r === "ok", r === "ok" ? u.id : null, b.email);
  if (r === "locked") throw new Fail(429, "SLOW_DOWN", "Too many tries. Please wait fifteen minutes.");
  if (r === "wrong") throw new Fail(401, "WRONG_LOGIN", "That email and password do not match.");
  const token = await startSession(c, u.id);
  return c.json({ me: await loadMe(c.var.db, u.id), token });
});
auth.post("/claim", requireUser, async (c) => {
  const b = await body(c.req.raw, api.claim);
  await limitByAddress(c, "register", 12, HOUR);
  const passwordHash = await (await guardFor(c, b.email)).hash(b.password);
  try {
    const done = await c.var.db.update(t.users).set({ email: b.email, passwordHash, updatedAt: new Date() }).where(q.and(q.eq(t.users.id, c.var.session.userId), q.isNull(t.users.email))).returning({ id: t.users.id });
    if (!done.length) throw new Fail(409, "NOT_GUEST", "This account already has an email.");
  } catch (e) { if (pgCode(e) === "23505") throw taken(); throw e; }
  await logAuth(c, "claim", true, c.var.session.userId, b.email);
  return c.json({ me: await loadMe(c.var.db, c.var.session.userId) });
});
auth.post("/logout", requireUser, async (c) => {
  await endSession(c);
  await logAuth(c, "logout", true, c.var.session.userId);
  return c.json({ ok: true });
});

export const me = router();
me.use(requireUser);
me.get("/", async (c) => c.json({ me: await loadMe(c.var.db, c.var.session.userId) }));
/** Partners see a new name or coat straight away. */
async function tellRooms(c: Context<App>) {
  const { userId } = c.var.session;
  const [p, duos] = await Promise.all([publicPlayers(c.var.db, [userId]), c.var.db.select({ id: t.duoMembers.duoId }).from(t.duoMembers).innerJoin(t.duoPairs, q.eq(t.duoPairs.id, t.duoMembers.duoId)).where(q.and(q.eq(t.duoMembers.userId, userId), q.isNull(t.duoPairs.archivedAt)))]);
  const player = p.get(userId)!;
  await Promise.all(duos.map((d) => c.env.DUO_ROOM.getByName(d.id).playerChanged(player)));
}
me.patch("/profile", async (c) => {
  const b = await body(c.req.raw, api.profile);
  const { userId } = c.var.session;
  await c.var.db.update(t.playerProfiles).set({ ...(b.name ? { displayName: b.name } : {}), ...(b.pronouns ? { pronouns: b.pronouns } : {}), updatedAt: new Date() }).where(q.eq(t.playerProfiles.userId, userId));
  c.executionCtx.waitUntil(tellRooms(c));
  return c.json({ me: await loadMe(c.var.db, userId) });
});
me.put("/look", async (c) => {
  const b = await body(c.req.raw, look);
  const mine = (await loadMe(c.var.db, c.var.session.userId))!;
  if (!mine.outfits.includes(b.outfit)) throw new Fail(403, "OUTFIT_LOCKED", "You have not earned that outfit yet.");
  await saveLook(c.var.db, mine.id, b);
  c.executionCtx.waitUntil(tellRooms(c));
  return c.json({ me: { ...mine, look: b } });
});
me.put("/settings", async (c) => {
  const b = await body(c.req.raw, settings);
  await c.var.db.insert(t.playerSettings).values({ userId: c.var.session.userId, settings: b }).onConflictDoUpdate({ target: t.playerSettings.userId, set: { settings: b, updatedAt: new Date() } });
  return c.json({ settings: b });
});
