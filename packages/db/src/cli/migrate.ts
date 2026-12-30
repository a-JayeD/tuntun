import { fileURLToPath } from "node:url";
import { migrate } from "drizzle-orm/neon-http/migrator";
import { connect } from "../index";
import { databaseUrl } from "./env";

await migrate(connect(databaseUrl()), { migrationsFolder: fileURLToPath(new URL("../../drizzle", import.meta.url)) });
console.log("Migrations are up to date.");
