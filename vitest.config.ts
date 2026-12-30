import { defineConfig } from "vitest/config";
export default defineConfig({ test: { include: ["packages/*/test/**/*.test.ts", "apps/server/test/unit/**/*.test.ts", "apps/game/test/**/*.test.ts"], testTimeout: 60_000 } });
