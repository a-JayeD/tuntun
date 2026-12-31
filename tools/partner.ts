/**
 * A pretend partner for trying the phone app by hand or on an emulator: types the number, waits to be let in, and then
 * agrees with whatever the other player does until the first puzzle.
 *   npx tsx tools/partner.ts https://tuntun.example.workers.dev 47 [seconds 240]
 */
import { Player, sleep } from "../apps/server/test/player";
const [base, number, secs = "240"] = process.argv.slice(2), end = Date.now() + Number(secs) * 1000, say = (s: string) => console.log(`partner: ${s}`);
const me = await Player.guest(base, "TestPartner"), k = (await me.api("POST", `/invites/${number}/knock`)).data as { knock?: string; error?: { message: string } };
if (!k.knock) { say(`could not knock: ${k.error?.message}`); process.exit(1); }
say("knocked");
let duoId: string | null = null;
while (!duoId && Date.now() < end) { await sleep(2000); const s = (await me.api("GET", `/invites/knocks/${k.knock}`)).data as { state: string; duoId: string | null }; if (s.state === "no" || s.state === "gone") { say(s.state); process.exit(1); } duoId = s.duoId; }
if (!duoId) { say("nobody opened the door"); process.exit(1); }
await me.join(duoId); say("inside");
let last = "";
while (Date.now() < end) {
  await sleep(1500);
  const v = me.view, c = v?.cutscene, now = me.lobby?.phase !== "playing" ? "lobby" : c ? `${c.id}${c.choice ? " choice" : ""}` : `stage ${v?.stage?.id}`;
  if (now !== last) { say(now); last = now; }
  if (me.lobby?.phase === "lobby" && !me.lobby.members.find((m) => m.seat === me.seat)?.ready) me.send({ t: "LOBBY_READY", ready: true });
  // Only ever follow: the phone goes first.
  const other = me.seat === "p1" ? "p2" : "p1";
  if (c?.choice?.partner && c.choice.mine !== c.choice.partner) await me.request({ t: "STORY_CHOICE", option: c.choice.partner });
  else if (c && !c.choice && c.skip[other] && !c.skip[me.seat]) await me.request({ t: "STORY_SKIP" });
}
me.leave(); process.exit(0);
