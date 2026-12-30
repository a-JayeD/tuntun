import { schema as t, sqlTools as q } from "@tuntun/db";
import type { Context, MiddlewareHandler } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { hmac, randomToken, sha256 } from "./crypto";
import { type App, Fail } from "./http";

const COOKIE = "tuntun_session";
const DAYS = 60;
const isNative = (c: Context<App>) => c.req.header("x-tuntun-client") === "native";

/** Browsers get an HttpOnly cookie the page cannot read; the apps get a token to keep in the device's secure store. */
export async function startSession(c: Context<App>, userId: string) {
  const token = randomToken();
  await c.var.db.insert(t.userSessions).values({ userId, tokenHash: await sha256(token), client: isNative(c) ? "native" : "web", expiresAt: new Date(Date.now() + DAYS * 86400_000) });
  if (isNative(c)) return token;
  setCookie(c, COOKIE, token, { httpOnly: true, secure: new URL(c.req.url).protocol === "https:", sameSite: "Lax", path: "/", maxAge: DAYS * 86400 });
  return undefined;
}
const tokenOf = (c: Context<App>) => /^Bearer ([0-9a-f]{64})$/.exec(c.req.header("authorization") ?? "")?.[1] ?? getCookie(c, COOKIE);

export const requireUser: MiddlewareHandler<App> = async (c, next) => {
  const token = tokenOf(c);
  if (!token) throw new Fail(401, "SIGNED_OUT", "Please sign in.");
  const [row] = await c.var.db
    .select({ id: t.userSessions.id, userId: t.userSessions.userId, seen: t.userSessions.lastSeenAt })
    .from(t.userSessions).innerJoin(t.users, q.eq(t.users.id, t.userSessions.userId))
    .where(q.and(q.eq(t.userSessions.tokenHash, await sha256(token)), q.isNull(t.userSessions.revokedAt), q.isNull(t.users.deletedAt), q.gt(t.userSessions.expiresAt, new Date())));
  if (!row) throw new Fail(401, "SIGNED_OUT", "Your session has ended. Please sign in again.");
  c.set("session", { id: row.id, userId: row.userId });
  if (Date.now() - row.seen.getTime() > 60_000) {
    const now = new Date();
    c.executionCtx.waitUntil(c.var.db.batch([
      c.var.db.update(t.userSessions).set({ lastSeenAt: now }).where(q.eq(t.userSessions.id, row.id)),
      c.var.db.update(t.users).set({ lastSeenAt: now }).where(q.eq(t.users.id, row.userId)),
    ]).catch(() => {}));
  }
  await next();
};
/** Cookies are only honoured for requests our own client made, which other sites cannot forge. */
export const sameOrigin: MiddlewareHandler<App> = async (c, next) => {
  if (!["GET", "HEAD", "OPTIONS"].includes(c.req.method) && !c.req.header("x-tuntun-client")) throw new Fail(403, "FORBIDDEN", "This request did not come from the game.");
  await next();
};
export async function endSession(c: Context<App>) {
  await c.var.db.update(t.userSessions).set({ revokedAt: new Date() }).where(q.eq(t.userSessions.id, c.var.session.id));
  deleteCookie(c, COOKIE, { path: "/" });
}

/** At most `limit` uses per network address per window. Addresses are only ever kept as a keyed hash. */
export async function limitByAddress(c: Context<App>, kind: string, limit: number, windowMs: number) {
  const ip = c.req.header("cf-connecting-ip") ?? "local";
  const guard = c.env.AUTH_GUARD.getByName(`ip:${await hmac(c.env.AUTH_SECRET, ip)}`);
  if (!(await guard.take(kind, limit * Number(c.env.LIMIT_SCALE || 1), windowMs))) throw new Fail(429, "SLOW_DOWN", "Too many tries. Please wait a little and try again.");
}
export async function logAuth(c: Context<App>, kind: string, success: boolean, userId: string | null, subject?: string) {
  await c.var.db.insert(t.authenticationEvents).values({ kind, success, userId, subjectHash: subject ? (await hmac(c.env.AUTH_SECRET, subject)).slice(0, 32) : null });
}
