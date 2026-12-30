import { defineConfig } from "vitest/config";
/** Live tests: a real Worker runtime, a real Postgres (PGlite) and two players over real WebSockets. */
const live = process.env.LIVE ?? "*";
export default defineConfig({ test: { include: [`apps/server/test/${live}.live.ts`], globalSetup: live === "crash" ? [] : ["apps/server/test/setup.ts"], testTimeout: 600_000, hookTimeout: 90_000, maxWorkers: 4, sequence: { concurrent: true } } });
