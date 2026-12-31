import type { ApiError, CampaignView, ChapterResult, DuoSummary, InviteCard, Knock, KnockState, Look, Me, Settings, VoiceGrant } from "@tuntun/protocol";
import { API_ORIGIN, WEB } from "./platform";
import { token } from "./store";

export class ApiFail extends Error { constructor(readonly status: number, readonly code: string, message: string) { super(message); } }
export const say = (e: unknown) => (e instanceof ApiFail ? e.message : "Something went quiet on our side. Please try again.");

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const t = await token.get();
  let res: Response;
  try {
    res = await fetch(`${API_ORIGIN}/api${path}`, { method, credentials: WEB ? "same-origin" : "omit", headers: { "x-tuntun-client": WEB ? "web" : "native", ...(body !== undefined ? { "content-type": "application/json" } : {}), ...(t ? { authorization: `Bearer ${t}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch { throw new ApiFail(0, "OFFLINE", "We can't reach the network. Check your connection and try again."); }
  const data = await res.json().catch(() => null);
  if (!res.ok) { const e = (data as ApiError | null)?.error; throw new ApiFail(res.status, e?.code ?? "UNKNOWN", e?.message ?? "Something went quiet on our side. Please try again."); }
  return data as T;
}
type Signed = { me: Me; token?: string };
export const api = {
  me: () => call<{ me: Me }>("GET", "/me"),
  register: (b: { name: string; email: string; password: string }) => call<Signed>("POST", "/auth/register", b),
  guest: (b: { name: string }) => call<Signed>("POST", "/auth/guest", b),
  login: (b: { email: string; password: string }) => call<Signed>("POST", "/auth/login", b),
  claim: (b: { email: string; password: string }) => call<Signed>("POST", "/auth/claim", b),
  logout: () => call<{ ok: true }>("POST", "/auth/logout", {}),
  profile: (b: { name?: string; pronouns?: string }) => call<{ me: Me }>("PATCH", "/me/profile", b),
  look: (b: Look) => call<{ me: Me }>("PUT", "/me/look", b),
  settings: (b: Settings) => call<{ settings: Settings }>("PUT", "/me/settings", b),
  duos: () => call<{ duos: DuoSummary[] }>("GET", "/duos"),
  createDuo: (handle?: string) => call<{ duoId: string; code: string }>("POST", "/duos", handle ? { handle } : {}),
  invite: (duoId: string, handle?: string) => call<{ code: string }>("POST", `/duos/${duoId}/invite`, handle ? { handle } : {}),
  number: (duoId: string) => call<{ number: string | null; until: string | null }>("POST", `/duos/${duoId}/number`, {}),
  knocks: (duoId: string) => call<{ knocks: Knock[] }>("GET", `/duos/${duoId}/knocks`),
  answerKnock: (duoId: string, id: string, yes: boolean) => call<{ ok: true }>("POST", `/duos/${duoId}/knocks/${id}`, { yes }),
  ticket: (duoId: string) => call<{ ticket: string }>("POST", `/duos/${duoId}/ticket`, {}),
  voice: (duoId: string) => call<VoiceGrant>("POST", `/duos/${duoId}/voice`, {}),
  campaign: (duoId: string) => call<{ campaign: CampaignView; result: ChapterResult | null }>("GET", `/duos/${duoId}/campaign`),
  archive: (duoId: string) => call<{ ok: true }>("POST", `/duos/${duoId}/archive`, {}),
  report: (b: { duoId: string; reason: string; details: string }) => call<{ ok: true }>("POST", "/duos/reports", b),
  invites: () => call<{ invites: InviteCard[] }>("GET", "/invites"),
  findInvite: (code: string) => call<{ invite: InviteCard; mine: boolean }>("GET", `/invites/${encodeURIComponent(code)}`),
  knock: (number: string) => call<{ knock: string; state: KnockState; here: boolean }>("POST", `/invites/${number}/knock`, {}),
  knocked: (knock: string) => call<{ state: KnockState; here: boolean; duoId: string | null }>("GET", `/invites/knocks/${knock}`),
  accept: (code: string) => call<{ duoId: string }>("POST", `/invites/${encodeURIComponent(code)}/accept`, {}),
  reject: (code: string) => call<{ ok: true }>("POST", `/invites/${encodeURIComponent(code)}/reject`, {}),
};
