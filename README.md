# Toneling

A browser game that trains your ear for keys, rhythm, tempo and melody. No account, no backend: progress lives in `localStorage`. Toneling, a small notehead, guides you through.

## Run it

```bash
npm install
npm run dev
```

To try it on a phone in the same network, use `npm run dev -- --host` and open the printed network address.

| Command | Does |
| --- | --- |
| `npm test` | Unit tests |
| `npm run typecheck` | TypeScript check |
| `npm run build` | Type check and production build into `dist/` |

## Structure

- `src/game/`: pure rules with no DOM or audio. Theory, seeded prompt generators, scoring, hints.
- `src/audio/`: `engine.ts` owns the only `AudioContext`. `types.ts` defines `AudioAdapter`, the only audio surface the rest of the app uses. `toneAdapter.ts` implements it with Tone.js.
- `src/state/`: versioned save data.
- `src/rounds/`: the three playable rounds, shared by practice and the daily.
- `src/types/track.ts`: `TrackManifestItem`, the schema for Phase 2 tracks.

## Rules worth keeping

- Musical timing only comes from the Transport and `AudioContext.currentTime`, never from `setTimeout` or `setInterval`.
- Tone.js creates its own `AudioContext` when imported. Don't import `tone` statically: `toneAdapter.ts` registers ours first, then loads it.
- All music is generated in code. Don't add MIDI files or SoundFonts without a checked license.
- `difficultyScore` can only be made by `computeDifficulty()`.
- Match countries by ISO-3166 alpha-2 code, never by display name.

## Adding an audio engine (Phase 2)

Write an `AdapterFactory` that implements `AudioAdapter` on the context and output node it receives, and pass it to `AudioEngine`. `PlaybackSource` already has a `midi` kind with stem channels, and `setStemMuted` is in place.
