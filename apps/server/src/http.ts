import { Hono } from "hono";
import type { Db } from "@tuntun/db";
import type { ZodType } from "zod";
import type { Env } from "./env";

export interface Session { id: string; userId: string }
export type App = { Bindings: Env; Variables: { db: Db; session: Session } };
export const router = () => new Hono<App>();

export class Fail extends Error {
  constructor(public status: 400 | 401 | 403 | 404 | 409 | 410 | 413 | 429 | 502 | 503, public code: string, message: string) {
    super(message);
  }
}
/** Parse a small JSON body against a schema, or explain what is wrong with it. */
export async function body<T>(req: Request, schema: ZodType<T>): Promise<T> {
  if (Number(req.headers.get("content-length") ?? 0) > 16_384) throw new Fail(413, "TOO_LARGE", "That is too much to send at once.");
  const text = await req.text();
  if (text.length > 16_384) throw new Fail(413, "TOO_LARGE", "That is too much to send at once.");
  let json: unknown;
  try { json = text ? JSON.parse(text) : {}; } catch { throw new Fail(400, "BAD_JSON", "The request was not valid JSON."); }
  const r = schema.safeParse(json);
  if (!r.success) throw new Fail(400, "INVALID", r.error.issues[0]?.message ?? "Something in the request was not valid.");
  return r.data;
}
/** Postgres error code of a failed query, through whatever wraps it. */
export const pgCode = (e: unknown): string | undefined => (e as { code?: string; cause?: { code?: string } })?.cause?.code ?? (e as { code?: string })?.code;
