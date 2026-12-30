import { Seat, playwright, sleep } from "./pair";
const S = process.argv[2], base = process.argv[3], browser = await playwright.chromium.launch();
const p = await Seat.open(browser, base, "Mira", "desktop", "high"); const t0 = Date.now(), lap = (n: string) => console.log(((Date.now() - t0) / 1000).toFixed(1), n);
try {
  await p.page.goto("/"); await sleep(4000); lap("opening"); await p.page.screenshot({ path: `${S}/opening.png` });
  await p.tap("skip-opening"); await sleep(1200); await p.page.screenshot({ path: `${S}/landing.png` }); lap("landing");
  await p.tap("begin"); await sleep(800); await p.page.screenshot({ path: `${S}/enter.png` }); await p.id("name").fill("Mira"); await p.tap("submit"); await sleep(2500); await p.page.screenshot({ path: `${S}/character.png` }); lap("character");
  await p.tap("save-look"); await sleep(4000); await p.page.screenshot({ path: `${S}/map.png` }); lap("map");
  await p.tap("open-together"); await sleep(700); await p.tap("new-duo"); await sleep(1500); await p.page.screenshot({ path: `${S}/together.png` }); lap("together");
} catch (e) { console.log(String(e).slice(0, 700)); await p.page.screenshot({ path: `${S}/failed.png` }); }
console.log(p.errors); await browser.close();
