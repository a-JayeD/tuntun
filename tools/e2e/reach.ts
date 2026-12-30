/**
 * Walks to everything in the first stage of a chapter in a real browser, and reports what cannot be reached or opened.
 *   npx tsx tools/e2e/reach.ts <chapter> <base>
 */
import { begin, pair, playwright, sleep, unlock, type Seat } from "./pair";
const chapter = Number(process.argv[2] ?? 2), base = process.argv[3] ?? "http://127.0.0.1:8791";
const browser = await playwright.chromium.launch();
const { p1, p2 } = await pair(browser, base);
if (chapter > 1) await unlock(`postgres://dev:dev@localhost:${Number(new URL(base).port) - 3000}/tuntun`, p1, chapter);
await begin(p1, p2, chapter);
for (let i = 0; i < 300; i++) { const [a, b] = await Promise.all([p1.view(), p2.view()]); if (a?.view?.stage && b?.view?.stage) break; for (const p of [p1, p2]) if (await p.has("skip")) await p.tap("skip", 1500).catch(() => {}); await sleep(120); }
const visit = async (s: Seat) => {
  const v = (await s.view())!.view!, here = v.pos[v.seat].scene;
  for (const p of v.stage!.props.filter((q) => !(q.look as any)?.scene || (q.look as any).scene === here)) {
    if (p.goto) continue;
    await s.walk(p.x, p.z, p.id); await sleep(150);
    const n = (await s.view())!, me = n.me, d = Math.hypot(me.x - p.x, me.z - p.z);
    console.log(`${v.role} ${p.id.padEnd(12)} at ${p.x},${p.z}  stood ${me.x.toFixed(1)},${me.z.toFixed(1)} (${d.toFixed(1)} m)${p.opens ? `  opened: ${n.panel}` : ""}${d > 2.2 ? "  OUT OF REACH" : ""}`);
  }
};
await Promise.all([visit(p1), visit(p2)]);
await browser.close(); process.exit(0);
