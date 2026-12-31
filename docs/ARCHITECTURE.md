# Architecture

```
 phone / browser A                                   phone / browser B
   three.js world, HUD, puzzle close-ups               (the same)
      │  WebSocket: "I pressed this"  ▲ "here is what you can see now"
      ▼                               │
 ┌──────────────────────── Cloudflare Worker `tuntun` ───────────────────────┐
 │ static web app · /api (Hono) · one Durable Object per duo ("room")        │
 │ the room runs packages/engine and is the only thing that decides anything │
 └──────┬──────────────────────────────────────────────────┬─────────────────┘
        ▼ checkpoints, unlocks, choices, history            ▼ server-side only
   Neon Postgres                                       RealtimeKit REST API

 voice: A ◄──────────── RealtimeKit (WebRTC, not the game socket) ────────────► B
```

## Who decides what

| Question | Decided by |
| --- | --- |
| Is this puzzle solved? Did *both* contribute? | Room, using the engine |
| What is in the bag? Who found the keepsake? | Room |
| May this chapter start? | Room, after checking unlocks loaded from Postgres |
| Where is my own character? | My device, within a speed limit the room enforces |
| Who am I, and is this my duo? | Worker, from the session, before a socket opens |
| Which half of the puzzle do I see? | Room. The other half is never sent to my device |

The last row matters most. `project()` in each mechanic builds a separate view for each player, so looking at network traffic shows only what is already on your screen.

## Three front doors, one game

- **`/`** is a light page (`apps/game/public/welcome.html`) with the two choices. It loads none of the game.
- **`/start`** and every other page address is the game (`apps/server/src/site.ts` hands out `app.html`).
- **The Android app** (`apps/android`) opens `/start` full screen in the phone's Chrome. There is no second copy of the game to keep up to date.

## The engine

`packages/engine` is a reducer: `state + action → state + effects`. It has no clock, no network and seeded randomness, so the same code runs in the room, in simulations and in tests.

- A **chapter** is a list of **beats**: cutscenes and stages.
- A **stage** names a **mechanic** and its settings. There are 48 mechanics. Several come back in another costume: a waltz is also a way to carry a piano, and a restaurant is also a bakery. `terms` gives the words a stage uses for its buttons, and which costume it wears.
- A **cutscene** may have a `when`: it plays only if a choice went that way. The three endings of chapter 18 are three such scenes.
- A mechanic provides `init`, `act`, `tick` and `project`.
- A stage is finished only when it is solved **and** both roles have contributed. That check is in the engine, so no mechanic can forget it.
- **Seats** (`p1`, `p2`) are people. **Roles** (`A`, `B`) are jobs. Stages can swap them.

## A message's journey

1. The device sends `PUZZLE_ACTION` with a sequence number.
2. The room checks size, rate, shape (Zod), sequence number and phase. A repeated sequence number is answered but not applied, so retries are harmless.
3. The room takes the player from the **socket**, never from the message. There is no field to forge.
4. The engine accepts or refuses. A refusal has a reason and changes nothing.
5. The new state is written to Durable Object storage, and only then does the room answer.
6. Each player gets the difference in *their* view.

| From the device | From the room |
| --- | --- |
| `PLAYER_MOVED` `PLAYER_INTERACTED` | the same, for the other player |
| `PUZZLE_ACTION` | `ACK`, `PUZZLE_PROGRESS` (the change in your view), `FX`, `CHECKPOINT_CONTRIBUTION`, `CHECKPOINT_COMPLETED`, `SHARED_INVENTORY_UPDATED` |
| `STORY_ADVANCE` `STORY_SKIP` `STORY_CHOICE` | `PUZZLE_PROGRESS`, `STORY_CHOICE`, `CHAPTER_COMPLETED`, `CHAPTER_UNLOCKED` |
| `LOBBY_SELECT` `LOBBY_READY` `LOBBY_START` `LEAVE_VOTE` `TO_LOBBY` | `LOBBY` |
| `PAUSE` | `PAUSED` `RESUMED` |
| (somebody typed the number: `POST /invites/47/knock`) | `KNOCKS`, only to the player who sent the invitation |
| `CHAT` `QUICK` `WORLD_PING` `EMOTE` `VOICE_PRESENCE` | the same, passed on |
| `RESYNC`, and a plain `ping` as heartbeat | `WELCOME` with everything, `ERROR`; `PLAYER_JOINED` `PLAYER_LEFT` `PLAYER_RECONNECTED` as people come and go |

`packages/protocol/src/schema.ts` has every message a device may send. `PROTOCOL` is a version number; the room refuses a client it cannot understand and asks it to refresh.

## When the connection drops

- Both sides send heartbeats. After 26 seconds of silence the room treats a socket as gone.
- The game **pauses** for the other player and says so. No timer runs.
- The device reconnects by itself with a short-lived resume token, or signs in again. It receives a full view and continues.
- If the room itself restarts, it reloads the last accepted action from its own storage. If that storage were lost, it would fall back to the last checkpoint in Postgres.
- Voice has its own connection and its own recovery. Losing one does not disturb the other.

## Saving

- **Durable Object storage**: every accepted action.
- **Postgres**: checkpoints, choices, keepsakes, contributions, unlocks, results. Finishing a chapter is one transaction, and doing it twice has no further effect.
- Nothing that records a player's history is deleted. Duos are archived, users are marked deleted, and old sessions stay.

## Security

- Passwords are hashed with PBKDF2 and a random salt per user. Session tokens are random, stored only as hashes, and kept in an `HttpOnly` cookie on the web and the system keystore on phones.
- A socket opens with a single-use ticket that lasts 60 seconds, so no long-lived token is ever in a URL.
- A two-digit number never opens a room by itself. It shows who is waiting and lets you knock; the inviter decides. The secret in the link is never shown to somebody who only knows the number.
- Sign-in and invitations are rate limited by a Durable Object, keyed by a hash. Addresses are never stored.
- The RealtimeKit token stays in the Worker. A device gets a participant token for one room, its own.
- Audio is never recorded, transcribed, or passed through the game server.
- The database is reachable only from the Worker.

## Drawing

The world is real-time 3D with three.js: WebGL in browsers, `expo-gl` on phones. Everything is modelled in code, with baked-in shading, toon lighting and shared materials so that a scene stays within a phone's budget. A pace-keeper lowers resolution when frames run long, and *Settings → Graphics* can fix the quality.

People are one skinned mesh each. Every joint is a damped spring, so heads, arms and hands arrive a little after the body does; feet are planted. Motion blur (`film.ts`) draws the picture once, then smears each pixel along the way the camera and the people have moved. It is off on the lowest quality, when somebody asks for less movement, and on a device that is already struggling.

One rule: **the world never decides anything**. It draws the view it was given and reports what was touched.

## Adding a chapter

1. In `packages/content/src/registry.ts`, find its entry. The number, title and premise are already there.
2. Write any new mechanic in `packages/engine/src/mechanics/`, and a bot for it in `packages/testkit`.
3. Write the chapter in `packages/content/src/chapters/chNN.ts`: roles, scenes, cutscenes, stages, hints.
4. Write each line for the players in both languages: `t("English", "বাংলা")`.
5. Build its places in `apps/game/src/world/scenes/`, and a close-up per role in `apps/game/src/game/panels/`.
6. Choose its music in `apps/game/src/audio/mix.ts`, or add a tune in `tools/audio`, then run `pnpm audio:build` and `pnpm assets`.
7. Mark it `playable`. `pnpm test` now plays it hundreds of times with bots, and fails if any stage can be finished by one person.
