# Assets and where they came from

Every picture, sound, typeface and model is listed in [`apps/game/assets/manifest.json`](../apps/game/assets/manifest.json) with its source, licence, size and checksum. The list is written by a script and checked in CI, so nothing can be added without saying where it came from.

```bash
pnpm assets
```

## What we made

| Kind | How | Where |
| --- | --- | --- |
| 3D places, people, props and Tuntun | Geometry, painted textures and movement written as code | `apps/game/src/world` |
| Portraits, icons, signs | Vector drawings written as code. No emoji anywhere | `apps/game/src/ui` |
| App icon, splash, share picture | Drawn by a script | `tools/icons.mjs` → `apps/game/assets/brand` |
| Music, ambience, effects | Synthesised from scratch in Python. No samples, no recordings, no generators | `tools/audio` → `apps/game/assets/audio` |

Nothing was downloaded from an image or sound library, and nothing was made with an image, music or voice generator.

## What we use from others

| What | By | Licence |
| --- | --- | --- |
| Young Serif | The Young Serif Project Authors | SIL Open Font License 1.1 |
| Alegreya Sans | The Alegreya Sans Project Authors | SIL Open Font License 1.1 |
| IM Fell English | Igino Marini | SIL Open Font License 1.1 |
| Kalam | Indian Type Foundry | SIL Open Font License 1.1 |
| Hind Siliguri (Bangla) | Indian Type Foundry | SIL Open Font License 1.1 |

Code libraries are listed in `pnpm-lock.yaml`. The main ones are Expo, React Native and three.js, all MIT.

## Names

`{kind}/{place}-{thing}`, lower case, hyphens inside a part. Places use the scene prefix from the chapter: `ab` Aster Bay, `isl` the island, `pt` Pell Harbour, `ct` Clock Square, `ht` the Bellwether.

- `music/ch3-lead`, `music/ch3-drums`: layers of one piece. They are the same length and play together, so the music can change mood without restarting.
- `ambience/sea`: seamless loops.
- `sfx/clunk`: named for how it sounds, not for where it is used.

## How the score works

There are eleven pieces and the title theme, each in six layers; the eighteen chapters share them by mood (`TRACK` in `apps/game/src/audio/mix.ts`). The game fades layers in and out for exploring, puzzling, danger, mystery, tenderness and victory. When either player speaks, music and ambience drop until they have finished. Music, effects, ambience and voice each have their own slider.

## Budget

Sound is about 27 MB, and only the current chapter's music is fetched. Models are code, so they cost kilobytes. If later chapters outgrow this, enable R2, bind a bucket as `MEDIA` in `wrangler.jsonc`, and serve large files from `/api/media/…`.

## Adding something

1. Make it, or choose something whose licence allows commercial use and changes.
2. If it is not ours, add its source and licence to `tools/assets.mjs`, and a line to the table above.
3. Run `pnpm assets` and commit the list with the file.
