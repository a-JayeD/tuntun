import { DurableObject } from "cloudflare:workers";
import { hashPassword, verifyPassword } from "./crypto";
import type { Env } from "./env";

/**
 * One instance per (hashed) email address or network address. Does the deliberately slow password work away from
 * the request path, and is the single place that counts attempts, so limits hold across every edge location.
 */
export class AuthGuard extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.storage.sql.exec("create table if not exists hits (at integer not null, kind text not null)");
  }
  /** Count one use; false when over the limit for the window. */
  take(kind: string, limit: number, windowMs: number): boolean {
    const now = Date.now();
    const sql = this.ctx.storage.sql;
    sql.exec("delete from hits where kind = ? and at < ?", kind, now - windowMs);
    if (sql.exec<{ n: number }>("select count(*) as n from hits where kind = ?", kind).one().n >= limit) return false;
    sql.exec("insert into hits (at, kind) values (?, ?)", now, kind);
    void this.ctx.storage.setAlarm(now + 24 * 3600_000);
    return true;
  }
  hash(password: string) {
    return hashPassword(password);
  }
  async verify(password: string, stored: string | null): Promise<"ok" | "wrong" | "locked"> {
    if (!this.take("login", 10, 15 * 60_000)) return "locked";
    // Unknown accounts cost the same time as known ones, so timing reveals nothing.
    const ok = await verifyPassword(password, stored ?? DUMMY);
    if (!ok || !stored) return "wrong";
    this.ctx.storage.sql.exec("delete from hits where kind = 'login'");
    return "ok";
  }
  async alarm() {
    this.ctx.storage.sql.exec("delete from hits where at < ?", Date.now() - 24 * 3600_000);
  }
}
const DUMMY = `pbkdf2-sha256$100000x6$${"00".repeat(16)}$${"00".repeat(32)}`;
