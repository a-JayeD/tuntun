/**
 * The ordinary things, done with real key presses, clicks and touches: moving, using things, talking in writing,
 * pausing, changing settings, finishing a chapter, and coming back later on another device.
 *   tsx tools/e2e/everyday.ts --base http://…
 */
import { bangla, banglaShape } from "@tuntun/content";
import { begin, pairAt, playThrough, playwright, Seat, sleep, unlock } from "./pair";
const arg = (k: string, d = "") => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; };
const base = arg("base", "http://127.0.0.1:8791"), db = arg("db", `postgres://dev:dev@localhost:${Number(new URL(base).port) - 3000}/tuntun`), only = arg("only");
let bad = 0; const check = (what: string, ok: boolean, more: unknown = "") => { if (!ok) bad++; console.log(`${ok ? "pass" : "FAIL"}  ${what}${more === "" ? "" : `  (${typeof more === "string" ? more : JSON.stringify(more)})`}`); };
const browser = await playwright.chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] });
const at = async (p: Seat, seat: "p1" | "p2") => { const q = (await p.view())!.view!.pos[seat]; return { x: q.x, z: q.z }; }, far = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
const until = async (ok: () => Promise<boolean>, ms = 8000) => { for (const end = Date.now() + ms; Date.now() < end; await sleep(150)) if (await ok().catch(() => false)) return true; return false; };
/** The screens are in Bangla. This finds an English sentence there by what the game itself makes of it. */
const bn = (text: string) => banglaShape(text, (x) => x === "Mira" || x === "Ash") ?? bangla(text);
const says = (p: Seat, text: string) => until(async () => (await p.page.getByText(bn(text), { exact: false }).locator("visible=true").count()) > 0);
const said = (p: Seat, text: string) => until(async () => (await p.page.getByText(text, { exact: false }).locator("visible=true").count()) > 0);
const part = async (name: string, f: () => Promise<void>) => { if (only && only !== name) return; console.log(`== ${name}`); try { await f(); } catch (e) { bad++; console.log(`FAIL  stopped: ${String((e as Error).message).split("\n").slice(0, 3).join(" ")}`); } for (const c of browser.contexts()) await c.close(); };
const headers = { "x-tuntun-client": "web" };

await part("join", async () => {
  const p1 = await Seat.open(browser, base, "Mira"), p2 = await Seat.open(browser, base, "Ash", "upright");
  await p2.page.goto("/start"); check("a phone held upright is asked to turn", await until(() => p2.has("turn-phone"))); if (arg("shots")) await p2.shot(`${arg("shots")}/turn.png`);
  await p2.page.setViewportSize({ width: 844, height: 390 }); check("turning it is enough", await until(async () => !(await p2.has("turn-phone"))));
  await p1.signIn(); await p1.id("atlas").waitFor(); await p1.tap("new-duo"); await p1.id("invite-code").waitFor(); const number = (await p1.id("invite-code").innerText()).trim(); check("the invitation is two digits", /^[1-9]\d$/.test(number), number); if (arg("shots")) await p1.shot(`${arg("shots")}/number.png`);
  await p2.signIn(); await p2.id("atlas").waitFor(); await p2.page.goto("/together"); await p2.id("code").fill([...number].map((d) => String.fromCharCode(0x9e6 + Number(d))).join("")); check("Bangla digits work too", (await p2.id("code").inputValue()) === number); await p2.tap("join-code");
  check("the number shows who is behind it", await says(p2, "Mira is holding the other end")); await p2.tap("accept"); check("knocking waits", await until(() => p2.has("knocking")));
  check("the inviter is asked", await until(async () => (await p1.id("knock-sheet").innerText()).includes(bn("Ash wants to join")))); if (arg("shots")) { await p1.shot(`${arg("shots")}/knock.png`); await p2.shot(`${arg("shots")}/waiting.png`); }
  await p1.tap("keep-out"); check("a no is a no", await says(p2, "Mira did not let you in. Check the number with your partner.")); check("and it is not inside", new URL(p2.page.url()).pathname === `/i/${number}`);
  await sleep(31_000); await p2.tap("accept"); await p1.tap("let-in", 20_000); check("a yes opens the lobby", await until(() => p2.has("lobby"), 15_000)); check("and the inviter sees them", await says(p1, "You and Ash"));
  await p2.page.goto("/settings"); await p2.page.getByText(bn("Reading"), { exact: true }).locator("visible=true").last().click(); const toggle = () => p2.page.getByRole("switch", { name: bn("In Bangla") }); await toggle().waitFor();
  const lines = async () => { await p2.page.goto("/map"); await p2.id("chapter-sheet").waitFor(); return p2.id("chapter-sheet").innerText(); }; check("the map speaks Bangla", /[\u0980-\u09ff]/.test(await lines()));
  await p2.page.goto("/settings"); await p2.page.getByText(bn("Reading"), { exact: true }).locator("visible=true").last().click(); await toggle().click(); await sleep(900); check("and can be switched back to English", !/[\u0980-\u09ff]/.test(await lines()));
  check("no errors", !p1.errors.length && !p2.errors.length, [...p1.errors, ...p2.errors].slice(0, 4));
});

await part("desktop", async () => {
  const { p1, p2 } = await pairAt(browser, base, db, 1, "power"); await until(async () => !!(await p1.view())?.view?.stage && !!(await p2.view())?.view?.stage);
  const a0 = await at(p1, "p1"); await p1.page.keyboard.down("KeyD"); await sleep(900); await p1.page.keyboard.up("KeyD"); await sleep(500); const a1 = await at(p1, "p1");
  check("WASD walks", far(a0, a1) > 0.8, { metres: +far(a0, a1).toFixed(2) });
  await p1.page.keyboard.down("ArrowLeft"); await sleep(700); await p1.page.keyboard.up("ArrowLeft"); await sleep(600); const a2 = await at(p1, "p1");
  check("the arrow keys walk", far(a1, a2) > 0.5, { metres: +far(a1, a2).toFixed(2) });
  check("the partner sees it happen", far(await at(p2, "p1"), a2) < 0.4);
  await p1.page.mouse.click(640, 560); await sleep(1800); const a3 = await at(p1, "p1"); check("clicking the ground walks there", far(a2, a3) > 0.3, { metres: +far(a2, a3).toFixed(2) });
  // Use whatever is nearest, with the E key.
  const prop = (await p1.view())!.view!.stage!.props.find((x) => x.opens && !x.disabled)!; await p1.walk(prop.x, prop.z); await sleep(400); await p1.page.keyboard.press("KeyE");
  check("E opens what you stand next to", await until(async () => !!(await p1.view())?.panel), prop.id); await p1.page.keyboard.press("Escape"); check("Escape closes it", await until(async () => !(await p1.view())?.panel));
  await p1.page.keyboard.press("KeyT"); await p1.id("chat-input").fill("The third lever, I think"); await p1.page.keyboard.press("Enter"); check("a written message reaches the partner", await said(p2, "The third lever, I think")); await sleep(400);
  check("the box is ready for the next one", (await p1.page.evaluate(() => document.activeElement?.tagName)) === "INPUT");
  await p1.page.keyboard.press("Escape"); await p2.tap("open-chat"); check("and is in their notes", await until(async () => /third lever/.test(await p2.id("chat-sheet").innerText()))); await p2.page.keyboard.press("Escape"); await sleep(400);
  await p1.page.keyboard.press("Escape"); check("Escape pauses for both", await until(async () => !!(await p1.view())?.paused && !!(await p2.view())?.paused)); await p1.tap("menu-resume"); check("and resuming resumes both", await until(async () => !(await p1.view())?.paused && !(await p2.view())?.paused));
  const here = (await p1.view())!.view!.stage!.id; await p1.page.reload(); check("refreshing the page goes straight back into the story", await until(async () => (await p1.view())?.view?.stage?.id === here, 20_000)); if (await until(() => p1.has("intro-go"), 5000)) await p1.tap("intro-go"); await until(async () => !(await p1.view())?.paused && !(await p2.view())?.paused, 15_000);
  // Settings changed in the game are kept, on this device and on the account.
  await p1.page.keyboard.press("Escape"); await p1.tap("menu-settings"); await p1.page.getByText(bn("Picture"), { exact: true }).locator("visible=true").last().click(); await p1.page.getByText(bn("Medium"), { exact: true }).locator("visible=true").last().click(); await sleep(1200);
  const saved = (await (await p1.ctx.request.get("/api/me")).json()).me.settings?.graphics?.quality, stored = await p1.page.evaluate(() => JSON.parse(localStorage.getItem("tuntun.settings")!).graphics.quality); check("a setting is saved here and on the account", saved === "medium" && stored === "medium", { saved, stored });
  // Give the guest an account, close everything, and come back somewhere else.
  const email = `t${Date.now()}@example.com`, claimed = await p1.ctx.request.post("/api/auth/claim", { headers, data: { email, password: "a-long-test-passphrase" } }); check("a guest can keep their progress with an account", claimed.ok(), { status: claimed.status() });
  const stage = (await p2.view())!.view!.stage!.id; await p1.ctx.close(); check("the partner is told and the game waits", await until(async () => !!(await p2.view())?.paused, 40_000));
  const p3 = await Seat.open(browser, base, "Mira"); await p3.page.goto("/start"); await p3.tap("skip-opening"); await p3.tap("have-account"); await p3.id("email").fill(email); await p3.id("password").fill("a-long-test-passphrase"); await p3.tap("submit");
  await p3.id("atlas").waitFor(); check("settings came along to the new device", (await p3.page.evaluate(() => (globalThis as any).__settings && fetch("/api/me").then((r) => r.json()).then((r) => r.me.settings.graphics.quality))) === "medium");
  await p3.tap("to-lobby", 20_000); const back = async () => (await p3.view())?.view?.stage?.id === stage; if (!(await until(back, 4000))) { if (await p3.has("start")) await p3.tap("start"); if (await p3.has("play")) await p3.tap("play"); if (await until(() => p3.has("intro-go"), 8000)) await p3.tap("intro-go"); }
  if (await until(() => p3.has("resume"), 5000)) await p3.tap("resume"); // it was paused from the menu when the first device went
  check("and the story carries on where it stopped", (await until(back, 15_000)) && (await until(async () => !(await p2.view())?.paused, 15_000)), { stage, at: (await p3.view())?.view?.stage?.id, url: new URL(p3.page.url()).pathname });
  check("no errors", !p1.errors.length && !p2.errors.length && !p3.errors.length, [...p1.errors, ...p2.errors, ...p3.errors].slice(0, 4));
});

await part("touch", async () => {
  const { p1, p2 } = await pairAt(browser, base, db, 1, "power", "phone"); await until(async () => !!(await p1.view())?.view?.stage && !!(await p2.view())?.view?.stage);
  const box = (await p1.id("stick").boundingBox())!, x = box.x + box.width / 2, y = box.y + box.height / 2, cdp = await p1.ctx.newCDPSession(p1.page), touch = (type: string, px: number, py: number) => cdp.send("Input.dispatchTouchEvent", { type: type as "touchStart", touchPoints: type === "touchEnd" ? [] : [{ x: px, y: py, id: 1 }] });
  const a0 = await at(p1, "p1"); await touch("touchStart", x, y); for (let i = 1; i <= 8; i++) { await touch("touchMove", x + i * 5, y); await sleep(30); } await sleep(900); await touch("touchEnd", 0, 0); await sleep(600); const a1 = await at(p1, "p1");
  check("the joystick walks", far(a0, a1) > 0.8, { metres: +far(a0, a1).toFixed(2) }); await sleep(500); check("and lets go", far(a1, await at(p1, "p1")) < 0.15);
  await p1.page.touchscreen.tap(330, 250); await sleep(1800); const a2 = await at(p1, "p1"); check("tapping the ground walks there", far(a1, a2) > 0.3, { metres: +far(a1, a2).toFixed(2) });
  check("the partner sees it happen", far(await at(p2, "p1"), a2) < 0.4); check("no errors", !p1.errors.length && !p2.errors.length, [...p1.errors, ...p2.errors].slice(0, 4));
});

await part("open", async () => {
  // The whole story was opened for them beforehand. Finishing a chapter still leads on to the next.
  const { p1, p2 } = await pairAt(browser, base, db, 1, "beacon", "phone", "low", ["Mira", "Ash"], { lobby: async (p) => { await unlock(db, p, 18); await p.page.reload(); await p.id("ready").waitFor(); await sleep(1200); } }); await playThrough(p1, p2, { limitMs: 150_000 });
  await until(() => p1.has("complete"), 20_000); const label = (await p1.id("to-lobby").innerText()).trim(); check("with every chapter open, the button still leads to the next", label === bn("On to the next chapter"), label); if (arg("shots")) await p1.shot(`${arg("shots")}/onwards.png`, 2);
  await p1.tap("to-lobby"); check("and the lobby is ready for Chapter 2", await until(async () => /The Island That Breathes|যে দ্বীপ শ্বাস নেয়/.test((await p1.id("lobby").innerText()).normalize("NFC")) , 15_000), (await p1.id("lobby").innerText()).replace(/\s+/g, " ").slice(0, 120)); if (arg("shots")) await p1.shot(`${arg("shots")}/onwards-lobby.png`, 2);
  await begin(p1, p2); check("which then starts", await until(async () => (await p1.view())?.view?.chapter === 2, 20_000)); check("no errors", !p1.errors.length && !p2.errors.length, [...p1.errors, ...p2.errors].slice(0, 4));
});

await part("finish", async () => {
  const { p1, p2 } = await pairAt(browser, base, db, 1, "beacon"); await playThrough(p1, p2, { limitMs: 150_000 });
  check("both reach the chapter's end", (await until(() => p1.has("complete"), 20_000)) && (await until(() => p2.has("complete"), 20_000))); if (arg("shots")) await p1.shot(`${arg("shots")}/complete.png`);
  await p1.tap("complete-map", 40_000); await p1.id("atlas").waitFor(); await p1.page.goto("/album"); await p1.id("album").waitFor(); check("the memory is in the album", await says(p1, "The Lighthouse at Low Tide")); if (arg("shots")) await p1.shot(`${arg("shots")}/album.png`);
  await p1.page.goto("/progress"); await p1.id("progress").waitFor(); check("progress counts it", await until(async () => /18টা অধ্যায়ের 1টা/.test(await p1.id("progress").innerText())), (await p1.id("progress").innerText()).replace(/\s+/g, " ").slice(0, 160));
  await p1.tap("report"); await p1.id("report-details").fill("Only a test"); await p1.tap("report-send"); check("a player can be reported", await says(p1, "Thank you. Your report has been saved for the people who run this server.")); await p1.page.keyboard.press("Escape"); await sleep(500);
  await p1.tap("archive"); check("archiving asks first", await says(p1, "Archive this journey?")); if (arg("shots")) await p1.shot(`${arg("shots")}/archive.png`); await p1.page.keyboard.press("Escape");
  await p2.page.goto("/map"); await p1.page.goto("/map"); await begin(p1, p2); check("and the second chapter opens", await until(async () => (await p1.view())?.view?.chapter === 2, 20_000)); check("no errors", !p1.errors.length && !p2.errors.length, [...p1.errors, ...p2.errors].slice(0, 4));
});
await browser.close(); console.log(bad ? `${bad} failed` : "All passed."); process.exit(bad ? 1 : 0);
