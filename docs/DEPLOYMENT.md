# Putting Tuntun online

Everything the game needs runs on one Cloudflare Worker and one Neon database. Voice uses Cloudflare RealtimeKit. The free plans are enough to start.

| Part | Where it runs | Needed? |
| --- | --- | --- |
| Web game, API and rooms | Cloudflare Worker `tuntun`, with two Durable Object classes | Yes |
| Accounts, saves, unlocks | Neon Postgres | Yes |
| Voice | Cloudflare RealtimeKit | No. Without it the game says voice is not set up, and text chat, quick phrases and pings still work |
| Extra media storage | R2 bucket, bound as `MEDIA` | No. Sounds and pictures ship with the web app |

## 1. Database

1. Make a Neon project called `tuntun`, in a region near your players.
2. Copy its **pooled** connection string into a file called `.env` in the repository root, as `DATABASE_URL=…`. Git ignores this file.
3. Create the tables, fill in the story data, and check the result:

```bash
pnpm db:migrate
```

```bash
pnpm db:seed
```

```bash
pnpm db:check
```

All three can be repeated safely. Nothing they do deletes a player's history.

## 2. Voice

1. Make an API token (**My Profile → API Tokens**) with the *Realtime* edit permission, limited to this account and nothing else.
2. Let the script make the RealtimeKit app and its preset. It asks Cloudflare for an app called `tuntun` and a preset called `tuntun_voice` that allows a microphone and nothing else: no camera, no screen sharing, no chat, no recording. Running it again changes nothing.

```bash
CLOUDFLARE_ACCOUNT_ID=... CLOUDFLARE_API_TOKEN=... pnpm voice:setup
```

3. It prints the App ID, which is `RTK_APP_ID`. To use another preset, change `RTK_PRESET` in `apps/server/wrangler.jsonc`.

Cloudflare includes 10,000 participant minutes a month, about 80 hours for one pair, then charges by the minute ([prices](https://developers.cloudflare.com/realtime/realtimekit/platform/pricing/)). The preset is a voice room, which is billed at a quarter of the video price.

The token stays in the Worker. A player's device only ever receives a participant token for its own duo's room, issued after the Worker has checked their session and that they belong to that duo.

## 3. The Worker

Sign in once:

```bash
npx wrangler login
```

Build the web app and publish:

```bash
pnpm run deploy
```

Then store the secrets. Each command asks for the value, so it never lands in your shell history:

```bash
cd apps/server
```

```bash
npx wrangler secret put DATABASE_URL
```

```bash
npx wrangler secret put AUTH_SECRET
```

```bash
npx wrangler secret put RTK_ACCOUNT_ID
```

```bash
npx wrangler secret put RTK_APP_ID
```

```bash
npx wrangler secret put RTK_API_TOKEN
```

For `AUTH_SECRET` use a long random value, such as the output of:

```bash
openssl rand -base64 48
```

Changing `AUTH_SECRET` later signs everybody out. It does not touch their progress.

`placement` in `wrangler.jsonc` keeps the Worker beside a database in Singapore (`aws:ap-southeast-1`). If yours is elsewhere, change it to that region.

**Check it:** open `https://tuntun.<your-subdomain>.workers.dev/api/health`. It should say `"ok": true`, and `"voice": true` once the voice secrets are in. Then let two pretend players finish a chapter on it:

```bash
npx tsx tools/live-check.ts https://tuntun.<your-subdomain>.workers.dev
```

## 4. Android and iOS

### The Android download

`.github/workflows/android.yml` builds the app on GitHub, with no other account. Pushing a tag such as `v0.2.1` builds it, opens it on an emulator, and publishes `tuntun.apk` on the Releases page only if it stayed open. The game's **Get the app** page always links to the newest one. Pushing a branch called `android/anything` builds and tries it without publishing.

Two things to know:

- **Where the app connects** is the repository variable `PUBLIC_URL` (Settings → Secrets and variables → Actions → Variables), or the address written in the workflow.
- **The signature is not private.** The file is signed with the development key that comes with every React Native project. That is enough to install it and to update it, but anybody could sign a fake update with the same key, and the Play Store does not accept it. Before giving the app to people you do not know, make your own key, or use Expo's builds below, which keep one for you. Changing the key means uninstalling the old app first.

### Store builds

These run on Expo's servers, so a Mac is not needed. You do need an Expo account, and an Apple Developer account for iPhones.

```bash
npx eas-cli login
```

```bash
cd apps/game
```

```bash
npx eas-cli init
```

Tell the app where the Worker is. This value is public:

```bash
npx eas-cli env:create --name EXPO_PUBLIC_API_URL --value https://tuntun.<your-subdomain>.workers.dev --environment production --environment preview --visibility plaintext
```

Android file to install directly on a phone:

```bash
npx eas-cli build --platform android --profile preview
```

Android for the Play Store:

```bash
npx eas-cli build --platform android --profile production
```

iPhone and iPad:

```bash
npx eas-cli build --platform ios --profile production
```

Voice and 3D use native code, so Expo Go cannot run the game. For day-to-day work on a device, use `--profile development`.

The app identifier is `app.tuntun.game`, in `apps/game/app.json`. Change it before the first store upload if you want your own. It cannot be changed afterwards.

## 5. GitHub

Make an empty repository called `tuntun`, without a README, then:

```bash
git remote add origin https://github.com/<you>/tuntun.git
```

```bash
git push -u origin main develop
```

CI starts by itself. To deploy from GitHub, add `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` and `DATABASE_URL` as secrets of an environment called `production`, then run the **Deploy** workflow by hand.

## Updating later

- **Database first, then code.** Migrations only add; the previous version of the Worker keeps working while the new one rolls out.
- A deploy restarts rooms. Players see "reconnecting" for a moment and carry on from the same action, because every accepted action is stored before it is answered.
- To go back to the previous version of the Worker:

```bash
npx wrangler rollback
```
