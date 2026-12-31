/**
 * Which database to work on: DATABASE_URL from the environment, then the repository's own .env (the published game),
 * then apps/server/.dev.vars (local work). Says which one it chose, never the password.
 */
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const inFile = (path: string) => {
  const file = fileURLToPath(new URL(`../../../../${path}`, import.meta.url));
  return existsSync(file) ? /^DATABASE_URL\s*=\s*"?([^"\n]+)"?/m.exec(readFileSync(file, "utf8"))?.[1] : undefined;
};
export function databaseUrl(): string {
  for (const [from, url] of [["the environment", process.env.DATABASE_URL], [".env", inFile(".env")], ["apps/server/.dev.vars", inFile("apps/server/.dev.vars")]] as const) {
    if (!url) continue;
    const { hostname, pathname } = new URL(url);
    console.log(`Database ${pathname.slice(1)} on ${hostname}, from ${from}.`);
    return url;
  }
  console.error("DATABASE_URL is not set. For local work run `pnpm dev`. For the published game put it in .env, as in .env.example.");
  process.exit(1);
}
