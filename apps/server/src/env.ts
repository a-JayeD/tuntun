import type { AuthGuard } from "./auth-guard";
import type { DuoRoom } from "./room/duo-room";

/** Bindings from wrangler.jsonc plus the secrets that must be set with `wrangler secret put`. */
export interface Env {
  ASSETS: Fetcher;
  DUO_ROOM: DurableObjectNamespace<DuoRoom>;
  AUTH_GUARD: DurableObjectNamespace<AuthGuard>;
  MEDIA?: R2Bucket;
  DATABASE_URL: string;
  AUTH_SECRET: string;
  /** Multiplies the per-address limits. Only the tests set it, because all their players share one address. */
  LIMIT_SCALE?: string;
  RTK_PRESET: string;
  RTK_ACCOUNT_ID?: string;
  RTK_APP_ID?: string;
  RTK_API_TOKEN?: string;
}
