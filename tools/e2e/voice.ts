/**
 * Two browsers with microphones talk to each other through the real RealtimeKit service.
 *   tsx tools/e2e/voice.ts --base http://…            the server hands out the voice tokens (needs the RTK_* secrets)
 *   tsx tools/e2e/voice.ts --base http://… --tokens f  f holds two participant tokens as a JSON list, for trying the client alone
 *   tsx tools/e2e/voice.ts --base http://… --stand-in  no RealtimeKit: a direct call between the two pages (see stand-in.ts)
 * Chromium's made-up microphone beeps once a second, so silence and sound are easy to tell apart.
 */
import { readFileSync } from "node:fs";
import { pairAt, playwright, Seat, sleep } from "./pair";
import { standIn } from "./stand-in";
const arg = (k: string, d = "") => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; };
const base = arg("base", "http://127.0.0.1:8791"), db = arg("db", `postgres://dev:dev@localhost:${Number(new URL(base).port) - 3000}/tuntun`), tokens = arg("tokens") ? (JSON.parse(readFileSync(arg("tokens"), "utf8")) as string[]) : null, shots = arg("shots"), local = process.argv.includes("--stand-in");
let down = false; const pages: Seat[] = [];
const proxy = process.env.HTTPS_PROXY && !local ? { server: process.env.HTTPS_PROXY, bypass: "localhost,127.0.0.1" } : undefined;
const browser = await playwright.chromium.launch({ proxy, args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required"] });
let bad = 0; const check = (what: string, ok: boolean, more: unknown = "") => { if (!ok) bad++; console.log(`${ok ? "pass" : "FAIL"}  ${what}${more === "" ? "" : `  (${typeof more === "string" ? more : JSON.stringify(more)})`}`); };
const state = (p: Seat) => p.page.evaluate(() => { const { status, message, mic, muted, partnerHere, partnerMuted, partnerLevel, level, quality, needsTap, inputs, outputs } = (globalThis as any).__voice.getState(); return { status, message, mic, muted, partnerHere, partnerMuted, partnerLevel, level, quality, needsTap, inputs: inputs.length, outputs: outputs.length }; });
const until = async (p: Seat, ok: (s: Awaited<ReturnType<typeof state>>) => boolean, ms: number) => { const end = Date.now() + ms; let s = await state(p).catch(() => null); // null while a page is still loading
  while (!(s && ok(s)) && Date.now() < end) { await sleep(200); s = await state(p).catch(() => null); } return { ok: !!s && ok(s), s: s! }; };
/** The loudest the partner got while we listened. */
const heard = async (p: Seat, ms = 2600) => { let top = 0; for (const end = Date.now() + ms; Date.now() < end;) { top = Math.max(top, (await state(p)).partnerLevel); await sleep(40); } return top; };
try {
  const log: string[] = [];
  const { p1, p2 } = await pairAt(browser, base, db, 1, "power", "desktop", "low", ["Mira", "Ash"], { before: async (p, i) => {
    p.page.on("console", (m) => { if (/realtime|rtk|webrtc|ice/i.test(m.text())) log.push(`${p.name}: ${m.text().slice(0, 200)}`); });
    p.page.on("requestfailed", (r) => { if (/realtime/.test(r.url())) log.push(`${p.name}: ${r.failure()?.errorText} ${r.url().slice(0, 120)}`); });
    await p.ctx.addInitScript(() => { const play = HTMLMediaElement.prototype.play; (globalThis as any).__audio = new Set(); HTMLMediaElement.prototype.play = function (...a) { (globalThis as any).__audio.add(this); return play.apply(this, a); }; });
    pages[i] = p;
    if (local) { await p.ctx.exposeFunction("__signal", (m: string) => pages[1 - i]?.page.evaluate((x) => (globalThis as any).__receive?.(x), m).catch(() => {})); await p.ctx.addInitScript("globalThis.__name = (f) => f"); await p.ctx.addInitScript(standIn); }
    if (tokens || local) await p.page.route("**/api/duos/*/voice", (r) => (down && !i ? r.abort() : r.fulfill({ json: { provider: "realtimekit", authToken: tokens?.[i] ?? "stand-in", meetingId: "test" } })));
  } });
  const [a, b] = await Promise.all([p1, p2].map((p) => until(p, (s) => s.status === "live" && s.partnerHere, 30_000)));
  check("both are connected, and each sees the other in the call", a.ok && b.ok, a.ok && b.ok ? "" : { a: a.s, b: b.s });
  if (!a.ok || !b.ok) { console.log([...new Set(log)].slice(0, 20).join("\n")); throw new Error("no call"); }
  const [h1, h2] = await Promise.all([heard(p1), heard(p2)]); check("each hears the other", h1 > 0.05 && h2 > 0.05, { p1: h1, p2: h2 });
  if (shots) await p1.shot(`${shots}/voice-live.png`);
  await p1.tap("mute"); const m = await until(p2, (s) => s.partnerMuted, 6000), quiet = await heard(p2); check("mute: the partner is told, and hears nothing", m.ok && quiet < 0.03, { quiet }); await p1.tap("mute");
  const back = await until(p2, (s) => !s.partnerMuted, 6000); check("unmute: heard again", back.ok && (await heard(p2)) > 0.05);
  await p1.page.evaluate(() => (globalThis as any).__settings("voice", { mode: "ptt" })); await sleep(700); const shut = await heard(p2);
  await p1.page.keyboard.down("v"); await sleep(500); const open = await heard(p2); await p1.page.keyboard.up("v"); await sleep(900); const shut2 = await heard(p2);
  check("push to talk: silent, heard while V is held, silent again", shut < 0.03 && open > 0.05 && shut2 < 0.03, { shut, open, shut2 }); await p1.page.evaluate(() => (globalThis as any).__settings("voice", { mode: "open" }));
  const out = () => p1.page.evaluate(() => [...(globalThis as any).__audio].filter((e: any) => e.srcObject).map((e: any) => e.muted || e.volume === 0));
  const before = await out(); await p1.tap("deafen"); await sleep(400); const deaf = await out(); await p1.tap("deafen"); await sleep(400); const after = await out();
  check("deafen silences the partner here, and undoes it", before.at(-1) === false && deaf.at(-1) === true && after.at(-1) === false, { before, deaf, after });
  if (local) { down = true; await p1.page.evaluate(() => (globalThis as any).__dropCall()); } else await p1.ctx.setOffline(true);
  await sleep(9000); const during = (await state(p1)).status; down = false; await p1.ctx.setOffline(false);
  const [r1, r2] = await Promise.all([p1, p2].map((p) => until(p, (s) => s.status === "live" && s.partnerHere, 40_000))); check("after nine seconds without a network, voice comes back by itself", r1.ok && r2.ok && (await heard(p2)) > 0.05, { during });
  await p1.page.reload(); const re = await until(p2, (s) => s.partnerHere && !s.partnerMuted, 30_000); check("after a reload, voice comes back by itself", re.ok && (await heard(p2)) > 0.05);
  if (local) {
    await p1.ctx.addInitScript(() => { (globalThis as any).__denyMic = true; }); await p1.page.reload(); const no = await until(p1, (s) => s.status === "listening" && s.partnerHere, 30_000);
    check("with the microphone refused, the partner is still heard and the game says so", no.ok && (await heard(p1)) > 0.05, { status: no.s.status, mic: no.s.mic });
    if (shots) await p1.shot(`${shots}/voice-refused.png`);
  }
  const c = await Seat.open(browser, base, "Eve"); const duoId = await p1.page.evaluate(() => (globalThis as any).__room?.getState().duoId ?? null) ?? (await (await p1.ctx.request.get("/api/duos")).json()).duos?.[0]?.id;
  await c.ctx.request.post("/api/auth/guest", { headers: { "x-tuntun-client": "web" }, data: { name: "Eve" } }); const spy = await c.ctx.request.post(`/api/duos/${duoId}/voice`, { headers: { "x-tuntun-client": "web" }, data: {} }); check("a stranger is refused a voice token", !!duoId && [403, 404].includes(spy.status()), { status: spy.status() });
  check("no errors on either page", !p1.errors.length && !p2.errors.length, [...p1.errors, ...p2.errors].slice(0, 5));
} catch (e) { bad++; console.log(String((e as Error).message).split("\n")[0]); }
await browser.close(); process.exit(bad ? 1 : 0);
