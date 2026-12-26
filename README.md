# Toneling

A browser game that trains your ear for keys, rhythm, tempo and melody. No account, no backend: progress lives in `localStorage`. Toneling, a small notehead, guides you through.

## Run it

```bash
npm install
npm run dev
```

To try it on a phone in the same network, use `npm run dev -- --host` and open the printed network address. Stem Unmask is the exception: browsers only allow its audio engine on `localhost` or `https`, so test that one on a phone from a deployed build.

| Command | Does |
| --- | --- |
| `npm test` | Unit tests |
| `npm run typecheck` | TypeScript check |
| `npm run build` | Type check and production build into `dist/` |

## Structure

- `src/game/`: pure rules with no DOM or audio. Theory, seeded prompt generators, scoring, hints.
- `src/audio/`: `engine.ts` owns the only `AudioContext`. `types.ts` defines `AudioAdapter`, the only audio surface the rest of the app uses. `toneAdapter.ts` implements it on Tone.js's Transport. `bandPlayer.ts` plays the stems of a track through a SoundFont (spessasynth in an AudioWorklet), driven by that same Transport.
- `src/content/`: the 60 tracks. `catalog.ts` is the set list and manifest, `arrange.ts` turns a melody and a drum loop into four stems, `tunes.json` and `grooves.json` are written by `scripts/`.
- `src/state/`: versioned save data.
- `src/rounds/`: the four playable rounds, shared by practice and the daily.
- `src/types/track.ts`: `TrackManifestItem`, the schema every track fills in.

## Rules worth keeping

- Musical timing only comes from the Transport and `AudioContext.currentTime`, never from `setTimeout` or `setInterval`.
- Tone.js creates its own `AudioContext` when imported. Don't import `tone` statically: `toneAdapter.ts` registers ours first, then loads it.
- Don't add music or sounds without a checked license. `catalog.test.ts` rejects tracks with missing credits or a license outside its list.
- Muting a stem only moves its gain. Never stop its notes, or it can't rejoin mid-phrase.
- `difficultyScore` can only be made by `computeDifficulty()`.
- Match countries by ISO-3166 alpha-2 code, never by display name.

## Music and licenses

| Part | Source | License |
| --- | --- | --- |
| Melodies | Tune books printed 1782 to 1903, transcriptions from the music21 corpus | Books are public domain. The transcription files carry no license statement of their own, so only pitches and rhythms were taken. |
| Drum loops | [Groove MIDI Dataset](https://magenta.tensorflow.org/datasets/groove) | CC BY 4.0, credited per track |
| Instruments | FluidR3Mono GM, trimmed to 15 sounds | MIT, notice in `public/licenses/` |
| Bass and harmony | Written by `arrange.ts` | Ours |

`originCountryIso` and `regionLabel` say where the source book places a tune, which isn't always where it was born. Check them before scoring geography.

Players see all of this on the credits page (`#/credits`).

## Changing the tracks

The importers read local copies of the sources and never download anything.

```bash
python3 -I scripts/import_tunes.py CORPUS_DIR build scripts/picks.txt src/content/tunes.json
```

```bash
python3 -I scripts/import_grooves.py GROOVE_DIR build scripts/groove_picks.txt src/content/grooves.json
```

```bash
node scripts/trim_soundfont.mjs FluidR3Mono_GM.sf3 src/assets/band.sf3
```

`CORPUS_DIR` is `music21/corpus` from the music21 10.5.3 wheel. `import_tunes.py` keeps a tune only if its first strain is exactly eight full bars, stays in its key, ends on the tonic, and a key-finding algorithm agrees with the printed key. After changing instruments or drum loops, update `band.ts` and trim the SoundFont again.
