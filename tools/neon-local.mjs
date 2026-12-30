#!/usr/bin/env node
/**
 * A tiny local stand-in for Neon's SQL-over-HTTP endpoint, backed by real PostgreSQL compiled to WebAssembly.
 * The Worker and the migration tools use exactly the same driver locally and in production; nothing to install.
 *   node tools/neon-local.mjs [--port 5488] [--memory]
 */
import { createServer } from "node:http";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

const arg = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? fallback : (process.argv[i + 1] ?? true); };
const port = Number(arg("port", 5488));
const dir = fileURLToPath(new URL("../.data/pg", import.meta.url));
if (!process.argv.includes("--memory")) mkdirSync(dir, { recursive: true });
// Values go over the wire as text in both directions, as Neon does.
const text = new Proxy({}, { get: (_t, k) => (typeof k === "string" && /^\d+$/.test(k) ? (v) => v : undefined), has: (_t, k) => /^\d+$/.test(String(k)) });
const db = await PGlite.create(process.argv.includes("--memory") ? undefined : dir);

const encode = (p) => (p === null || p === undefined ? null : typeof p === "object" ? JSON.stringify(p) : String(p));
async function run(tx, { query, params = [] }) {
  const r = await tx.query(query, params.map(encode), { rowMode: "array", parsers: text, serializers: text });
  const command = /^\s*(\w+)/.exec(query)?.[1].toUpperCase() ?? "";
  return { command, rowCount: r.affectedRows || r.rows.length, rowAsArray: true, rows: r.rows, fields: r.fields.map((f) => ({ name: f.name, dataTypeID: f.dataTypeID, tableID: 0, columnID: 0, dataTypeSize: -1, dataTypeModifier: -1, format: "text" })) };
}
createServer(async (req, res) => {
  const send = (status, body) => { res.writeHead(status, { "content-type": "application/json" }); res.end(JSON.stringify(body)); };
  if (req.method === "GET") return send(200, { ok: true });
  let raw = "";
  for await (const c of req) raw += c;
  try {
    const body = JSON.parse(raw);
    if (body.queries) send(200, { results: await db.transaction(async (tx) => { const out = []; for (const q of body.queries) out.push(await run(tx, q)); return out; }) });
    else send(200, await run(db, body));
  } catch (e) {
    send(400, { message: e.message, code: e.code, detail: e.detail, constraint: e.constraint, table: e.table, severity: "ERROR" });
  }
}).listen(port, "127.0.0.1", () => console.log(`Local Postgres (PGlite) answering on http://127.0.0.1:${port}/sql`));
