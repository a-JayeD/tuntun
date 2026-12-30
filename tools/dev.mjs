#!/usr/bin/env node
/** Everything on one machine: database, migrations, content, Worker and web app. `pnpm dev`, or `pnpm dev --built` to serve the built web app only. */
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createServer, request } from "node:http";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url)), url = "postgres://dev:dev@localhost:5488/tuntun", kids = [], built = process.argv.includes("--built");
const start = (name, cmd, args, cwd = root) => { const p = spawn(cmd, args, { cwd, stdio: ["ignore", "inherit", "inherit"], env: { ...process.env, DATABASE_URL: url } }); kids.push(p); p.on("exit", (c) => { if (!stopping) { console.error(`${name} stopped (${c}).`); stop(1); } }); return p; };
let stopping = false; const stop = (code = 0) => { stopping = true; for (const k of kids) k.kill("SIGTERM"); setTimeout(() => process.exit(code), 400); };
process.on("SIGINT", () => stop()); process.on("SIGTERM", () => stop());

const vars = new URL("../apps/server/.dev.vars", import.meta.url);
if (!existsSync(vars)) { writeFileSync(vars, readFileSync(new URL("../apps/server/.dev.vars.example", import.meta.url), "utf8").replace("AUTH_SECRET=", `AUTH_SECRET=${randomBytes(36).toString("base64")}`), { mode: 0o600 }); console.log("Made apps/server/.dev.vars with a fresh local secret."); }
start("Database", "node", ["tools/neon-local.mjs"]);
for (let i = 0; ; i++) { if (await fetch("http://127.0.0.1:5488").then((r) => r.ok, () => false)) break; if (i > 80) { console.error("The local database did not start."); stop(1); break; } await new Promise((r) => setTimeout(r, 250)); }
for (const step of ["db:migrate", "db:seed"]) if (spawnSync("pnpm", [step], { cwd: root, stdio: "inherit", env: { ...process.env, DATABASE_URL: url } }).status) stop(1);
if (!existsSync(new URL("../apps/game/dist/index.html", import.meta.url))) spawnSync("pnpm", ["build:web"], { cwd: root, stdio: "inherit" });
start("Worker", "npx", ["wrangler", "dev", "--port", "8787"], `${root}/apps/server`);
if (!built) {
  start("Expo", "npx", ["expo", "start", "--port", "8081"], `${root}/apps/game`);
  // The browser app and the API must share one address, as they do in production. This puts live reload and the Worker behind port 3000.
  const to = (req) => { const api = req.url.startsWith("/api/"), port = api ? 8787 : 8081; return { host: "127.0.0.1", port, path: req.url, method: req.method, headers: { ...req.headers, host: `localhost:${port}`, ...(req.headers.origin ? { origin: `http://localhost:${port}` } : {}) } }; };
  const front = createServer((req, res) => { const up = request(to(req), (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); }); up.on("error", () => { res.writeHead(502); res.end("Still starting. Try again in a moment."); }); req.pipe(up); });
  front.on("upgrade", (req, sock, head) => { const up = request(to(req)); up.on("upgrade", (r, s, h) => { sock.write(`HTTP/1.1 101 Switching Protocols\r\n${Object.entries(r.headers).map(([k, v]) => `${k}: ${v}`).join("\r\n")}\r\n\r\n`); if (h.length) sock.write(h); if (head.length) s.write(head); s.pipe(sock).pipe(s); s.on("error", () => sock.destroy()); sock.on("error", () => s.destroy()); }); up.on("error", () => sock.destroy()); up.end(); });
  front.listen(3000);
  console.log("\nWork on the web app, with live reload, at http://localhost:3000");
}
console.log("\nPlay the built game at http://localhost:8787 (open it twice: once normally, once in a private window).\n");
