import { type ChildProcess, spawn, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const until = async (what: string, ok: () => Promise<boolean>) => {
  for (let i = 0; i < 240; i++) { if (await ok().catch(() => false)) return; await new Promise((r) => setTimeout(r, 250)); }
  throw new Error(`${what} did not start`);
};
/** Everything the game needs, on private ports with a throwaway database. */
export async function startStack({ port, pg, vars = {} }: { port: number; pg: number; vars?: Record<string, string> }) {
  const state = mkdtempSync(join(tmpdir(), "tuntun-"));
  const url = `postgres://dev:dev@localhost:${pg}/tuntun`;
  const kids: ChildProcess[] = [];
  const log: string[] = [];
  // If this process goes away for any reason, take the servers with it.
  process.once("exit", () => { for (const k of kids) if (k.exitCode === null) try { process.kill(-k.pid!, "SIGKILL"); } catch { /* already gone */ } });
  const taken = await Promise.all([port, pg].map((p) => fetch(`http://127.0.0.1:${p}/`).then(() => p, () => 0)));
  if (taken.some(Boolean)) throw new Error(`Port ${taken.filter(Boolean).join(" and ")} is already in use`);
  const run = (cmd: string, args: string[], cwd = root) => {
    const p = spawn(cmd, args, { cwd, env: { ...process.env, DATABASE_URL: url, CI: "1", WRANGLER_SEND_METRICS: "false" }, stdio: ["ignore", "pipe", "pipe"], detached: true });
    for (const s of [p.stdout!, p.stderr!]) s.on("data", (d) => { log.push(String(d)); if (process.env.VERBOSE) process.stderr.write(d); });
    kids.push(p);
    return p;
  };
  const kill = (p: ChildProcess) => new Promise<void>((done) => { if (p.exitCode !== null) return done(); p.on("exit", () => done()); try { process.kill(-p.pid!, "SIGKILL"); } catch { done(); } });
  run("node", ["tools/neon-local.mjs", "--memory", "--port", String(pg)]);
  await until("Postgres", async () => (await fetch(`http://127.0.0.1:${pg}`)).ok);
  for (const step of ["migrate", "seed"]) {
    const r = spawnSync("npx", ["tsx", `src/cli/${step}.ts`], { cwd: join(root, "packages/db"), env: { ...process.env, DATABASE_URL: url }, encoding: "utf8" });
    if (r.status !== 0) throw new Error(`${step} failed: ${r.stdout}${r.stderr}`);
  }
  const all = { DATABASE_URL: url, AUTH_SECRET: "test-only-secret-not-used-anywhere-else", LIMIT_SCALE: "1000", RTK_ACCOUNT_ID: "", RTK_APP_ID: "", RTK_API_TOKEN: "", ...vars };
  const worker = () => run("npx", ["wrangler", "dev", "--port", String(port), "--inspector-port", String(port + 1000), "--persist-to", state, ...Object.entries(all).flatMap(([k, v]) => ["--var", `${k}:${v}`])], join(root, "apps/server"));
  const base = `http://127.0.0.1:${port}`;
  const healthy = () => until("Worker", async () => (await fetch(`${base}/api/health`)).ok);
  let w = worker();
  try { await healthy(); } catch (e) { throw new Error(`${e}\n${log.join("").slice(-4000)}`, { cause: e }); }
  return {
    base, databaseUrl: url, log,
    /** Kill the server the hard way, as a crash or an eviction would, and bring it back with the same storage. */
    async crash() { await kill(w); await until("port to close", async () => !(await fetch(`${base}/api/health`).then(() => true, () => false))); w = worker(); await healthy(); },
    async stop() { await Promise.all(kids.map(kill)); rmSync(state, { recursive: true, force: true }); },
  };
}
