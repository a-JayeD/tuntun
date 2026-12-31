import { CHAPTER_REGISTRY } from "@tuntun/content";
import { connect } from "@tuntun/db";
import { PROTOCOL } from "@tuntun/protocol";
import { Hono } from "hono";
import { sameOrigin } from "./auth";
import type { Env } from "./env";
import { type App, Fail } from "./http";
import { auth, me } from "./routes/account";
import { duos, invites } from "./routes/duos";
import { site } from "./site";
import { voiceConfigured } from "./voice";

export { AuthGuard } from "./auth-guard";
export { DuoRoom } from "./room/duo-room";

const app = new Hono<App>().basePath("/api");
app.use(async (c, next) => {
  c.set("db", connect(c.env.DATABASE_URL));
  await next();
  if (c.res.status !== 101) { c.res.headers.set("cache-control", "no-store"); c.res.headers.set("x-content-type-options", "nosniff"); }
});
app.use(sameOrigin);
app.get("/health", (c) => c.json({ ok: true, protocol: PROTOCOL, voice: voiceConfigured(c.env), chapters: CHAPTER_REGISTRY.filter((x) => x.status === "playable").length }));
app.route("/auth", auth);
app.route("/me", me);
app.route("/duos", duos);
app.route("/invites", invites);
/** The ticket is checked, and consumed, inside the room itself. */
app.get("/room/:id", (c) => {
  if (!/^[0-9a-f-]{36}$/i.test(c.req.param("id"))) throw new Fail(404, "NOT_FOUND", "We could not find that journey.");
  return c.env.DUO_ROOM.getByName(c.req.param("id")).fetch(c.req.raw);
});
app.notFound((c) => c.json({ error: { code: "NOT_FOUND", message: "There is nothing here." } }, 404));
app.onError((e, c) => {
  if (e instanceof Fail) return c.json({ error: { code: e.code, message: e.message } }, e.status);
  console.error(JSON.stringify({ at: "api", path: new URL(c.req.url).pathname, error: String((e as { cause?: unknown }).cause ?? e) }));
  return c.json({ error: { code: "SERVER", message: "Something went wrong on our side. Please try again." } }, 500);
});

export default {
  fetch: (req, env, ctx) => (new URL(req.url).pathname.startsWith("/api/") ? app.fetch(req, env, ctx) : site(req, env)),
} satisfies ExportedHandler<Env>;
