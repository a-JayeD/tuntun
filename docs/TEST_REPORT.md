# Test report

31 December 2026. This says what was checked, how, and what was not. "Passed" means somebody or something actually did it and looked at the result.

**In short:** the whole story, all eighteen chapters, can be played from start to finish by two people in web browsers. It is published, and a whole chapter has been played on the published copy. Two people have talked to each other through it. The Android download has been installed and played on an emulated phone, not yet on a real one that we know of.

## What is still unproven

Read this part first.

| | Why | What settles it |
| --- | --- | --- |
| **Voice on each kind of device** | Two players heard each other on the published game, but which devices and browsers they used was not written down. | The same two minutes of talking on a computer, an Android phone and an iPhone, noting which is which |
| **Push to talk, mute, deafen and reconnecting on a real call** | They passed over a stand-in call. The two players reported that voice works, not each of these. | Trying each one during a real call |
| **The Android download on real phones** | It was installed and played on an emulated phone with Chrome, which draws in software. | Installing it on a phone or two |
| **An iPhone app** | iPhones use the web version from the home screen. A store app needs an Apple Developer account; the Expo project for it compiles for Android but was never built for iPhone. | That account, and an EAS build |
| **How long a chapter takes people** | Only bots have played whole chapters under test. They finish in one to six minutes because they never talk, look around or wonder. 25 to 40 minutes is a design estimate. | Two people playing Chapter 1 |
| **How smooth it is on a real phone** | Tests drew the 3D world in software. The game lowers its own detail, and turns the motion blur off, when it is slow, but that was only seen working in software too. The heaviest new place has 77,000 triangles at low detail, about half the heaviest old one. | Opening it on an ordinary phone |
| **Whether the new people are funny** | The springy joints and silly walks were looked at frame by frame. Funny is for people to say. | Two people laughing |
| **How it sounds** | Every sound was measured (length, loudness, clipping, clean loops), the six new tunes too. Nobody has listened. | Ears |
| **The Bangla** | A test checks that no instruction, hint, button or label is missing, and the browser runs read every screen looking for leftover English. Nobody but its writer has judged how it reads. | A Bangla speaker playing a chapter |

## The 36 acceptance tests

**Passed** = done and seen to work. **Partly** = some of it was done; the rest is stated. **Not tested** = built, never tried.

### Platform

| # | Test | Result | How it was checked |
| --- | --- | --- | --- |
| 1 | The web application loads | **Passed** | The published game, and the release build on a local Worker runtime, opened in Chromium. Safari and Firefox were not tried. |
| 2 | The Android application builds and launches | **Passed** on an emulator | The published `tuntun.apk`, installed on an emulated Android 15 phone with Chrome 124. Android verified that it belongs to the site. It opened full screen and sideways with no address bar, and the player signed in, joined by number and reached the first puzzle with a pretend partner. |
| 3 | iOS is buildable with the documented workflow | **Partly** | The bundle compiles and the Xcode project generates. The EAS build needs Expo and Apple accounts and has not been run. |
| 4 | Works across device sizes | **Passed** | Every screen toured at 1280×720, 844×390, 667×320 and 820×1180, checking for sideways scrolling, small or cut-off buttons and unnamed controls. Every chapter was played at phone size. A phone held upright is asked to turn. |
| 5 | Desktop and mobile controls | **Passed** in browsers | Real key presses, clicks and touches: WASD, arrows, E, T, Escape, V to talk, click and tap to walk, joystick. Not tried on a physical touch screen. |

### Multiplayer

| # | Test | Result | How it was checked |
| --- | --- | --- | --- |
| 6 | Two accounts create and join a duo room | **Passed** | Live server and browser tests, and two browsers on the published game, including (locally) two strangers racing for one code. |
| 7 | Both see the same events | **Passed** | Every browser run plays both sides and compares them. |
| 8 | A cannot impersonate B | **Passed** | The seat comes from the server, never from the message. Forged seats, stolen and reused tickets, replays and the other role's actions are all refused. |
| 9 | Disconnected players can reconnect | **Passed** | Dropped connections, refreshed pages, and coming back on a different device with the same account. |
| 10 | Recovery after a Worker or room interruption | **Passed** | The server was killed in the middle of a puzzle and restarted. The game carried on from the last accepted action. |
| 11 | Both complete a chapter together | **Passed** | All eighteen, over raw connections and in two browsers. |
| 12 | Neither can bypass the other's checkpoint | **Passed** | Skipping, continuing early and acting alone are refused by the server. A stage needs a contribution from both. |

### Voice

| # | Test | Result | How it was checked |
| --- | --- | --- | --- |
| 13 | Both hear each other | **Passed**, as reported by the players | Two people on the published game, 31 December 2026. Cloudflare's own record shows both in the same private room at the same time. |
| 14 | Microphones on desktop browsers | **Partly** | Chromium with its built-in test microphone. No physical microphone; no other browser. |
| 15 | Microphones on Android | **Not tested** | |
| 16 | Microphones on iOS | **Not tested** | |
| 17 | Push to talk | **Partly** | Silent, heard while V is held, silent again. Over the stand-in call. |
| 18 | Mute and deafen | **Partly** | Muting is shown to the partner and sends nothing. Deafening silences this side only. Over the stand-in call. |
| 19 | Voice reconnects | **Partly** | Comes back by itself after nine seconds without a network, and after a refresh. Over the stand-in call. |
| 20 | Private access is restricted | **Passed** on our side | The server gives a voice token only to a signed-in member of that duo; a stranger gets 404. Checked on the published game too. Tokens last six hours, belong to one room, and allow a microphone only. |

**About the voice results.** Before two people tried it for real, two separate things were done:

1. *With the real service:* two browsers used real tokens from a real RealtimeKit app, joined the same room, and each saw the other arrive. The sound itself needs network routes that the test machine does not have, so the call never became audible there. The game reported this correctly and kept retrying.
2. *With a stand-in:* the two pages were joined by a direct WebRTC call instead (`tools/e2e/stand-in.ts`). Real sound from a made-up microphone crossed between them, through the game's own microphone, mute, push-to-talk, deafen, meter and recovery code. All 11 checks passed. This proves our side, not RealtimeKit's.

### Gameplay

| # | Test | Result | How it was checked |
| --- | --- | --- | --- |
| 21–25 | Chapters 1 to 5 are completely playable, and now 6 to 18 | **Passed** | Each was played from its first scene to its ending by two real browsers using only what is on screen, with no page errors, and again over raw connections. |
| 26 | Genuine co-operative checkpoints | **Passed** | Every stage of all eighteen chapters was simulated with one player idle. None can be finished. |
| 27 | Both roles contribute meaningfully | **Passed** as a rule, **not judged** as an experience | Both roles must contribute to every stage, and roles swap. Whether it *feels* balanced needs people. |
| 28 | Progress is persistent | **Passed** | Postgres, after closing the browser and signing in elsewhere. |
| 29 | Resumes from saved checkpoints | **Passed** | Same, plus rooms rebuilt from the database alone. |
| 30 | Chapters 6–18 are clearly upcoming | **No longer applies** | They are finished and open in order. The server still refuses to start a chapter before the one ahead of it is done. |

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
| Types, lint, asset list, sounds | Clean: 218 files, 32.6 MB |
| Bangla (`pnpm bangla --check`) | None of 2,744 texts without it, the server's own messages included |
| Unit tests (`pnpm test`), among them every phrase the puzzles of all eighteen chapters hand to the screens | 228 passed |
| Bot games of Chapters 6 to 18, 75 of each | 975 finished, none stuck |
| Live server rules (`LIVE=rules`) | 19 passed |
| Server killed mid-puzzle (`LIVE=crash`) | 1 passed |
| All eighteen chapters over raw connections (`LIVE=campaign`) | 18 passed |
| Chapters 1 to 18 in two phone-sized browsers (`pnpm test:e2e --size phone`) | 18 passed, no page errors, no English left on screen but the two torn-page puzzles, which are about English letters |
| Chapters 7, 9 and 18 in two desktop browsers | 3 passed |
| Each of the 53 new stages alone, in two phone-sized browsers | 53 passed |
| Chapter 1 on a small phone held sideways (667×320), and over a slow line | Passed, before this update |
| Every screen at two phone sizes (`tools/e2e/screens.ts`) | Nothing found |
| Everyday actions, joining by number, turning the phone (`tools/e2e/everyday.ts`) | 44 checks passed |
| Voice through the stand-in (`tools/e2e/voice.ts --stand-in`) | 11 checks passed |
| Published game: Chapter 1 as two guests (`tools/live-check.ts`) | 7 checks passed |
| Published game: joining by number, and who can reach the voice room (`tools/live-check.ts --no-chapter`) | 8 checks passed |
| Published game: invitation, lobby and first scene in two browsers | Passed, no page errors |
| Release web build, Worker bundle | Builds; no test hooks inside |
| The front page on a phone both ways up and a computer | No errors, nothing cut off, no picture missing |
| The Android download on an emulator (`.github/workflows/android.yml`) | Passed: installed, verified, opened full screen, microphone allowed, played to the first puzzle |
| Expo project as a native Android app | Compiles; opens and reaches the map on an emulator. Not published |

## The published game

It runs at <https://tuntun.aliarmanjayed1245.workers.dev>: one Worker, with its rooms and a Neon Postgres database both in Singapore.

- **Played there after this update:** all of Chapter 1 by two guests over the public internet, one of them dropped in the middle and brought back. Also joining by number, and the front page, the look and the map in a phone-sized browser.
- An action took about a quarter of a second to be answered when it was first published, measured from a machine in the United States; players near Singapore should see less.
- **Not played there:** Chapters 2 to 18. They passed on the same code locally.
- **Voice is switched on there.** Both players are given a key to the same private room, another player gets 404, somebody not signed in gets 401, and Cloudflare's voice service accepted both browsers. Two people then talked to each other through it. (On the test machine, which cannot reach the media servers, the game says "Finding your voices again" and keeps trying.)
- These checks leave guest players behind, all with names beginning "Test", and their journeys.

## Problems these tests found, now fixed

Found while adding Chapters 6 to 18, the new people and the Bangla:

- On a busy device the first frame could be stamped earlier than the clock, so time ran backwards for an instant. The new springy joints flew apart, and both players hung upside down on the end screen. Time can no longer run backwards, and a joint that goes wild starts again.
- After everyone grew back to normal size, the cat was still as big as a house. The whale was inside the submarine.
- Things put together on screen ("cracked blue boat", "3 driftwood, 1 flint") were still in English in Chapters 2, 4 and 5, the very things the two have to describe to each other. So were the server's messages ("Nobody is waiting behind that number") and the hint inside the number box. The browser runs now read every screen, text boxes and screen reader names included, and report what is left; a test goes through the phrases of all eighteen chapters.
- On phones held sideways, several puzzles did not fit: the four carvings of Chapter 1, the heart, the wall and the jacks among them.
- Creatures that live in a place appeared twice in its scenes.

Found earlier:

- As a fully native app, the game closed as soon as it opened (code shrinking had removed a part it needed), and could later run out of memory on a slow phone. Both are fixed, but the download now uses the phone's Chrome instead, which is faster and always up to date.
- On a small phone held sideways, the first page, the invitation and the lobby did not fit.
- In the lobby, the voice bar slid under the panel on narrower phones.
- On the published game only: no typeface loaded, and the invitation page's script was one step from the same fate. Cloudflare redirects names containing `@`, `[` or `+`, and the browser followed the redirect in circles. Built files now have plain names.
- On the published game only: a missing script was answered with the home page and "keep this for a year", which could have left somebody with a broken copy after an update. It is now a 404 that is not kept.
- Refreshing the page in the middle of a chapter waited for ever on "Opening the story".
- Tap-to-walk got stuck behind furniture. It now finds a way round.
- Escape did not close the gestures menu, and map pins could make the page scroll sideways.
- Sending a chat message dropped the cursor out of the box.
- A keepsake could be lost if a room was rebuilt before its save had gone through.
- Voice tokens would have worked for a hundred days. Now it is six hours.
- The voice preset allowed video and was priced as video. It is now a voice room.
- Content-named files were re-checked on every visit. They are now kept, which cut a repeat visit on a slow line to about a second and a half.

## Running it again

After publishing, play one chapter on the real thing (it leaves three guest players behind):

```bash
npx tsx tools/live-check.ts https://tuntun.<your-subdomain>.workers.dev
```

Everything else runs on one computer:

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
