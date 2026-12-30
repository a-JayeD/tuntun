import { DEFAULT_SETTINGS, type Look, type Me, type Settings, withDefaults } from "@tuntun/protocol";
import { create } from "zustand";
import { ApiFail, api } from "../lib/api";
import { remember, token } from "../lib/store";

interface Session {
  status: "loading" | "out" | "in" | "offline";
  me: Me | null;
  /** Usable before anyone signs in, then follows the account. */
  settings: Settings;
  introSeen: boolean;
  boot(): Promise<void>;
  register(name: string, email: string, password: string): Promise<void>;
  guest(name: string): Promise<void>;
  login(email: string, password: string): Promise<void>;
  claim(email: string, password: string): Promise<void>;
  logout(): Promise<void>;
  saveLook(l: Look): Promise<void>;
  saveProfile(p: { name?: string; pronouns?: string }): Promise<void>;
  set<G extends keyof Settings>(group: G, patch: Partial<Settings[G]>): void;
  sawIntro(): void;
}
let saveTimer: ReturnType<typeof setTimeout> | undefined;
export const useSession = create<Session>((set, get) => {
  const enter = async (r: { me: Me; token?: string }) => {
    if (r.token) await token.set(r.token);
    set({ me: r.me, status: "in", settings: withDefaults(r.me.settings) });
  };
  return {
    status: "loading", me: null, settings: DEFAULT_SETTINGS, introSeen: false,
    async boot() {
      const [seen, local] = await Promise.all([remember.get("intro"), remember.get("settings")]);
      let settings = DEFAULT_SETTINGS; try { if (local) settings = withDefaults(JSON.parse(local)); } catch { /* ignore a damaged copy */ }
      set({ introSeen: seen === "1", settings });
      try { await enter(await api.me()); } catch (e) { set({ status: e instanceof ApiFail && e.status === 0 ? "offline" : "out" }); }
    },
    register: async (name, email, password) => enter(await api.register({ name, email, password })),
    guest: async (name) => enter(await api.guest({ name })),
    login: async (email, password) => enter(await api.login({ email, password })),
    claim: async (email, password) => enter(await api.claim({ email, password })),
    async logout() { try { await api.logout(); } finally { await token.set(null); set({ me: null, status: "out" }); } },
    async saveLook(l) { const { me } = await api.look(l); set({ me }); },
    async saveProfile(p) { const { me } = await api.profile(p); set({ me }); },
    set(group, patch) {
      const settings = { ...get().settings, [group]: { ...get().settings[group], ...patch } };
      set({ settings });
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => { void remember.set("settings", JSON.stringify(settings)); if (get().status === "in") api.settings(settings).catch(() => {}); }, 500);
    },
    sawIntro() { set({ introSeen: true }); void remember.set("intro", "1"); },
  };
});
export const useSettings = () => useSession((s) => s.settings);
