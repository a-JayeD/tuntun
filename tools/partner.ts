/**
 * A pretend partner for trying the phone app by hand or on an emulator. It agrees with whatever the other player does,
 * until the first puzzle.
 *   npx tsx tools/partner.ts https://tuntun.example.workers.dev 47 [seconds 240]     types your number
 *   npx tsx tools/partner.ts https://tuntun.example.workers.dev host [seconds 240]   invites you, and prints a number to type
 */
import { Player, sleep } from "../apps/server/test/player";
const [base, number, secs = "240"] = process.argv.slice(2), end = Date.now() + Number(secs) * 1000, say = (s: string) => console.log(`partner: ${s}`), give = (s: string): never => { say(s); process.exit(1); };
const me = await Player.guest(base, "TestPartner");
if (number === "host") {
  const { duoId } = (await me.api("POST", "/duos", {})).data as { duoId: string };
  say(`number ${((await me.api("POST", `/duos/${duoId}/number`)).data as { number: string }).number}`);
  await me.join(duoId);
  const atDoor = () => me.log.flatMap((m) => (m.t === "KNOCKS" ? m.list : [])).at(-1);
  while (!atDoor() && Date.now() < end) await sleep(300);
  const k = atDoor() ?? give("nobody knocked");
  await sleep(4000); // Long enough to see the waiting page.
  await me.api("POST", `/duos/${duoId}/knocks/${k.id}`, { yes: true }); say(`let ${k.who.name} in`);
} else {
  const k = (await me.api("POST", `/invites/${number}/knock`)).data as { knock?: string; error?: { message: string } };
  if (!k.knock) give(`could not knock: ${k.error?.message}`);
  say("knocked");
  let duoId: string | null = null;
  while (!duoId && Date.now() < end) { await sleep(2000); const s = (await me.api("GET", `/invites/knocks/${k.knock}`)).data as { state: string; duoId: string | null }; if (s.state === "no" || s.state === "gone") give(s.state); duoId = s.duoId; }
  await me.join(duoId ?? give("nobody opened the door")); say("inside");
}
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
