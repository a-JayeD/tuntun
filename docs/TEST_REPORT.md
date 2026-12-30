# Test report

30 December 2026. This says what was checked, how, and what was not. "Passed" means somebody or something actually did it and looked at the result.

**In short:** the game can be played from start to finish by two people in web browsers, all five chapters. It has never run on a real phone, and nobody has yet heard another person through it.

## What is still unproven

Read this part first.

| | Why | What settles it |
| --- | --- | --- |
| **Hearing each other through RealtimeKit** | The machine this was built on cannot reach Cloudflare's media servers. Joining a real call was tested, and works; sound arriving was not. | Two devices, the published game, two minutes of talking |
| **Android and iPhone apps** | No Android SDK, Mac or phone was available. The code bundles for both, and both native projects generate. Neither has been compiled or opened. | An EAS build, installed on one phone of each kind |
| **How long a chapter takes people** | Only bots have played. They finish in two to six minutes because they never talk, look around or wonder. 25 to 40 minutes is a design estimate. | Two people playing Chapter 1 |
| **How it runs on a real graphics chip** | Tests drew the 3D world in software. The game lowers its own detail when it is slow, but that was only seen working in software too. | Opening it on an ordinary phone |
| **How it sounds** | Every sound was measured (length, loudness, clipping, clean loops). Nobody has listened. | Ears |
| **GitHub Actions** | The same steps passed in a fresh copy of the repository. The workflow itself has never run on GitHub. | The first push |

## The 36 acceptance tests

**Passed** = done and seen to work. **Partly** = some of it was done; the rest is stated. **Not tested** = built, never tried.

### Platform

| # | Test | Result | How it was checked |
| --- | --- | --- | --- |
| 1 | The web application loads | **Passed** | Release build served by the real Worker runtime, opened in Chromium. Safari and Firefox were not tried. |
| 2 | The Android application builds and launches | **Not tested** | The JavaScript bundle compiles for Android and the native project generates. No APK has been made. |
| 3 | iOS is buildable with the documented workflow | **Partly** | The bundle compiles and the Xcode project generates. The EAS build needs Expo and Apple accounts and has not been run. |
| 4 | Works across device sizes | **Passed** | Every screen toured at 1280×720, 844×390 and 390×844, checking for sideways scrolling, small or cut-off buttons and unnamed controls. Six puzzles and all of Chapter 1 were played at phone sizes. |
| 5 | Desktop and mobile controls | **Passed** in browsers | Real key presses, clicks and touches: WASD, arrows, E, T, Escape, V to talk, click and tap to walk, joystick. Not tried on a physical touch screen. |

### Multiplayer

| # | Test | Result | How it was checked |
| --- | --- | --- | --- |
| 6 | Two accounts create and join a duo room | **Passed** | Live server and browser tests, including two strangers racing for one code. |
| 7 | Both see the same events | **Passed** | Every browser run plays both sides and compares them. |
| 8 | A cannot impersonate B | **Passed** | The seat comes from the server, never from the message. Forged seats, stolen and reused tickets, replays and the other role's actions are all refused. |
| 9 | Disconnected players can reconnect | **Passed** | Dropped connections, refreshed pages, and coming back on a different device with the same account. |
| 10 | Recovery after a Worker or room interruption | **Passed** | The server was killed in the middle of a puzzle and restarted. The game carried on from the last accepted action. |
| 11 | Both complete a chapter together | **Passed** | All five, over raw connections and in two browsers. |
| 12 | Neither can bypass the other's checkpoint | **Passed** | Skipping, continuing early and acting alone are refused by the server. A stage needs a contribution from both. |

### Voice

| # | Test | Result | How it was checked |
| --- | --- | --- | --- |
| 13 | Both hear each other | **Partly** | See the note below. |
| 14 | Microphones on desktop browsers | **Partly** | Chromium with its built-in test microphone. No physical microphone; no other browser. |
| 15 | Microphones on Android | **Not tested** | |
| 16 | Microphones on iOS | **Not tested** | |
| 17 | Push to talk | **Partly** | Silent, heard while V is held, silent again. Over the stand-in call. |
| 18 | Mute and deafen | **Partly** | Muting is shown to the partner and sends nothing. Deafening silences this side only. Over the stand-in call. |
| 19 | Voice reconnects | **Partly** | Comes back by itself after nine seconds without a network, and after a refresh. Over the stand-in call. |
| 20 | Private access is restricted | **Passed** on our side | The server gives a voice token only to a signed-in member of that duo; a stranger gets 404. Tokens last six hours, belong to one room, and allow a microphone only. |

**About the voice results.** Two separate things were done:

1. *With the real service:* two browsers used real tokens from a real RealtimeKit app, joined the same room, and each saw the other arrive. The sound itself needs network routes that the test machine does not have, so the call never became audible there. The game reported this correctly and kept retrying.
2. *With a stand-in:* the two pages were joined by a direct WebRTC call instead (`tools/e2e/stand-in.ts`). Real sound from a made-up microphone crossed between them, through the game's own microphone, mute, push-to-talk, deafen, meter and recovery code. All 11 checks passed. This proves our side, not RealtimeKit's.

### Gameplay

| # | Test | Result | How it was checked |
| --- | --- | --- | --- |
| 21–25 | Chapters 1 to 5 are completely playable | **Passed** | Each was played from its first scene to its ending by two real browsers using only what is on screen, with no page errors, and again over raw connections. |
| 26 | Genuine co-operative checkpoints | **Passed** | Every stage of every chapter was simulated with one player idle. None can be finished. |
| 27 | Both roles contribute meaningfully | **Passed** as a rule, **not judged** as an experience | Both roles must contribute to every stage, and roles swap. Whether it *feels* balanced needs people. |
| 28 | Progress is persistent | **Passed** | Postgres, after closing the browser and signing in elsewhere. |
| 29 | Resumes from saved checkpoints | **Passed** | Same, plus rooms rebuilt from the database alone. |
| 30 | Chapters 6–18 are clearly upcoming | **Passed** | Marked on the map; the server refuses to start them. |

### Quality

| # | Test | Result | How it was checked |
| --- | --- | --- | --- |
| 31 | No visible button does nothing | **Partly** | Every control needed to play has been pressed by the browser runs. Some rare ones (choosing a speaker, individual gestures) were reviewed in code but not pressed. |
| 32 | No required action is a decorative placeholder | **Passed** | The browser runs finish each chapter only by using the real controls. |
| 33 | No critical state depends on client storage | **Passed** | The browser keeps only settings and which duo was last open. Everything else comes back from the server. |
| 34 | No database secrets are exposed | **Passed** | Secrets exist only as Worker secrets. The release build and the repository history were searched. |
| 35 | No unlicensed artwork | **Passed** | Models, pictures, music and effects are generated by code in this repository. Typefaces are under the Open Font License. See [ASSETS.md](ASSETS.md). |
| 36 | Playable on a reasonable mobile network | **Passed** for play, **not tested** for voice | All of Chapter 1 on two phone-sized browsers through a line slowed to 1.6 Mbit/s with 180 to 260 ms there and back (`tools/slow-net.mjs`). It finished with three mistakes in timed puzzles, against none on a fast line. First visit about ten seconds, later visits about one and a half. |

## What was run

| Check | Result |
| --- | --- |
| Types, lint, asset list | Clean, in a fresh copy of the repository |
| Unit tests (`pnpm test`) | 78 passed |
| Migrations and seed, twice, then schema check | Passed, no drift |
| Live server rules (`LIVE=rules`) | 16 passed |
| Server killed mid-puzzle (`LIVE=crash`) | 1 passed |
| Chapters 1–5 over raw connections (`LIVE=campaign`) | 5 passed |
| Chapters 1–5 in two desktop browsers (`pnpm test:e2e`) | 5 passed |
| Single stages at phone and portrait sizes | 6 of 6 passed |
| Chapter 1 on two phone sizes over a slow line | Passed |
| Every screen at three sizes (`tools/e2e/screens.ts`) | Nothing found |
| Everyday actions (`tools/e2e/everyday.ts`) | 30 checks passed |
| Voice through the stand-in (`tools/e2e/voice.ts --stand-in`) | 11 checks passed |
| Release web build, Worker bundle | Builds; no test hooks inside |
| Android and iOS JavaScript bundles, native projects | Build and generate |

## Not published yet

A database project called `tuntun` exists on Neon and is empty. A RealtimeKit app called `tuntun` exists on Cloudflare, with its voice-only preset. The Worker has not been published, so nothing here has been checked on Cloudflare's own network. The steps are in [DEPLOYMENT.md](DEPLOYMENT.md).

## Problems these tests found, now fixed

- Refreshing the page in the middle of a chapter waited for ever on "Opening the story".
- Tap-to-walk got stuck behind furniture. It now finds a way round.
- Escape did not close the gestures menu, and map pins could make the page scroll sideways.
- Sending a chat message dropped the cursor out of the box.
- A keepsake could be lost if a room was rebuilt before its save had gone through.
- Voice tokens would have worked for a hundred days. Now it is six hours.
- The voice preset allowed video and was priced as video. It is now a voice room.
- Content-named files were re-checked on every visit. They are now kept, which cut a repeat visit on a slow line to about a second and a half.

## Running it again

```bash
pnpm typecheck && pnpm lint && pnpm test
```

```bash
LIVE=rules pnpm test:campaign
```

```bash
pnpm build:web:test && pnpm test:e2e --chapter 1
```

The other browser checks run against a local server started with `npx tsx tools/e2e/serve.ts 8791`:

```bash
npx tsx tools/e2e/everyday.ts --base http://127.0.0.1:8791
```

```bash
npx tsx tools/e2e/voice.ts --base http://127.0.0.1:8791 --stand-in
```

To test the real voice service from an ordinary computer, start that server with `RTK_ACCOUNT_ID`, `RTK_APP_ID` and `RTK_API_TOKEN` set in the environment, and leave out `--stand-in`.
