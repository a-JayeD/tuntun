/**
 * Plays one chapter on a published game, as two guests, over the public internet:
 *   npx tsx tools/live-check.ts https://tuntun.example.workers.dev [chapter 1]
 * It leaves two guest players and one finished journey behind, which is why it plays once and no more.
 */
import { Agent } from "node:https";
import { Player, begin, duo, play, sleep } from "../apps/server/test/player";

const base = process.argv[2]?.replace(/\/$/, "");
if (!base?.startsWith("https://")) { console.error("Give the address of the published game, starting with https://"); process.exit(2); }
Player.agent = new Agent({ proxyEnv: process.env } as ConstructorParameters<typeof Agent>[0]);
let bad = 0;
const check = (what: string, ok: unknown, more = "") => { console.log(`${ok ? "pass" : "FAIL"}  ${what}${more ? `  (${more})` : ""}`); if (!ok) bad++; };

const health = (await (await fetch(`${base}/api/health`)).json()) as { ok: boolean; voice: boolean; chapters: number };
check("the server answers", health.ok, `voice ${health.voice ? "on" : "not set up"}, ${health.chapters} chapters`);
const { p1, p2, duoId } = await duo(base, "Test One", "Test Two");
check("two guests share a room", p1.lobby?.members.length === 2 && p2.lobby?.members.length === 2);

const stranger = new Player(base);
check("nobody gets in without signing in", (await stranger.ticket(duoId)).status === 401 && (await stranger.api("POST", `/duos/${duoId}/voice`)).status === 401);

await begin(p1, p2, { chapter: 1 });
const trips: number[] = [], act = p1.act.bind(p1);
p1.act = async (a) => { const at = Date.now(), ack = await act(a); trips.push(Date.now() - at); return ack; };
const began = Date.now(), saves = () => p1.log.filter((m) => m.t === "CHECKPOINT_COMPLETED").length;
await play(p1, p2, () => saves() >= 2);
p2.drop();
await p1.waitFor("the pause", () => p1.paused, 60_000);
check("the story waits when one player drops", p1.paused);
await sleep(1000);
await p2.join(duoId);
await p1.waitFor("the return", () => !p1.paused);
check("the player comes back to the same place", p2.view?.beat === p1.view?.beat);
const refused = await play(p1, p2);
await p2.waitFor("the result", () => p1.result && p2.result);
trips.sort((a, b) => a - b);
check("the chapter finishes for both", JSON.stringify(p1.result) === JSON.stringify(p2.result), `${Math.round((Date.now() - began) / 1000)} s, ${saves()} checkpoints, ${refused.length} refused moves, an answer takes ${trips[trips.length >> 1]} ms`);

p1.leave(); p2.leave();
type Saved = { campaign: { chapters: { status: string }[]; totals: { contributions: Record<string, number> } } };
let saved: Saved | null = null;
for (let i = 0; i < 20 && saved?.campaign.chapters[0].status !== "complete"; i++) { await sleep(1000); saved = (await p2.api<Saved>("GET", `/duos/${duoId}/campaign`)).data; }
check("it is saved, and Chapter 2 is open", saved?.campaign.chapters[0].status === "complete" && saved.campaign.chapters[1].status === "unlocked", JSON.stringify(saved?.campaign.totals.contributions));
console.log(bad ? `${bad} failed.` : "All passed.");
process.exit(bad ? 1 : 0);
