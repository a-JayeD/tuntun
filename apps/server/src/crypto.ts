const enc = new TextEncoder();
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b instanceof Uint8Array ? b : new Uint8Array(b))].map((x) => x.toString(16).padStart(2, "0")).join("");
const unhex = (s: string) => new Uint8Array((s.match(/../g) ?? []).map((x) => Number.parseInt(x, 16)));

export const randomToken = (bytes = 32) => hex(crypto.getRandomValues(new Uint8Array(bytes)));
export const sha256 = async (s: string) => hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
export async function hmac(secret: string, s: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, enc.encode(s)));
}
/** The secret in an invitation link. Unambiguous letters and digits, eight of them: about 40 bits, on top of rate limiting and expiry. */
export function inviteCode() {
  const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return [...crypto.getRandomValues(new Uint8Array(8))].map((b) => A[b % 32]).join("");
}

const ITERATIONS = 100_000; // The most WebCrypto on Workers allows in one call.
const ROUNDS = 6; // Chained, for 600,000 iterations in total.
async function derive(password: string, salt: Uint8Array, rounds: number) {
  let input: Uint8Array = enc.encode(password.normalize("NFKC"));
  for (let i = 0; i < rounds; i++) {
    const key = await crypto.subtle.importKey("raw", input as BufferSource, "PBKDF2", false, ["deriveBits"]);
    input = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: salt as BufferSource, iterations: ITERATIONS }, key, 256));
  }
  return input;
}
export async function hashPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2-sha256$${ITERATIONS}x${ROUNDS}$${hex(salt)}$${hex(await derive(password, salt, ROUNDS))}`;
}
export async function verifyPassword(password: string, stored: string) {
  const [kind, cost, salt, want] = stored.split("$");
  const rounds = Number(cost?.split("x")[1]);
  if (kind !== "pbkdf2-sha256" || !salt || !want || !(rounds > 0 && rounds < 20)) return false;
  const a = await derive(password, unhex(salt), rounds), b = unhex(want);
  return a.byteLength === b.byteLength && crypto.subtle.timingSafeEqual(a as BufferSource, b as BufferSource);
}
