import type { Score } from '../audio/types'
import { computeDifficulty } from '../game/difficulty'
import type { TrackManifestItem } from '../types/track'
import { arrange } from './arrange'
import type { Groove, Tune } from './arrange'
import { STEM_CHANNEL } from './band'
import type { Band, Bass, Harmony, Melody } from './band'
import grooveData from './grooves.json'
import tuneData from './tunes.json'

const tunes = new Map((tuneData as unknown as Tune[]).map((t) => [t.id, t]))
const grooves = new Map((grooveData as unknown as Groove[]).map((g) => [g.id, g]))

/** Tune, drum loop, beats per minute, then who plays bass, harmony and melody. */
const SETLIST: readonly (readonly [string, string, number, Bass, Harmony, Melody])[] = [
  // Twos and fours
  ['the-sailors-hornpipe', 'march', 108, 'upright', 'piano', 'accordion'],
  ['the-soldiers-joy', 'country-train', 104, 'upright', 'steel', 'fiddle'],
  ['the-harvest-home', 'folk-rock', 88, 'electric', 'steel', 'flute'],
  ['the-wind-that-shakes-the-barley', 'afrobeat', 98, 'electric', 'nylon', 'fiddle'],
  ['the-merry-blacksmith', 'funk', 94, 'electric', 'rhodes', 'fiddle'],
  ['the-mooncoin-reel', 'hiphop', 84, 'fretless', 'rhodes', 'flute'],
  ['salamanca-reel', 'soul-upbeat', 102, 'electric', 'piano', 'accordion'],
  ['the-strawberry-blossom', 'soft-pop', 80, 'fretless', 'nylon', 'flute'],
  ['chief-oneills-favorite', 'second-line', 96, 'upright', 'piano', 'clarinet'],
  ['the-little-stack-of-barley', 'country-ballad', 78, 'upright', 'steel', 'harmonica'],
  ['the-garden-of-daisies', 'march-slow', 86, 'upright', 'piano', 'fiddle'],
  ['the-maid-at-the-churn', 'soul-slow', 76, 'electric', 'organ', 'fiddle'],
  ['the-three-captains', 'reggae', 74, 'electric', 'organ', 'accordion'],
  ['the-cuckoos-nest', 'new-orleans-funk', 88, 'electric', 'rhodes', 'clarinet'],
  ['the-first-of-may', 'afrobeat-slow', 86, 'electric', 'nylon', 'flute'],
  ['jersey-lightning', 'hiphop-busy', 90, 'electric', 'rhodes', 'fiddle'],
  ['the-galway-girls', 'samba', 112, 'electric', 'nylon', 'flute'],
  ['arkansas-traveller', 'country-train', 112, 'upright', 'steel', 'banjo'],
  ['the-girl-i-left-behind-me', 'march', 116, 'upright', 'piano', 'flute'],
  ['devils-dream', 'disco', 110, 'electric', 'piano', 'fiddle'],
  ['the-irishmans-love', 'soul', 92, 'electric', 'rhodes', 'accordion'],
  ['liverpool', 'baiao', 94, 'electric', 'nylon', 'accordion'],
  ['mississippi', 'second-line', 100, 'upright', 'piano', 'banjo'],
  ['north-star', 'funk', 90, 'electric', 'organ', 'clarinet'],
  ['the-rakes-of-mallo', 'samba', 118, 'electric', 'nylon', 'accordion'],
  ['my-love-shes-but-a-lassie-yet', 'folk-rock', 96, 'electric', 'steel', 'fiddle'],
  ['my-dearie-an-thou-die', 'soul-slow', 72, 'fretless', 'rhodes', 'flute'],
  ['love-sick-polly', 'soft-pop', 84, 'fretless', 'piano', 'clarinet'],
  // Rolling sixes
  ['kitty-of-coleraine', 'shuffle-steady', 90, 'electric', 'steel', 'flute'],
  ['brian-borus-march', 'blues-shuffle', 76, 'upright', 'steel', 'flute'],
  ['the-white-petticoat', 'shuffle-rock', 94, 'electric', 'steel', 'fiddle'],
  ['hide-and-go-seek', 'swing', 116, 'upright', 'piano', 'clarinet'],
  ['the-humours-of-glyn', 'slow-six', 56, 'fretless', 'nylon', 'flute'],
  ['all-alive', 'shuffle-fast', 108, 'electric', 'organ', 'accordion'],
  ['the-rambler-from-clare', 'rolling-rock', 100, 'electric', 'piano', 'fiddle'],
  ['lark-in-the-morning', 'shuffle-heavy', 88, 'electric', 'steel', 'accordion'],
  ['frogs-frolic', 'blues-shuffle', 72, 'upright', 'rhodes', 'harmonica'],
  ['smash-the-windows', 'shuffle-fast', 112, 'electric', 'steel', 'fiddle'],
  ['the-basket-of-turf', 'shuffle-rock', 98, 'electric', 'rhodes', 'flute'],
  ['rory-omore', 'rolling-rock', 104, 'electric', 'steel', 'accordion'],
  ['over-the-water-to-charlie', 'shuffle-steady', 94, 'electric', 'piano', 'fiddle'],
  ['the-recruiting-officer', 'swing', 120, 'upright', 'piano', 'clarinet'],
  ['sailor-laddie', 'shuffle-heavy', 90, 'electric', 'organ', 'accordion'],
  ['the-moon-and-seven-stars', 'slow-six', 60, 'fretless', 'nylon', 'flute'],
  ['ill-touzle-your-kurchy', 'shuffle-fast', 104, 'electric', 'steel', 'fiddle'],
  ['the-spinning-wheel', 'blues-shuffle', 80, 'upright', 'piano', 'clarinet'],
  ['the-humours-of-limerick', 'rolling-rock', 108, 'electric', 'steel', 'flute'],
  ['the-water-of-tyne', 'slow-six', 52, 'fretless', 'rhodes', 'clarinet'],
  ['whittingham-fair', 'shuffle-steady', 84, 'fretless', 'nylon', 'flute'],
  ['noble-squire-dacre', 'shuffle-rock', 90, 'electric', 'organ', 'fiddle'],
  ['peacocks-tune', 'swing', 112, 'upright', 'piano', 'accordion'],
  // Threes
  ['the-red-haired-girl', 'jazz-waltz', 116, 'upright', 'piano', 'clarinet'],
  ['peggy-bawn', 'rock-waltz', 96, 'electric', 'steel', 'flute'],
  ['the-brown-thorn', 'ando', 118, 'upright', 'nylon', 'flute'],
  ['tyrone-castle', 'jazz-waltz', 112, 'upright', 'rhodes', 'fiddle'],
  ['the-skylark', 'chacarera', 144, 'upright', 'nylon', 'accordion'],
  ['the-old-plaid-shawl', 'rock-waltz', 104, 'electric', 'organ', 'harmonica'],
  ['castle-hyde', 'ando', 126, 'fretless', 'nylon', 'clarinet'],
  ['afton-water', 'jazz-waltz', 108, 'upright', 'piano', 'flute'],
  ['i-drew-my-ship-into-a-harbour', 'rock-waltz', 92, 'fretless', 'steel', 'fiddle'],
]

/** Middle of each region. */
const PLACES: Record<string, { lat: number; lng: number; tradition: string }> = {
  Ireland: { lat: 53.4, lng: -7.9, tradition: 'Irish traditional' },
  Scotland: { lat: 56.8, lng: -4.2, tradition: 'Scottish traditional' },
  Northumbria: { lat: 55.2, lng: -2.1, tradition: 'Northumbrian traditional' },
  'United States': { lat: 39.8, lng: -98.6, tradition: 'American fiddle tradition' },
}

export const GROOVE_SOURCE = {
  name: 'Groove MIDI Dataset by Magenta (Google)',
  url: 'https://magenta.tensorflow.org/datasets/groove',
  license: 'CC BY 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
}

export interface Track extends TrackManifestItem {
  tune: Tune
  groove: Groove
  band: Band
}

function makeTrack([tuneId, grooveId, bpm, bass, harmony, melody]: (typeof SETLIST)[number]): Track {
  const tune = tunes.get(tuneId)
  const groove = grooves.get(grooveId)
  const place = tune && PLACES[tune.regionLabel]
  if (!tune || !groove || !place) throw new Error(`Setlist entry "${tuneId}" is incomplete`)
  const pitches = tune.notes.flatMap(([midi]) => (midi === null ? [] : [midi]))
  const transcriber = tune.transcriber && `, transcribed by ${tune.transcriber}`
  return {
    id: tune.id,
    title: tune.title,
    composerOrTradition: place.tradition,
    originCountryIso: tune.originCountryIso,
    regionLabel: tune.regionLabel,
    lat: place.lat,
    lng: place.lng,
    genreTags: ['folk', ...groove.style.split('/').filter((tag) => !/^groove\d+$/.test(tag))],
    keyTonic: tune.keyTonic,
    mode: tune.mode,
    bpm,
    meter: tune.meter,
    difficultyScore: computeDifficulty({
      noteRangeSemitones: Math.max(...pitches) - Math.min(...pitches),
      chromaticism: 0, // The importer rejects tunes that leave their key.
      onsetsPerBeat: pitches.length / (8 * tune.beatsPerBar),
      bpm,
    }),
    stemChannels: {
      drums: [STEM_CHANNEL.drums],
      bass: [STEM_CHANNEL.bass],
      harmony: [STEM_CHANNEL.harmony],
      melody: [STEM_CHANNEL.melody],
    },
    // The melody is public domain. The drums are not, and the strictest part sets the license.
    license: 'CC-BY-4.0',
    attribution:
      `Melody: ${tune.book} (${tune.year}), public domain${transcriber}, via the music21 corpus. ` +
      `Drums: ${GROOVE_SOURCE.name}, ${groove.file}, ${GROOVE_SOURCE.license}, cut to a loop and quantized. ` +
      'Bass and harmony: Toneling.',
    sourceUrl: GROOVE_SOURCE.url,
    tune,
    groove,
    band: { bass, harmony, melody },
  }
}

/** The starter pack. Every entry is checked by catalog.test.ts. */
export const CATALOG: readonly Track[] = SETLIST.map(makeTrack)

/** The track's four-stem arrangement, moved by `transpose` semitones. */
export function trackScore(track: Track, bpm = track.bpm, transpose = 0): Score {
  const { tune, groove, band } = track
  const moved: Tune = {
    ...tune,
    keyTonic: (tune.keyTonic + transpose + 12) % 12,
    notes: tune.notes.map(([midi, ticks]) => [midi === null ? null : midi + transpose, ticks]),
  }
  return arrange(moved, groove, bpm, band)
}
