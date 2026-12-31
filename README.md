# Tuntun: The Thread Between Us

*Two voices. Two perspectives. One unforgettable journey.*

A 3D story adventure for exactly two people, on Android, iPhone and the web. Each of you sees half of every problem, so you have to talk. There is a small brass bird.

Chapters 1–5 are playable. Chapters 6–18 are planned and shown on the map as *upcoming*. See [the test report](docs/TEST_REPORT.md) for exactly what has and has not been checked.

## Run it on your computer

You need Node 22 and pnpm 10. No accounts, keys or Docker.

```bash
pnpm install
```

```bash
pnpm dev
```

That starts a local Postgres, fills it with the story, and runs the Worker and the web app. Open <http://localhost:3000>. To play both sides yourself, open it a second time in a private window and use the invitation link, or the two-digit number.

Voice needs a Cloudflare RealtimeKit app (10,000 minutes a month are included, which is about 80 hours for two): put its three values in `apps/server/.dev.vars` ([how](docs/DEPLOYMENT.md#2-voice)). Without them the game says so, and everything else works.

| To do this | Run |
| --- | --- |
| Start only the database | `pnpm dev:db` |
| Create or update tables | `pnpm db:migrate` |
| Load chapters, outfits and the asset list | `pnpm db:seed` |
| Check tables, keys and constraints | `pnpm db:check` |
| Write a migration after changing the schema | `pnpm db:generate` |
| Start only the Worker | `pnpm dev:server` |
| Start only the web app | `pnpm dev:web` |
| Build the web app | `pnpm build:web` |
| Publish the web app and Worker | `pnpm run deploy` |

## Phones

The game is played with the phone held sideways.

- **Android:** download `tuntun.apk` from [the latest release](https://github.com/a-JayeD/tuntun/releases/latest), or use **Get the phone app** on the first page of the game. GitHub builds it, opens it on an emulator, and publishes it whenever a version tag is pushed:

```bash
git tag v0.2.1 && git push origin v0.2.1
```

- **iPhone:** open the game in Safari, tap Share, then **Add to Home Screen**. It opens full screen like an app. An app from Apple's store needs an Apple Developer account.

To build with Expo instead, from `apps/game` (voice and 3D use native code, so Expo Go cannot run the game):

```bash
npx eas-cli build --platform android --profile preview
```

```bash
npx eas-cli build --platform ios --profile production
```

With Android Studio or Xcode installed you can also build locally with `npx expo run:android` or `npx expo run:ios`. A phone cannot reach `localhost`: set `EXPO_PUBLIC_API_URL` to your computer's address or to the published Worker.

## Tests

| What | Run |
| --- | --- |
| Types | `pnpm typecheck` |
| Lint | `pnpm lint` |
| Puzzle rules, hundreds of simulated games, story data | `pnpm test` |
| Two players on a real Worker and Postgres | `LIVE=rules pnpm test:campaign` |
| A whole chapter over the network | `LIVE=campaign CHAPTERS=1 pnpm test:campaign` |
| The server dying in the middle of a chapter | `LIVE=crash pnpm test:campaign` |
| A whole chapter in two real browsers | `pnpm build:web:test && pnpm test:e2e --chapter 1` |
| One stage, on a phone-sized screen | `pnpm test:e2e --chapter 1 --from lens --stages 1 --size phone` |
| Everyday actions, voice, every screen, a slow line | `tools/e2e/everyday.ts`, `voice.ts`, `screens.ts`, `tools/slow-net.mjs` ([how](docs/TEST_REPORT.md#running-it-again)) |

## Where things are

```
apps/game        The app: Expo, React Native, three.js
  src/app          Screens
  src/world        3D: places, people, props, Tuntun
  src/game         Playing: HUD, puzzle close-ups, cutscenes
  src/voice        RealtimeKit voice, separate from the game connection
  src/audio        Layered music, ambience, effects
apps/server      Cloudflare Worker: API, and one Durable Object per duo
packages/engine  The rules. Pure functions, no network, no clock, no drawing
packages/content The story: chapters, dialogue, journal, keepsakes
packages/protocol Messages between app and server, checked at both ends
packages/db      Postgres schema, migrations, seed
packages/testkit Bots that play every puzzle
tools            Local database, builds, audio and icon generators, browser tests
```

## Read more

- [Game design](docs/GAME_DESIGN.md): how co-operation works, every puzzle, accessibility
- [Story bible](docs/STORY_BIBLE.md): all eighteen chapters. Spoilers.
- [Architecture](docs/ARCHITECTURE.md): who decides what, reconnecting, security, adding a chapter
- [Assets](docs/ASSETS.md): what everything is made from, and licences
- [Deployment](docs/DEPLOYMENT.md): Cloudflare, Neon, voice, app stores, GitHub
- [Test report](docs/TEST_REPORT.md)

## Branches

`main` is stable and is what gets deployed. `develop` is where work comes together. Features branch from `develop`.
