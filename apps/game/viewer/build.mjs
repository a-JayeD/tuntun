/** Bundles the 3D world into a plain page, for looking at scenes and characters without the rest of the app. */
import { build, context } from "esbuild";
import { copyFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
const at = (p) => fileURLToPath(new URL(p, import.meta.url));
mkdirSync(at("../../../.data/viewer"), { recursive: true });
copyFileSync(at("index.html"), at("../../../.data/viewer/index.html"));
const options = { entryPoints: [at("main.ts")], bundle: true, outfile: at("../../../.data/viewer/main.js"), format: "esm", sourcemap: true, logLevel: "error", define: { "process.env.NODE_ENV": '"development"' } };
if (process.argv.includes("--serve")) { const c = await context(options); await c.watch(); const { port } = await c.serve({ servedir: at("../../../.data/viewer"), port: 4180 }); console.log(`http://localhost:${port}/?cast`); } else await build(options);
