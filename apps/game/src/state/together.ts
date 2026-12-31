import type { CampaignView, ChapterResult, DuoSummary, InviteCard } from "@tuntun/protocol";
import { create } from "zustand";
import { api } from "../lib/api";
import { remember } from "../lib/store";
import { keepNames } from "../lib/words";
import { room, roomBus, useRoom } from "./room";
import { useSession } from "./session";

interface Together {
  loaded: boolean; duos: DuoSummary[]; invites: InviteCard[]; active: string | null; campaign: CampaignView | null; lastResult: ChapterResult | null;
  load(): Promise<void>;
  /** Make this the journey on screen, and step into its room so that both players can see and hear each other. */
  open(duoId: string): Promise<void>;
  refresh(): Promise<void>;
  clear(): void;
}
export const useTogether = create<Together>((set, get) => ({
  loaded: false, duos: [], invites: [], active: null, campaign: null, lastResult: null,
  async load() {
    const [{ duos }, { invites }, saved] = await Promise.all([api.duos(), api.invites(), remember.get("duo")]);
    set({ duos, invites, loaded: true });
    const pick = get().active ?? (duos.some((d) => d.id === saved) ? saved : duos.find((d) => d.partner)?.id ?? null);
    if (pick && duos.some((d) => d.id === pick)) await get().open(pick); else set({ active: null, campaign: null });
  },
  async open(duoId) { if (get().active !== duoId) set({ active: duoId, campaign: null, lastResult: null }); void remember.set("duo", duoId); room.join(duoId); await get().refresh(); },
  async refresh() { const id = get().active; if (!id) return; const { campaign, result } = await api.campaign(id); if (get().active === id) set({ campaign, lastResult: result }); },
  clear() { room.leave(); set({ loaded: false, duos: [], invites: [], active: null, campaign: null, lastResult: null }); },
}));
// Whatever changes the shared story also changes the map.
roomBus.on("completed", () => void useTogether.getState().refresh().catch(() => {}));
roomBus.on("joined", () => { void api.duos().then(({ duos }) => useTogether.setState({ duos })).catch(() => {}); void useTogether.getState().refresh().catch(() => {}); });
useRoom.subscribe((s, p) => { if (s.link === "removed" && p.link !== "removed") { void remember.set("duo", null); useTogether.setState({ active: null, campaign: null, loaded: false }); } });
// People keep their names, whatever language the rest of the game is in.
useTogether.subscribe((s) => keepNames(...s.duos.map((d) => d.partner?.name), ...s.invites.map((i) => i.from.name)));
useRoom.subscribe((s) => keepNames(...(s.lobby?.members ?? []).map((m) => m.name), ...s.knocks.map((k) => k.who.name)));
useSession.subscribe((s) => keepNames(s.me?.name));
