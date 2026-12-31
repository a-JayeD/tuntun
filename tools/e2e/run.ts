/**
 * Two real browsers play the built game against a real Worker, room and database.
 *   pnpm build:web:test && pnpm test:e2e [--chapter 1] [--size desktop|phone|small|tablet] [--from stage [--stages 1]] [--shots dir] [--base http://… [--db postgres://…]]
 */
import { mkdirSync } from "node:fs";
import { startStack } from "../../apps/server/test/stack";
import { begin, pair, pairAt, playThrough, playwright, type Size, unlock } from "./pair";
const arg = (k: string, d: string) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; };
const limit = Number(arg("limit", "480")) * 1000, chapter = Number(arg("chapter", "1")), size = arg("size", "desktop") as Size, shots = arg("shots", ""), given = arg("base", ""), port = 8950 + chapter * 3;
const stack = given ? null : await startStack({ port, pg: port - 3300 }), base = given || stack!.base;
const browser = await playwright.chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required"] });
let code = 0; const seats: { p1?: any; p2?: any } = {};
try {
  const databaseUrl = arg("db", "") || (given ? `postgres://dev:dev@localhost:${Number(new URL(given).port) - 3000}/tuntun` : stack!.databaseUrl), from = arg("from", ""), stages = Number(arg("stages", "99"));
  const { p1, p2 } = from ? await pairAt(browser, base, databaseUrl, chapter, from, size) : await pair(browser, base, size); Object.assign(seats, { p1, p2 });
  if (!from) { if (chapter > 1) await unlock(databaseUrl, p1, chapter); await begin(p1, p2, chapter); }
  const done = new Set<string>(), english = new Map<string, string>();
  if (shots) mkdirSync(shots, { recursive: true });
  const snap = async (n: string) => { if (shots) await Promise.all([p1, p2].map((p, i) => p.shot(`${shots}/${n}-${i + 1}.png`))); };
  const r = await playThrough(p1, p2, { trace: true, limitMs: limit, english, until: (v) => { if (v.stage) done.add(v.stage.id); return done.size > stages; }, onStage: (s) => snap(s), onPanel: async (s, r, p) => { if (shots) await p.shot(`${shots}/${s}-panel-${r}.png`); } });
  if (r.result) await snap("complete");
  for (const [t, k] of english) if (![p1.name, p2.name].some((n) => t.replaceAll(n, "").match(/[A-Za-z]{2}/) === null)) console.log(`english ${k}\t${t}`);
  console.log(JSON.stringify(r)); if (p1.errors.length + p2.errors.length) { console.log("Page errors:", [...p1.errors, ...p2.errors].slice(0, 12)); code = 1; }
} catch (e) { console.error(e); if (shots) await Promise.all([seats.p1, seats.p2].filter(Boolean).map((p, i) => p.shot(`${shots}/failed-${i + 1}.png`).catch(() => {}))); console.log([...(seats.p1?.errors ?? []), ...(seats.p2?.errors ?? [])].slice(0, 12)); code = 1; }
await browser.close(); await stack?.stop(); process.exit(code);
