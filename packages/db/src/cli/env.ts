/** Reads DATABASE_URL from the environment, or from apps/server/.dev.vars for local work. */
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
export function databaseUrl(): string {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const file = fileURLToPath(new URL("../../../../apps/server/.dev.vars", import.meta.url));
  const m = existsSync(file) && /^DATABASE_URL\s*=\s*"?([^"\n]+)"?/m.exec(readFileSync(file, "utf8"));
  if (m) return m[1];
  console.error("DATABASE_URL is not set. For local work run `pnpm dev`, or copy apps/server/.dev.vars.example to .dev.vars.");
  process.exit(1);
}
