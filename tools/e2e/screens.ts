/**
 * Visits every screen outside the puzzles at one window size and takes its picture, then checks that nothing is cut off,
 * nothing scrolls sideways and every control is big enough to press.
 *   tsx tools/e2e/screens.ts --base http://… --size phone --shots dir
 */
import { mkdirSync } from "node:fs";
import { pairAt, playwright, Seat, sleep, type Size } from "./pair";
const arg = (k: string, d: string) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; };
const base = arg("base", "http://127.0.0.1:8791"), size = arg("size", "desktop") as Size, shots = arg("shots", "shots"), db = `postgres://dev:dev@localhost:${Number(new URL(base).port) - 3000}/tuntun`;
mkdirSync(shots, { recursive: true });
const browser = await playwright.chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] });
const problems: string[] = [];
/** What a person with thumbs would trip over. */
async function look(p: Seat, name: string) {
  await sleep(700); await p.shot(`${shots}/${name}.png`, 2);
  for (const t of new Set(await p.english())) console.log(`english ${name}\t${t}`); // names and numbers aside, there should be none
  const found = await p.page.evaluate(() => {
    const out: string[] = [], W = innerWidth, H = innerHeight, d = document.scrollingElement!;
    if (d.scrollWidth > W + 1) out.push(`scrolls sideways to ${d.scrollWidth}`);
    for (const e of document.querySelectorAll<HTMLElement>("[role=button],[role=link],[role=switch],[role=slider],[role=radio],[role=tab],button,input,a")) {
      const r = e.getBoundingClientRect(); if (!r.width || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      const name = (e.dataset.testid || e.getAttribute("aria-label") || e.textContent || e.tagName).slice(0, 40);
      if (Math.min(r.width, r.height) < 30) out.push(`${name}: only ${Math.round(r.width)}×${Math.round(r.height)}`);
      if (r.left < -1 || r.right > W + 1) { let s = e.parentElement, ok = false; while (s) { if (s.scrollWidth > s.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(s).overflowX)) ok = true; s = s.parentElement; } if (!ok) out.push(`${name}: runs off the side`); }
      if (r.top < H && r.bottom > H + 1) { let s = e.parentElement, ok = false; while (s) { if (/auto|scroll/.test(getComputedStyle(s).overflowY) && s.scrollHeight > s.clientHeight + 1) ok = true; s = s.parentElement; } if (!ok) out.push(`${name}: runs off the bottom`); }
      if (!e.getAttribute("aria-label") && !e.textContent?.trim() && !(e as HTMLInputElement).placeholder) out.push(`${name}: has no name for screen readers`);
    }
    return out;
  });
  for (const f of new Set(found)) problems.push(`${name}: ${f}`);
}
try {
  const a = await Seat.open(browser, base, "Mira", size); // Somebody new.
  await a.page.goto("/start"); await sleep(2500); await look(a, "01-opening"); await a.tap("skip-opening"); await look(a, "02-landing");
  await a.tap("begin"); await look(a, "03-enter"); await a.id("name").fill("Mira"); await a.tap("submit"); await a.id("save-look").waitFor(); await look(a, "04-look");
  await a.tap("save-look"); await a.id("atlas").waitFor(); await sleep(600); await look(a, "05-map-alone");
  await a.page.goto("/together"); await look(a, "06-together"); if (await a.has("new-duo")) { await a.tap("new-duo"); await look(a, "07-invite"); }
  const { p1, p2 } = await pairAt(browser, base, db, Number(arg("chapter", "2")), arg("stage", "camp"), size, "low", ["Mira", "Ash"], { lobby: (p) => look(p, "08-lobby"), intro: async (p) => { await sleep(1500); await look(p, "09-intro"); } });
  await p1.id("world").waitFor(); await look(p1, "10-play");
  for (const [open, name] of [["open-hints", "11-hints"], ["open-journal", "12-journal"], ["open-bag", "13-bag"], ["open-chat", "14-chat"], ["emotes", "15-gestures"], ["open-menu", "16-menu"]]) {
    if (!(await p1.has(open))) { problems.push(`${name}: no way to open it`); continue; }
    await p1.tap(open); await look(p1, name); if (name === "16-menu") await look(p2, "17-paused-partner"); await p1.page.keyboard.press("Escape"); await sleep(400);
  }
  if (await p1.has("voice-dock")) { await p1.tap("voice-settings").catch(() => problems.push("voice settings did not open")); await look(p1, "18-voice-sheet"); }
  for (const [path, name] of [["/map", "20-map"], ["/album", "22-album"], ["/progress", "23-progress"], ["/settings", "24-settings"], ["/voice", "25-voice"], ["/together", "26-together"], ["/character", "27-character"]]) { await p2.page.goto(path); await sleep(500); await look(p2, name); }
  const c = await Seat.open(browser, base, "Lost", size); await c.page.goto("/i/NOPE99"); await sleep(1500); await look(c, "30-bad-invite"); await c.page.goto("/nowhere"); await sleep(1500); await look(c, "31-not-found");
  for (const p of [a, p1, p2, c]) problems.push(...p.errors);
} catch (e) { problems.push(`Stopped: ${String((e as Error).stack).split("\n").filter((l) => !/^\S*\s+[-\d]/.test(l)).slice(0, 4).join(" | ")}`); }
console.log(problems.length ? problems.join("\n") : "Nothing found.");
await browser.close(); process.exit(0);
