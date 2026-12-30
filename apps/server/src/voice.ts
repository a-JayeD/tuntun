import { schema as t, sqlTools as q, type Db } from "@tuntun/db";
import type { VoiceGrant } from "@tuntun/protocol";
import type { Seat } from "@tuntun/engine";
import { hmac } from "./crypto";
import type { Env } from "./env";
import { Fail } from "./http";

/** Cloudflare RealtimeKit, over its REST API. The API token never leaves the Worker; players only ever get a token for their own duo's room. */
/** Without this a token would work for a hundred days. Players who are still talking after this long simply fetch another. */
const TOKEN_MS = 6 * 3_600_000;
export const voiceConfigured = (env: Env) => !!(env.RTK_ACCOUNT_ID && env.RTK_APP_ID && env.RTK_API_TOKEN);

async function call<T>(env: Env, path: string, method: string, json?: unknown): Promise<T> {
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${env.RTK_ACCOUNT_ID}/realtime/kit/${env.RTK_APP_ID}${path}`, {
    method, headers: { authorization: `Bearer ${env.RTK_API_TOKEN}`, "content-type": "application/json" }, body: json === undefined ? undefined : JSON.stringify(json), signal: AbortSignal.timeout(10_000),
  });
  const data = (await res.json().catch(() => null)) as { success?: boolean; data?: T; result?: T; errors?: unknown } | null;
  const out = data?.data ?? data?.result;
  if (!res.ok || !out) {
    console.error(JSON.stringify({ at: "realtimekit", path: path.replace(/[0-9a-f-]{36}/g, ":id"), status: res.status, errors: data?.errors ?? null }));
    throw new Fail(502, "VOICE_DOWN", "Voice is having trouble. You can keep playing; text chat still works.");
  }
  return out;
}
export async function voiceGrant(env: Env, db: Db, duoId: string, userId: string, seat: Seat, existing: string | null): Promise<VoiceGrant> {
  if (!voiceConfigured(env)) throw new Fail(503, "VOICE_OFF", "Voice has not been set up on this server yet. Text chat and quick phrases work.");
  let meetingId = existing;
  if (!meetingId) {
    // The title is an opaque id: no names or email addresses are sent to the voice provider. Recording is off.
    const m = await call<{ id: string }>(env, "/meetings", "POST", { title: `duo-${(await hmac(env.AUTH_SECRET, duoId)).slice(0, 16)}`, record_on_start: false });
    // Two people can get here together; whoever is second uses the first one's room.
    const [won] = await db.update(t.duoPairs).set({ voiceMeetingId: m.id }).where(q.and(q.eq(t.duoPairs.id, duoId), q.isNull(t.duoPairs.voiceMeetingId))).returning({ id: t.duoPairs.voiceMeetingId });
    meetingId = won?.id ?? (await db.select({ id: t.duoPairs.voiceMeetingId }).from(t.duoPairs).where(q.eq(t.duoPairs.id, duoId)))[0].id!;
  }
  // Asking again gives the same participant a new token, so coming back never leaves a ghost in the room.
  const p = await call<{ token: string }>(env, `/meetings/${meetingId}/participants`, "POST", { name: seat, preset_name: env.RTK_PRESET, custom_participant_id: (await hmac(env.AUTH_SECRET, `voice:${userId}`)).slice(0, 32), token: { expires_on: new Date(Date.now() + TOKEN_MS).toISOString() } });
  return { provider: "realtimekit", authToken: p.token, meetingId };
}
export async function closeVoice(env: Env, meetingId: string) {
  if (voiceConfigured(env)) await call(env, `/meetings/${meetingId}`, "PATCH", { status: "INACTIVE" });
}
