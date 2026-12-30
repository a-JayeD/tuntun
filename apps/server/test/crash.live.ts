import { afterAll, beforeAll, expect, it } from "vitest";
import { connect, schema as t, sqlTools as q } from "@tuntun/db";
import { begin, duo, play, sleep } from "./player";
import { startStack } from "./stack";

let stack: Awaited<ReturnType<typeof startStack>>;
beforeAll(async () => { const slot = Number(process.env.SLOT ?? 0); stack = await startStack({ port: 8931 + slot, pg: 5631 + slot }); });
afterAll(() => stack?.stop());

it("survives the server being killed in the middle of a puzzle", async () => {
  const { p1, p2, duoId } = await duo(stack.base);
  await begin(p1, p2);
  await play(p1, p2, () => p1.view?.stage?.kind === "flood" && (p1.view.stage.view.level as number) > 0);
  const B = p1.view!.role === "B" ? p1 : p2;
  await sleep(300);
  const before = { stage: B.view!.stage!.id, journal: B.view!.journal, tally: B.view!.tally, seq: B.seq };
  await stack.crash();
  await p1.waitFor("the socket to die", () => p1.closeCode !== 0);
  await p1.join(duoId); await p2.join(duoId);
  await p1.waitFor("play to resume", () => !p1.paused && p1.view?.stage);
  expect(B.view!.stage!.id).toBe(before.stage);
  expect(B.view!.journal).toEqual(before.journal);
  expect(B.view!.tally).toEqual(before.tally);
  expect(B.seq).toBeGreaterThanOrEqual(before.seq);
  await play(p1, p2, () => p1.view?.stage?.id === "stair");
  // Everything up to the last checkpoint also reached the database, so even a lost room could be rebuilt.
  const db = connect(stack.databaseUrl);
  await expect.poll(async () => (await db.select({ id: t.gameCheckpoints.stageId }).from(t.gameCheckpoints).innerJoin(t.gameSessions, q.eq(t.gameSessions.id, t.gameCheckpoints.sessionId)).orderBy(t.gameCheckpoints.beat)).map((r) => r.id), { timeout: 15_000 }).toEqual(["chime", "flood", "power"]);
  p1.leave(); p2.leave();
});
