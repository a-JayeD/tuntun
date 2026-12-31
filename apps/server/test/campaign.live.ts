import { describe, inject, it } from "vitest";
import { CHAPTERS as STORY } from "@tuntun/content";
import { connect, schema as t, sqlTools as q } from "@tuntun/db";
import { begin, duo, play } from "./player";

const base = inject("base");
const db = connect(inject("databaseUrl"));
const LAST = 18, CHAPTERS = (process.env.CHAPTERS ?? "1").split(",").map(Number);

/** Every second chapter is played with the whole story already open, as when somebody opened it for them. */
const openTo = (chapter: number) => (chapter % 2 ? chapter : LAST);

describe("two players over real connections", () => {
  it.for(CHAPTERS)("finish chapter %i together, and it is saved", async (chapter, { expect }) => {
    const { p1, p2, duoId } = await duo(base), stages = STORY[chapter - 1].beats.filter((b) => b.type === "stage").length;
    const [campaign] = await db.select().from(t.campaigns).where(q.eq(t.campaigns.duoId, duoId));
    if (chapter > 1) {
      // Skip ahead: pretend the earlier chapters were finished, then rejoin so the room hears about it.
      await db.insert(t.chapterUnlocks).values(Array.from({ length: openTo(chapter) - 1 }, (_, i) => ({ campaignId: campaign.id, chapterId: i + 2 })));
      p1.leave(); p2.leave();
      await p1.join(duoId); await p2.join(duoId);
    }
    await begin(p1, p2, { chapter });
    const refused = await play(p1, p2);
    await p2.waitFor("the result", () => p1.result && p2.result);
    expect(p1.result).toEqual(p2.result);
    expect(p1.result!.chapter).toBe(chapter);
    expect(p1.result!.unlocked).toBe(openTo(chapter) < LAST ? chapter + 1 : null);
    expect(p1.lobby!.chapter).toBe(Math.min(chapter + 1, LAST)); // the lobby is ready for what comes next
    expect(p1.lobby!.phase).toBe("complete");
    expect(p1.log.filter((m) => m.t === "CHECKPOINT_COMPLETED").length).toBeGreaterThanOrEqual(stages);
    const tally: Record<string, number> = {};
    for (const r of refused) tally[r] = (tally[r] ?? 0) + 1;
    expect(refused.length, JSON.stringify(tally)).toBeLessThan(40);

    // The database agrees once the queue has drained.
    await expect.poll(async () => (await db.select().from(t.gameSessions).where(q.eq(t.gameSessions.campaignId, campaign.id)))[0]?.status, { timeout: 15_000 }).toBe("complete");
    const { data } = await p2.api("GET", `/duos/${duoId}/campaign`);
    expect(data.campaign.chapters[chapter - 1]).toMatchObject({ status: "complete", completions: 1 });
    if (chapter < LAST) expect(data.campaign.chapters[chapter].status).toBe("unlocked");
    expect(data.campaign.memories).toHaveLength(1);
    expect(data.campaign.keepsakes.length).toBe(p1.result!.keepsakes.length);
    expect(data.campaign.totals.contributions.p1).toBeGreaterThan(0);
    expect(data.campaign.totals.contributions.p2).toBeGreaterThan(0);
    const [session] = await db.select().from(t.gameSessions).where(q.eq(t.gameSessions.campaignId, campaign.id));
    const saved = await db.select().from(t.gameCheckpoints).where(q.eq(t.gameCheckpoints.sessionId, session.id));
    expect(saved.length).toBeGreaterThanOrEqual(stages);
    p1.leave(); p2.leave();
  });
});
