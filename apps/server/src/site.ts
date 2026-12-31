import type { Env } from "./env";

/**
 * Everything that is neither a file nor the API. "/" is a file: the front page, where people choose between the download
 * and the web. Every other page address gets the game, which knows its own pages.
 * A missing file is an honest 404 that nobody keeps: files are otherwise cached for a year, so answering with the
 * app here would leave someone who loads the game in the middle of an update with a broken copy of it.
 */
export function site(req: Request, env: Env): Promise<Response> | Response {
  const url = new URL(req.url), last = url.pathname.split("/").at(-1)!;
  if (req.method !== "GET" && req.method !== "HEAD") return new Response(null, { status: 405, headers: { allow: "GET, HEAD" } });
  if (last.includes(".") || /^\/(_expo|assets)\//.test(url.pathname)) return new Response("Not found", { status: 404, headers: { "cache-control": "no-store", "content-type": "text/plain", "x-content-type-options": "nosniff" } });
  // The game is app.html; asked for by that name, the file server would redirect to this one.
  return env.ASSETS.fetch(new Request(new URL("/app", url), req));
}
