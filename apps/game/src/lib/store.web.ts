/** Small non-secret preferences. The session itself lives in an HttpOnly cookie that scripts cannot read. */
export const remember = { get: async (k: string) => { try { return localStorage.getItem(`tuntun.${k}`); } catch { return null; } }, set: async (k: string, v: string | null) => { try { v === null ? localStorage.removeItem(`tuntun.${k}`) : localStorage.setItem(`tuntun.${k}`, v); } catch { /* private window */ } } };
export const token = { get: async (): Promise<string | null> => null, set: async (_: string | null) => {} };
