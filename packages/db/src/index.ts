import { neon, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

export { schema };
export * as sqlTools from "drizzle-orm";

/** Local development talks to the same HTTP API as Neon, served by tools/neon-local.mjs. */
export function connect(url: string) {
  const { hostname } = new URL(url);
  if (hostname === "localhost" || hostname === "127.0.0.1") {
    neonConfig.fetchEndpoint = (_host, port) => `http://127.0.0.1:${port || 5488}/sql`;
    neonConfig.disableWarningInBrowsers = true;
  }
  return drizzle({ client: neon(url), schema, casing: "snake_case" });
}
export type Db = ReturnType<typeof connect>;
