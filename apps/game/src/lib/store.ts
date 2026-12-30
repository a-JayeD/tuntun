import * as SecureStore from "expo-secure-store";

export const remember = { get: (k: string) => SecureStore.getItemAsync(`tuntun.${k}`).catch(() => null), set: (k: string, v: string | null) => (v === null ? SecureStore.deleteItemAsync(`tuntun.${k}`) : SecureStore.setItemAsync(`tuntun.${k}`, v)).catch(() => {}) };
let cached: string | null | undefined;
/** Native apps have no cookie jar worth trusting, so the session token is kept in the keychain. */
export const token = {
  get: async () => (cached === undefined ? (cached = await remember.get("session")) : cached),
  set: async (v: string | null) => { cached = v; await remember.set("session", v); },
};
