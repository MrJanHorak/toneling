import { computeDifficulty } from '../game/difficulty'
import { mod } from '../game/theory'
import type { KeyMode } from '../game/theory'
import type { Score } from '../audio/types'
import type { TrackManifestItem } from '../types/track'
import { parseAbc } from './abc'
import { arrange, barCount } from './arrange'
import type { Backing, Groove, Tune } from './arrange'
import { STEM_CHANNEL } from './band'
import type { Band, Bass, Harmony, Melody } from './band'
import tuneData from './tunes.json'

/**
 * Tunes for the world map. The starter pack in catalog.ts can't serve here: it files tunes
 * under the book they were printed in, and plays Irish reels over samba. These are melodies
 * whose home is well established, on instruments that suit the place.
 */

/** Plain beats written for the atlas: [beat, GM drum note, velocity]. 36 kick, 37 rim, 38 snare, 42 hi-hat. */
const beat = (
  id: string, feel: Groove['feel'], beats: number, hits: readonly (readonly [number, number, number])[],
): Groove => ({
  id, style: id, feel, beats, bpm: 100, file: '',
  hits: hits.map(([at, note, velocity]) => [Math.round(at * 192), note, velocity] as const),
})
const BEATS = {
  polka: beat('polka', 'simple', 2, [[0, 36, 100], [0.5, 38, 55], [1, 36, 85], [1.5, 38, 60]]),
  march: beat('march', 'simple', 2, [[0, 36, 100], [0, 38, 70], [0.75, 38, 45], [1, 38, 75], [1.5, 38, 50], [1.75, 38, 45]]),
  soft: beat('soft', 'simple', 2, [[0, 36, 90], [0.5, 42, 45], [1, 37, 70], [1.5, 42, 45]]),
  reel: beat('reel', 'simple', 2, [[0, 36, 95], [0.25, 42, 35], [0.5, 42, 60], [0.75, 42, 35], [1, 36, 80], [1.25, 42, 35], [1.5, 42, 60], [1.75, 42, 35]]),
  baiao: beat('baiao', 'simple', 2, [[0, 36, 100], [0.5, 42, 50], [0.75, 36, 85], [1, 42, 60], [1.5, 37, 75], [1.75, 42, 40]]),
  waltz: beat('waltz', 'triple', 3, [[0, 36, 95], [1, 37, 55], [2, 37, 55]]),
  jig: beat('jig', 'compound', 2, [[0, 36, 95], [2 / 3, 42, 55], [1, 36, 80], [5 / 3, 42, 55]]),
  habanera: beat('habanera', 'simple', 2, [[0, 36, 100], [0.75, 37, 70], [1, 38, 75], [1.5, 37, 65]]),
  rachenitsa: beat('rachenitsa', 'simple', 7, [[0, 36, 100], [2, 37, 70], [4, 36, 85], [5, 38, 70]]),
  lesnoto: beat('lesnoto', 'simple', 7, [[0, 36, 100], [3, 38, 70], [5, 37, 65]]),
} as const

interface Entry {
  id: string
  title: string
  iso: string
  /** Display text only. */
  region: string
  /** Where the tune comes from within the country. */
  at: readonly [lat: number, lng: number]
  tradition: string
  meter: '2/4' | '3/4' | '4/4' | '5/4' | '6/8' | '7/8' | '8/8' | '9/8'
  /** Felt beats per bar. Fast 4/4 is felt in two; odd meters count eighths. */
  beats: 2 | 3 | 4 | 5 | 7
  tonic: number
  mode: KeyMode
  fifths: number
  /** An `abc` transcription made for Toneling, or the id of a tune in tunes.json. */
  abc: string
  unitsPerBeat: number
  bpm: number
  groove: keyof typeof BEATS | null
  band: readonly [Bass, Harmony, Melody]
  backing?: Backing
  chords?: readonly number[]
  /** Minor tunes that sharpen the note below home: their fifth chord is major. */
  raisedSeventh?: boolean
  /** First clue: what kind of piece it is. Must not name a place or people. */
  genre: string
  /** Shown once the round is over. */
  story: string
  credit?: string
  /** Wikipedia article whose score the notes were compared with, note by note. English unless it starts with a language. */
  checked?: string
}

const ENTRIES: readonly Entry[] = [
  {
    id: 'sur-le-pont-davignon', title: 'Sur le pont d’Avignon', iso: 'FR', region: 'Provence', at: [43.95, 4.81],
    tradition: 'French traditional', meter: '2/4', beats: 2, tonic: 7, mode: 'major', fifths: 1, unitsPerBeat: 2,
    abc: 'GGG2|AAA2|B>cdG|F>GAD|GGG2|AAA2|B>cdG|AFG2',
    bpm: 96, groove: 'polka', band: ['upright', 'nylon', 'accordion'],
    genre: 'A song for a ring dance, still taught to children.',
    story: 'It is about dancing on the old bridge of Avignon, in the south of France.',
    checked: "Sur le Pont d'Avignon",
  },
  {
    id: 'haenschen-klein', title: 'Hänschen klein', iso: 'DE', region: 'Saxony', at: [51.05, 13.74],
    tradition: 'German traditional', meter: '2/4', beats: 2, tonic: 0, mode: 'major', fifths: 0, unitsPerBeat: 2,
    abc: 'gee2|fdd2|cdef|ggg2|gee2|fdd2|cegg|c4',
    bpm: 92, groove: 'polka', band: ['upright', 'piano', 'clarinet'],
    genre: 'A nursery song about a child who goes out into the wide world.',
    story: 'The words about little Hans are from 19th-century Germany. In English the tune became “Lightly Row”.',
    checked: 'Hänschen klein',
  },
  {
    id: 'o-du-lieber-augustin', title: 'O du lieber Augustin', iso: 'AT', region: 'Vienna', at: [48.21, 16.37],
    tradition: 'Austrian traditional', meter: '3/4', beats: 3, tonic: 0, mode: 'major', fifths: 0, unitsPerBeat: 2,
    abc: 'g3agf|e2c2c2|d2G2G2|e2c2c2|g3agf|e2c2c2|d2G2G2|c6',
    bpm: 132, groove: 'waltz', band: ['upright', 'piano', 'accordion'],
    genre: 'A tavern song that shrugs off bad luck.',
    story: 'It is tied to the legend of Augustin, a Viennese street musician who survived the plague of 1679.',
  },
  {
    id: 'la-cucaracha', title: 'La cucaracha', iso: 'MX', region: 'Mexico', at: [23.6, -102.5],
    tradition: 'Mexican traditional', meter: '3/4', beats: 3, tonic: 5, mode: 'major', fifths: -1, unitsPerBeat: 2,
    abc: 'F2ACCC|F2A4|FFEEDD|C3CCC|E2GCCC|E2G4|cdcBAG|F3CCC',
    bpm: 132, groove: 'waltz', band: ['upright', 'nylon', 'trumpet'],
    genre: 'A ballad with ever-changing verses, sung by soldiers in a revolution.',
    story: 'Its roots may be Spanish. The Mexican Revolution of the 1910s made it famous.',
    checked: 'La Cucaracha',
  },
  {
    id: 'korobeiniki', title: 'Korobeiniki', iso: 'RU', region: 'Russia', at: [55.75, 37.62],
    tradition: 'Russian traditional', meter: '4/4', beats: 2, tonic: 9, mode: 'minor', fifths: 0, unitsPerBeat: 4,
    abc: 'E3^GB2^GE|A3ce2dc|B3cd2e2|c2A2A4|f3ga2gf|e3fe2dc|B3cd2e2|c2A2A4', raisedSeventh: true,
    bpm: 72, groove: 'polka', band: ['upright', 'nylon', 'accordion'],
    genre: 'A song about a traveling peddler, played as a dance that speeds up.',
    story: 'The words come from a poem of 1861 by Nikolai Nekrasov. A block-stacking video game carried the tune around the world.',
    checked: 'Korobeiniki',
  },
  {
    id: 'shchedryk', title: 'Shchedryk', iso: 'UA', region: 'Ukraine', at: [48.7, 29.2],
    tradition: 'Ukrainian traditional, set by Mykola Leontovych (1877–1921)', meter: '3/4', beats: 3, tonic: 7, mode: 'minor',
    fifths: -2, unitsPerBeat: 2,
    abc: 'B2ABG2|B2ABG2|B2ABG2|B2ABG2|d2cdB2|d2cdB2|d2cdB2|d2cdB2', chords: [1, 7, 6, 5, 6, 1, 4, 1],
    bpm: 160, groove: null, band: ['upright', 'piano', 'choir'],
    genre: 'A New Year song that wishes a household a rich year.',
    story: 'A swallow brings good news in the original words. In English it became “Carol of the Bells”.',
    checked: 'Shchedryk (song)',
  },
  {
    id: 'sakura-sakura', title: 'Sakura, sakura', iso: 'JP', region: 'Japan', at: [35.68, 139.69],
    tradition: 'Japanese traditional', meter: '4/4', beats: 4, tonic: 9, mode: 'minor', fifths: 0, unitsPerBeat: 2,
    abc: 'A2A2B4|A2A2B4|A2B2c2B2|A2BAF4|E2C2E2F2|E2ECB,4|A2B2c2B2|A2BAF4|E2C2E2F2|E2ECB,4|A2A2B4|A2A2B4|E2F2BAF2|E8',
    bpm: 88, groove: null, band: ['upright', 'nylon', 'koto'], backing: 'none',
    genre: 'A quiet song about spring blossoms, on a scale of only five notes.',
    story: 'Sakura are cherry blossoms. The song has been a beginner’s piece for koto since the 19th century.',
  },
  {
    id: 'arirang', title: 'Arirang', iso: 'KR', region: 'South Korea', at: [37.57, 126.98],
    tradition: 'Korean traditional', meter: '9/8', beats: 3, tonic: 5, mode: 'major', fifths: -1, unitsPerBeat: 3,
    abc: 'C5DC2D|F5GF2G|A3GAGF2D|C5DCDz|F5GF2G|A2GF2DC2D|F5GF3|F6z3|c6c3|c3A3G3|A3G2AF2D|C5DCDz|F5GF2G|A2GF2DC2D|F5GF3|F6z3',
    bpm: 84, groove: null, band: ['upright', 'nylon', 'koto'], backing: 'drone',
    genre: 'A song about crossing a mountain pass, swaying in threes, on a scale of five notes.',
    story: 'North and South Korea both sing it, in many versions. The zither you hear stands in for a gayageum.',
    checked: 'Arirang',
  },
  {
    id: 'mo-li-hua', title: 'Mo li hua', iso: 'CN', region: 'Jiangsu', at: [32.06, 118.8],
    tradition: 'Chinese traditional', meter: '4/4', beats: 4, tonic: 0, mode: 'major', fifths: 0, unitsPerBeat: 2,
    abc: "e2ega c'c'a|g2gag4|e2ega c'c'a|g2gag4|g2g2g2eg|a2a2g4|e2deg2ed|c2cdc4",
    bpm: 84, groove: null, band: ['upright', 'nylon', 'flute'], backing: 'drone',
    genre: 'A love song about picking a flower, on a scale of only five notes.',
    story: 'The flower is jasmine. The song goes back to the 18th century, and Puccini used it in “Turandot”.',
    checked: 'Mo Li Hua',
  },
  {
    id: 'el-condor-pasa', title: 'El cóndor pasa', iso: 'PE', region: 'Peru', at: [-13.52, -71.97],
    tradition: 'Daniel Alomía Robles (1871–1942)', meter: '4/4', beats: 4, tonic: 9, mode: 'minor', fifths: 0, unitsPerBeat: 2,
    abc: "A^GABcBcd|e6gg|e6ag|e4zedc|A6c2|A6e2|a3^ga^ga^g|a6c'a|g4zgag|e6c2|a3^ga^ga^g|a6c'a|g4zgag|e4zedc|A6c2|A6E2",
    bpm: 84, groove: null, band: ['upright', 'nylon', 'flute'],
    genre: 'A slow theme from a stage play about miners, written for the theatre in 1913.',
    story: 'The condor is the giant vulture of the Andes. The composer collected folk music in those mountains, and you can hear it here.',
    checked: 'fr:El cóndor pasa',
  },
  {
    id: 'marcha-soldado', title: 'Marcha soldado', iso: 'BR', region: 'Brazil', at: [-14.2, -51.9],
    tradition: 'Brazilian traditional', meter: '2/4', beats: 2, tonic: 0, mode: 'major', fifths: 0, unitsPerBeat: 2,
    abc: 'g2ge|c2ce|ggge|d3e|fffd|g2ga|gfed|c4',
    bpm: 98, groove: 'baiao', band: ['upright', 'nylon', 'flute'],
    genre: 'A children’s marching game with paper hats.',
    story: 'Children in Brazil march to it in folded paper hats: “Marcha soldado, cabeça de papel”.',
  },
  {
    id: 'alouette', title: 'Alouette', iso: 'CA', region: 'Quebec', at: [46.81, -71.21],
    tradition: 'French-Canadian traditional', meter: '2/4', beats: 2, tonic: 7, mode: 'major', fifths: 1, unitsPerBeat: 2,
    abc: 'G3A|B2B2|AGAB|G2D2|G3A|B2B2|AGAB|G4',
    bpm: 104, groove: 'march', band: ['upright', 'steel', 'fiddle'],
    genre: 'A work song about a bird, which grows by one line each verse.',
    story: 'Fur traders are said to have paddled to it. It was first printed in Montreal in 1879.',
    checked: 'Alouette (song)',
  },
  {
    id: 'ievan-polkka', title: 'Ievan polkka', iso: 'FI', region: 'Savonia', at: [62.9, 27.68],
    tradition: 'Finnish traditional', meter: '2/4', beats: 2, tonic: 7, mode: 'minor', fifths: -2, unitsPerBeat: 2,
    abc: 'GGGA|BGGB|AFFA|BGGD|GGGA|BGGB|dcBA|BGG2',
    bpm: 112, groove: 'polka', band: ['upright', 'piano', 'accordion'],
    genre: 'A polka about sneaking off to a dance.',
    story: 'Eino Kettunen wrote the words to an old polka tune in 1928, in the dialect of Savonia in eastern Finland.',
  },
  {
    id: 'wlazl-kotek', title: 'Wlazł kotek na płotek', iso: 'PL', region: 'Poland', at: [52.23, 21.01],
    tradition: 'Polish traditional', meter: '3/4', beats: 3, tonic: 0, mode: 'major', fifths: 0, unitsPerBeat: 2,
    abc: 'g2e2e2|f2d2d2|ceg4|g2e2e2|f2d2d2|cec4',
    bpm: 116, groove: 'waltz', band: ['upright', 'piano', 'fiddle'],
    genre: 'A nursery song about a cat on a fence.',
    story: 'Most children in Poland know the kitten that climbed the fence and winks.',
  },
  {
    id: 'boci-boci-tarka', title: 'Boci, boci tarka', iso: 'HU', region: 'Hungary', at: [47.5, 19.04],
    tradition: 'Hungarian traditional', meter: '2/4', beats: 2, tonic: 2, mode: 'major', fifths: 2, unitsPerBeat: 2,
    abc: 'dfdf|a2a2|dfdf|a2a2|d\'c\'ba|g2b2|agfe|d2d2',
    bpm: 96, groove: null, band: ['upright', 'nylon', 'dulcimer'],
    genre: 'A nursery song about a spotted calf.',
    story: 'The lead is close to a cimbalom, the hammered dulcimer heard in many Hungarian bands.',
  },
  {
    id: 'skakal-pes', title: 'Skákal pes přes oves', iso: 'CZ', region: 'Czechia', at: [50.08, 14.44],
    tradition: 'Czech traditional', meter: '2/4', beats: 2, tonic: 0, mode: 'major', fifths: 0, unitsPerBeat: 2,
    abc: 'gge2|gge2|ggag|f4|ffd2|ffd2|ffgf|e4',
    bpm: 100, groove: 'polka', band: ['upright', 'piano', 'clarinet'],
    genre: 'A children’s song about a dog leaping through the oats.',
    story: 'The dog jumps over the oats and a green meadow, and a hunter with a feather in his hat follows.',
  },
  {
    id: 'pokarekare-ana', title: 'Pōkarekare Ana', iso: 'NZ', region: 'New Zealand', at: [-38.14, 176.25],
    tradition: 'Māori traditional, known since about 1914', meter: '2/4', beats: 2, tonic: 5, mode: 'major', fifths: -1, unitsPerBeat: 2,
    abc: 'AAGG|F4|A2C2|FFE2|D4|G2DD|GGFF|E4|G2C2|DDEE|F4|z2C2',
    bpm: 72, groove: null, band: ['upright', 'steel', 'choir'],
    genre: 'A love song about rough water that turns calm.',
    story: 'Māori soldiers sang it in the camps of the First World War. Today the whole country knows it.',
    checked: 'Pōkarekare Ana',
  },
  {
    id: 'waltzing-matilda', title: 'Waltzing Matilda', iso: 'AU', region: 'Queensland', at: [-22.4, 143.0],
    tradition: 'Christina Macpherson (1864–1936) and Marie Cowan (1855–1919), after an older march', meter: '4/4', beats: 2,
    tonic: 5, mode: 'major', fifths: -1, unitsPerBeat: 4,
    abc: 'A>AAAG2G2|F2AFDEF2|C2F>Ac2cc|ccc2czFG|A2AAG2G2|FGAFDEF2|C2F>Ac2BA|G2GGF4',
    bpm: 58, groove: 'soft', band: ['upright', 'steel', 'harmonica'],
    genre: 'A ballad about a wandering worker, a waterhole and a stolen sheep.',
    story: 'Banjo Paterson wrote the words on a Queensland sheep station in 1895.',
    checked: 'Waltzing Matilda',
  },
  {
    id: 'oh-susanna', title: 'Oh! Susanna', iso: 'US', region: 'United States', at: [40.44, -79.99],
    tradition: 'Stephen Foster (1826–1864)', meter: '4/4', beats: 2, tonic: 0, mode: 'major', fifths: 0, unitsPerBeat: 4,
    abc: 'e2g2g3a|g2e2c3d|e2e2d2c2|d6cd|e2g2g3a|g2e2c3d|e2e2d2d2|c6cd',
    bpm: 84, groove: 'soft', band: ['upright', 'steel', 'banjo'],
    genre: 'A popular stage song that gold seekers took on the road.',
    story: 'Stephen Foster published it in 1848, and it became the anthem of the California gold rush.',
  },
  {
    id: 'aloha-oe', title: 'Aloha ʻOe', iso: 'US', region: 'Hawaii', at: [21.31, -157.86],
    tradition: 'Queen Liliʻuokalani (1838–1917)', meter: '4/4', beats: 2, tonic: 7, mode: 'major', fifths: 1, unitsPerBeat: 4,
    abc: 'E2G2cEEE|D2G2B2GG|FFFGA^GAc|B4G2zF|E2G2c3E|DDGGB3G|F3GBA2F|G5GGF',
    bpm: 40, groove: null, band: ['upright', 'nylon', 'guitar'],
    genre: 'A song of farewell written by a queen.',
    story: 'Hawaii was still a kingdom when Liliʻuokalani wrote it. It is part of the United States today, far out in the Pacific.',
    credit: 'Melody from the 1884 edition, encoded by MSAC (CC0), via the music21 corpus.',
  },
  {
    id: 'greensleeves', title: 'Greensleeves', iso: 'GB', region: 'England', at: [51.51, -0.13],
    tradition: 'English traditional', meter: '6/8', beats: 2, tonic: 9, mode: 'minor', fifths: 0, unitsPerBeat: 3,
    abc: 'c2de>fe|d2BG>AB|c2AA>^GA|B2^GE2A|c2de>fe|d2BG>AB|c>BA^G>^F^G|A3A2A', chords: [1, 7, 1, 5, 1, 7, 5, 1], raisedSeventh: true,
    bpm: 52, groove: null, band: ['upright', 'nylon', 'flute'],
    genre: 'A courtly love song from the 16th century.',
    story: 'A ballad with this name was registered in London in 1580.',
  },
  {
    id: 'auld-lang-syne', title: 'Auld Lang Syne', iso: 'GB', region: 'Scotland', at: [55.95, -3.19],
    tradition: 'Scottish traditional', meter: '4/4', beats: 2, tonic: 5, mode: 'major', fifths: -1, unitsPerBeat: 4,
    abc: 'F3FF2A2|G3FG2A2|F3FA2c2|d6d2|c3AA2F2|G3FG2A2|F3DD2C2|F6C2',
    bpm: 50, groove: null, band: ['upright', 'organ', 'bagpipe'], backing: 'drone',
    genre: 'A song about old friends, sung at midnight in many countries.',
    story: 'Robert Burns sent the words to a collector in 1788. Much of the world sings it on New Year’s Eve.',
    checked: 'Auld Lang Syne',
  },
  {
    id: 'the-merry-blacksmith', title: 'The Merry Blacksmith', iso: 'IE', region: 'Ireland', at: [53.35, -6.26],
    tradition: 'Irish traditional', meter: '4/4', beats: 2, tonic: 2, mode: 'major', fifths: 2, unitsPerBeat: 4,
    abc: '', bpm: 96, groove: 'reel', band: ['upright', 'steel', 'fiddle'],
    genre: 'A reel, a fast dance in running notes.',
    story: 'Francis O’Neill, a police chief in Chicago, printed it with 1,849 other tunes in 1903.',
  },
  {
    id: 'the-white-petticoat', title: 'The White Petticoat', iso: 'IE', region: 'Ireland', at: [53.35, -6.26],
    tradition: 'Irish traditional', meter: '6/8', beats: 2, tonic: 4, mode: 'minor', fifths: 1, unitsPerBeat: 3,
    abc: '', bpm: 104, groove: 'jig', band: ['upright', 'steel', 'flute'],
    genre: 'A jig, a lively dance in rolling threes.',
    story: 'It is printed in O’Neill’s Music of Ireland, the big collection of 1903.',
  },
  {
    id: 'tarantella-napoletana', title: 'Tarantella Napoletana', iso: 'IT', region: 'Naples', at: [40.85, 14.27],
    tradition: 'Italian traditional', meter: '6/8', beats: 2, tonic: 9, mode: 'minor', fifths: 0, unitsPerBeat: 3,
    abc: 'eeefed|cccdcB|AAABA^G|E3E3|ABcdcB|cdefed|edcBA^G|A6', raisedSeventh: true,
    chords: [1, 1, 1, 5, 1, 4, 5, 1],
    bpm: 118, groove: 'jig', band: ['upright', 'nylon', 'accordion'],
    genre: 'A dizzying fast dance in rolling sixes.',
    story: 'Folk tradition links the tarantella to shaking off a spider bite through frantic dancing.',
  },
  {
    id: 'bella-ciao', title: 'Bella ciao', iso: 'IT', region: 'Bologna', at: [44.49, 11.34],
    tradition: 'Italian traditional', meter: '4/4', beats: 4, tonic: 9, mode: 'minor', fifths: 0, unitsPerBeat: 2,
    abc: 'z5EAB|c2A2zEAB|c2A2zEAB|c2BAc2BA|e2e2edef|f3zfedf|e3zedcB|e2c2B2^G2|A8', raisedSeventh: true,
    chords: [1, 1, 1, 1, 4, 4, 1, 5, 1],
    bpm: 120, groove: 'march', band: ['upright', 'nylon', 'accordion'],
    genre: 'A folk anthem sung first by field workers and later by partisans.',
    story: 'Early versions were sung by women weeding rice paddies in the Po Valley before the song became an anthem of resistance.',
  },
  {
    id: 'el-vito', title: 'El Vito', iso: 'ES', region: 'Andalusia', at: [37.39, -5.98],
    tradition: 'Spanish traditional', meter: '3/4', beats: 3, tonic: 9, mode: 'minor', fifths: 0, unitsPerBeat: 2,
    abc: 'e2e2f2|e2d2c2|d2d2e2|d2c2B2|c2c2d2|c2B2A2|B2B2^G2|A6', raisedSeventh: true,
    chords: [1, 4, 5, 1, 4, 1, 5, 1],
    bpm: 138, groove: 'waltz', band: ['upright', 'nylon', 'guitar'],
    genre: 'A lively folk dance song built on descending minor phrases.',
    story: 'Traditional in southern Spain, it takes its name from Saint Vitus and often accompanies flamenco-style clapping.',
  },
  {
    id: 'alecrim-dourado', title: 'Alecrim Dourado', iso: 'PT', region: 'Portugal', at: [38.72, -9.14],
    tradition: 'Portuguese traditional', meter: '2/4', beats: 2, tonic: 0, mode: 'major', fifths: 0, unitsPerBeat: 2,
    abc: 'E2GG|E2GG|A2GF|E4|D2FF|D2FF|G2FE|C4',
    bpm: 96, groove: 'soft', band: ['upright', 'nylon', 'guitar'],
    genre: 'A gentle children’s song about golden rosemary.',
    story: 'Known across the Lusophone world, it praises golden rosemary growing wild in the fields without being sown.',
  },
  {
    id: 'samiotissa', title: 'Samiotissa', iso: 'GR', region: 'Greece', at: [37.98, 23.73],
    tradition: 'Greek traditional', meter: '2/4', beats: 2, tonic: 2, mode: 'minor', fifths: -1, unitsPerBeat: 2,
    abc: 'd2ef|g2fe|d2fe|d2A2|d2ef|g2fe|d2e^c|d4', raisedSeventh: true,
    chords: [1, 4, 1, 5, 1, 4, 5, 1],
    bpm: 102, groove: 'soft', band: ['upright', 'nylon', 'clarinet'],
    genre: 'An island dance song played on a bright reed instrument.',
    story: 'Named for a young woman from the Aegean island of Samos, it has been sung across Greece for generations.',
  },
  {
    id: 'uskudara-gider-iken', title: 'Üsküdar’a Gider İken', iso: 'TR', region: 'Istanbul', at: [41.01, 28.98],
    tradition: 'Ottoman-Turkish traditional', meter: '4/4', beats: 4, tonic: 9, mode: 'minor', fifths: 0, unitsPerBeat: 2,
    abc: 'A2Bcd2cB|A2Bcd2e2|f2edf2ed|e4z2e2|f2edf2ed|c2BAc2B2|B2cBA2^G2|A8', raisedSeventh: true,
    chords: [1, 1, 4, 5, 4, 1, 5, 1],
    bpm: 112, groove: 'soft', band: ['upright', 'nylon', 'clarinet'],
    genre: 'A lively 19th-century city song shared across many neighboring cultures.',
    story: 'Named for a district on the Asian side of Istanbul, this Ottoman-era melody traveled across the Balkans and the Middle East under dozens of titles.',
  },
  {
    id: 'el-helwa-di', title: 'El Helwa Di', iso: 'EG', region: 'Cairo', at: [30.04, 31.24],
    tradition: 'Sayed Darwish (1892–1923)', meter: '4/4', beats: 4, tonic: 2, mode: 'minor', fifths: -1, unitsPerBeat: 2,
    abc: 'd2eff2ed|f2egg2fe|f2ed^c2d2|e4A2^c2|d2eff2ed|f2gag2fe|f2ed^c2e2|d8', raisedSeventh: true,
    chords: [1, 4, 1, 5, 1, 4, 5, 1],
    bpm: 108, groove: 'soft', band: ['upright', 'nylon', 'dulcimer'],
    genre: 'A beloved morning song celebrating bakers and street vendors.',
    story: 'Composed by Sayed Darwish (1892–1923) in early 20th-century Egypt, this upbeat melody captures everyday life in Cairo.',
  },
  {
    id: 'hov-arek', title: 'Hov Arek', iso: 'AM', region: 'Armenia', at: [40.18, 44.51],
    tradition: 'Armenian traditional, set by Komitas (1869–1935)', meter: '3/4', beats: 3, tonic: 9, mode: 'minor', fifths: 0, unitsPerBeat: 2,
    abc: 'e2f2e2|d2c2B2|c2d2e2|d2c2A2|e2g2f2|e2d2c2|B2c2B2|A6',
    chords: [1, 7, 6, 4, 1, 7, 5, 1],
    bpm: 76, groove: null, band: ['upright', 'nylon', 'flute'], backing: 'drone',
    genre: 'A slow mountain lament asking the breeze to bring solace.',
    story: 'Traditional folk song arranged by the composer and ethnomusicologist Komitas (1869–1935). The flute stands in for the warm breath of a duduk.',
  },
  {
    id: 'suliko', title: 'Suliko', iso: 'GE', region: 'Georgia', at: [41.72, 44.79],
    tradition: 'Varinka Tsereteli (1874–1948)', meter: '3/4', beats: 3, tonic: 9, mode: 'minor', fifths: 0, unitsPerBeat: 2,
    abc: 'c2B2A2|e2e2e2|f2e2d2|e4z2|a2g2f2|e2d2c2|B2c2^G2|A6', raisedSeventh: true,
    chords: [1, 1, 4, 5, 4, 1, 5, 1],
    bpm: 92, groove: null, band: ['upright', 'nylon', 'choir'],
    genre: 'A bittersweet choral love song about searching for a lost grave.',
    story: 'Composed in 1895 by Varinka Tsereteli to a poem by Akaki Tsereteli, it became one of the best-known songs of the Caucasus.',
  },
  {
    id: 'nkosi-sikelel-iafrika', title: 'Nkosi Sikelel’ iAfrika', iso: 'ZA', region: 'South Africa', at: [-26.2, 28.05],
    tradition: 'Enoch Sontonga (1873–1905)', meter: '4/4', beats: 4, tonic: 7, mode: 'major', fifths: 1, unitsPerBeat: 2,
    abc: 'B2A2B2d2|e2d2B4|A2B2c2B2|A4z2G2|B2A2B2d2|e2d2B2G2|A2B2c2A2|G8',
    chords: [1, 1, 5, 5, 1, 4, 5, 1],
    bpm: 84, groove: null, band: ['upright', 'nylon', 'choir'], backing: 'none',
    genre: 'A solemn choral hymn written as a blessing for a continent.',
    story: 'Composed by Enoch Sontonga in 1897 in Johannesburg, this hymn became an anthem of hope and liberation across southern Africa.',
  },
  {
    id: 'ise-oluwa', title: 'Ise Oluwa', iso: 'NG', region: 'Southwest', at: [7.38, 3.94],
    tradition: 'Yoruba traditional', meter: '4/4', beats: 4, tonic: 5, mode: 'major', fifths: -1, unitsPerBeat: 2,
    abc: 'F2A2c2c2|d2c2A2F2|G2A2c2A2|G4z2F2|F2A2c2d2|c2A2G2F2|A2G2F2G2|F8',
    chords: [1, 4, 1, 5, 1, 4, 5, 1],
    bpm: 102, groove: 'soft', band: ['upright', 'nylon', 'choir'],
    genre: 'A bright pentatonic hymn affirming that good work endures.',
    story: 'A beloved Yoruba folk hymn meaning “God’s work can never be undone,” sung widely in West African churches and community gatherings.',
  },
  {
    id: 'tizita', title: 'Tizita', iso: 'ET', region: 'Addis Ababa', at: [9.02, 38.75],
    tradition: 'Ethiopian traditional', meter: '6/8', beats: 2, tonic: 2, mode: 'minor', fifths: -1, unitsPerBeat: 3,
    abc: 'D2FE2D|F2EA2F|_B2AF2E|D3A3|d2AF2E|_B2AF2D|F2EA2E|D6',
    chords: [1, 1, 6, 5, 1, 6, 5, 1],
    bpm: 64, groove: null, band: ['upright', 'nylon', 'flute'], backing: 'drone',
    genre: 'A nostalgic ballad of memory on a five-note scale.',
    story: 'Tizita means “nostalgia” or “memory” in Amharic. It names both a beloved Ethiopian folk scale and the slow ballads composed in it.',
  },
  {
    id: 'vaishnava-jana-to', title: 'Vaishnava Jana To', iso: 'IN', region: 'Gujarat', at: [23.02, 72.57],
    tradition: 'Narsinh Mehta (15th century)', meter: '4/4', beats: 4, tonic: 0, mode: 'major', fifths: 0, unitsPerBeat: 2,
    abc: 'E2G2A2G2|F2E2D2C2|D2E2G2A2|G4z2E2|c2B2A2G2|A2G2F2E2|D2E2F2D2|C8',
    chords: [1, 4, 5, 1, 1, 4, 5, 1],
    bpm: 84, groove: null, band: ['upright', 'nylon', 'flute'], backing: 'drone',
    genre: 'A centuries-old devotional song about empathy for others.',
    story: 'Written in the 15th century by the poet-saint Narsinh Mehta, this bhajan was a favorite of Mahatma Gandhi.',
  },
  {
    id: 'jana-gana-mana', title: 'Jana Gana Mana', iso: 'IN', region: 'Bengal', at: [22.57, 88.36],
    tradition: 'Rabindranath Tagore (1861–1941)', meter: '4/4', beats: 4, tonic: 0, mode: 'major', fifths: 0, unitsPerBeat: 2,
    abc: 'CDEEEEE2|EDEFF4|E2D2D2D2|B,2D2C4|C2G2G2G2|G2A2G2F2|E2F2E2D2|C8',
    chords: [1, 4, 5, 1, 1, 4, 5, 1],
    bpm: 96, groove: 'march', band: ['upright', 'nylon', 'choir'],
    genre: 'A stately 1911 hymn later adopted as a national anthem.',
    story: 'Composed in 1911 by Nobel laureate Rabindranath Tagore (1861–1941), it was originally written in Bengali.',
  },
  {
    id: 'leron-leron-sinta', title: 'Leron, Leron Sinta', iso: 'PH', region: 'Luzon', at: [15.5, 121.0],
    tradition: 'Tagalog traditional', meter: '2/4', beats: 2, tonic: 7, mode: 'major', fifths: 1, unitsPerBeat: 2,
    abc: 'GGAB|cBAG|A2F2|G4|BBcd|edcB|A2d2|G4',
    chords: [1, 1, 5, 1, 1, 4, 5, 1],
    bpm: 112, groove: 'polka', band: ['upright', 'nylon', 'flute'],
    genre: 'A cheerful work song about climbing a papaya tree.',
    story: 'A playful Tagalog folk song telling of a papaya branch breaking just as the climber reaches the top.',
  },
  {
    id: 'rasa-sayange', title: 'Rasa Sayange', iso: 'ID', region: 'Java', at: [-6.9, 107.6],
    tradition: 'Maluku / Malay traditional', meter: '4/4', beats: 4, tonic: 5, mode: 'major', fifths: -1, unitsPerBeat: 2,
    abc: 'c2c2A2F2|G2A2B2c2|d2d2c2A2|G4z2F2|F2A2c2c2|d2c2B2A2|G2F2G2A2|F8',
    chords: [1, 5, 4, 5, 1, 4, 5, 1],
    bpm: 108, groove: 'soft', band: ['upright', 'nylon', 'flute'],
    genre: 'A warm call-and-response folk song about affection and longing.',
    story: 'Originated in the Maluku islands, this buoyant folk melody is sung across the Malay Archipelago.',
  },
  {
    id: 'trong-com', title: 'Trống Cơm', iso: 'VN', region: 'Red River Delta', at: [21.03, 105.85],
    tradition: 'Vietnamese traditional', meter: '2/4', beats: 2, tonic: 0, mode: 'major', fifths: 0, unitsPerBeat: 2,
    abc: 'G2EG|A2GE|D2ED|C4|G2Ac|A2GE|D2EG|C4',
    chords: [1, 1, 5, 1, 1, 4, 5, 1],
    bpm: 100, groove: 'soft', band: ['upright', 'nylon', 'flute'], backing: 'drone',
    genre: 'A playful folk song named after a rice-filled drum, on five notes.',
    story: 'Sung in the Red River Delta, it celebrates the cylindrical clay drum traditionally smeared with cooked rice to tune its head.',
  },
  {
    id: 'el-choclo', title: 'El Choclo', iso: 'AR', region: 'Buenos Aires', at: [-34.6, -58.38],
    tradition: 'Ángel Villoldo (1861–1919)', meter: '2/4', beats: 2, tonic: 2, mode: 'minor', fifths: -1, unitsPerBeat: 2,
    abc: 'DAFA|d2A2|BGFD|E4|A,^CEA|^c2A2|GFE^C|D4', raisedSeventh: true,
    chords: [1, 1, 4, 5, 5, 5, 5, 1],
    bpm: 112, groove: 'polka', band: ['upright', 'nylon', 'accordion'],
    genre: 'An early urban tango named after an ear of corn.',
    story: 'Composed by Ángel Villoldo in 1903, it became one of the foundational tangos of the Río de la Plata.',
  },
  {
    id: 'la-cumparsita', title: 'La Cumparsita', iso: 'UY', region: 'Montevideo', at: [-33.0, -56.0],
    tradition: 'Gerardo Matos Rodríguez (1897–1948)', meter: '2/4', beats: 2, tonic: 7, mode: 'minor', fifths: -2, unitsPerBeat: 2,
    abc: 'GBdg|d2B2|Aceg|d4|D^FAc|c2A2|B^FGD|G4', raisedSeventh: true,
    chords: [1, 1, 4, 5, 5, 5, 5, 1],
    bpm: 116, groove: 'soft', band: ['upright', 'nylon', 'accordion'],
    genre: 'A famous minor-key tango written originally as a carnival march.',
    story: 'Written in 1917 by Gerardo Matos Rodríguez (1897–1948) in Montevideo, it became one of the most recorded tangos in the world.',
  },
  {
    id: 'linstead-market', title: 'Linstead Market', iso: 'JM', region: 'Saint Catherine', at: [18.1, -77.3],
    tradition: 'Jamaican traditional', meter: '2/4', beats: 2, tonic: 0, mode: 'major', fifths: 0, unitsPerBeat: 2,
    abc: 'EGGE|c2G2|A2GF|E4|G2EG|c2AG|F2ED|C4',
    chords: [1, 1, 4, 1, 1, 4, 5, 1],
    bpm: 108, groove: 'baiao', band: ['upright', 'steel', 'guitar'],
    genre: 'A bouncy market song about trying to sell ackee.',
    story: 'A classic Caribbean folk song complaining that nobody wants to buy ackee at the market on a slow Saturday.',
  },
  {
    id: 'alma-llanera', title: 'Alma Llanera', iso: 'VE', region: 'Llanos', at: [8.5, -67.0],
    tradition: 'Pedro Elías Gutiérrez (1870–1954)', meter: '3/4', beats: 3, tonic: 7, mode: 'major', fifths: 1, unitsPerBeat: 2,
    abc: 'B2c2d2|g2e2d2|c2B2A2|B4z2|A2B2c2|e2d2c2|B2A2F2|G6',
    chords: [1, 4, 5, 1, 4, 4, 5, 1],
    bpm: 162, groove: 'waltz', band: ['upright', 'nylon', 'guitar'],
    genre: 'A brisk joropo celebrating life on the wide grassy plains.',
    story: 'Composed in 1914 by Pedro Elías Gutiérrez to a poem by Rafael Bolívar Coronado, this joropo is often called an unofficial second national anthem.',
  },
  {
    id: 'ack-varmeland', title: 'Ack Värmeland, du sköna', iso: 'SE', region: 'Värmland', at: [59.38, 13.5],
    tradition: 'Swedish traditional', meter: '4/4', beats: 4, tonic: 9, mode: 'minor', fifths: 0, unitsPerBeat: 2,
    abc: 'A2B2c2d2|e4d2c2|B2c2d2B2|A4z2E2|A2B2c2e2|f4e2d2|c2B2A2^G2|A8', raisedSeventh: true,
    chords: [1, 1, 5, 1, 1, 4, 5, 1],
    bpm: 78, groove: null, band: ['upright', 'nylon', 'fiddle'],
    genre: 'A melancholic northern song praising forests, lakes, and homeland.',
    story: 'Known internationally as “Dear Old Stockholm” from jazz arrangements, this 19th-century folk song praises the province of Värmland.',
  },
  {
    id: 'pal-sine-honer', title: 'Pål sine høner', iso: 'NO', region: 'Norway', at: [60.8, 10.7],
    tradition: 'Norwegian traditional', meter: '2/4', beats: 2, tonic: 7, mode: 'major', fifths: 1, unitsPerBeat: 2,
    abc: 'GGAB|c2A2|BBAG|A2D2|GGAB|c2e2|dcBA|G4',
    chords: [1, 4, 1, 5, 1, 4, 5, 1],
    bpm: 112, groove: 'polka', band: ['upright', 'piano', 'fiddle'],
    genre: 'A brisk folk song about hens wandering up into the hills.',
    story: 'One of the best-known traditional songs in Norway, telling of Pål letting his hens loose only to have a fox chase them.',
  },
  {
    id: 'prsi-prsi', title: 'Prší, prší', iso: 'SK', region: 'Slovakia', at: [48.7, 19.15],
    tradition: 'Slovak traditional', meter: '2/4', beats: 2, tonic: 0, mode: 'major', fifths: 0, unitsPerBeat: 2,
    abc: 'E2C2|G2E2|F2ED|E2C2|G2AG|F2GF|E2DC|C4',
    chords: [1, 1, 5, 1, 1, 4, 5, 1],
    bpm: 104, groove: 'polka', band: ['upright', 'piano', 'clarinet'],
    genre: 'A playful folk song about steady rain and waiting to ride home.',
    story: 'A close cousin to Czech folk songs, sung by children across Slovakia whenever the sky turns gray.',
  },
  {
    id: 'ciuleandra', title: 'Ciuleandra', iso: 'RO', region: 'Muntenia', at: [44.43, 26.1],
    tradition: 'Romanian traditional', meter: '2/4', beats: 2, tonic: 9, mode: 'minor', fifths: 0, unitsPerBeat: 2,
    abc: 'e2dc|B2A2|c2BA|^G2E2|A2Bc|d2cB|c2B^G|A4', raisedSeventh: true,
    chords: [1, 1, 4, 5, 1, 4, 5, 1],
    bpm: 132, groove: 'polka', band: ['upright', 'nylon', 'dulcimer'],
    genre: 'A circling hammered-string dance that gradually accelerates.',
    story: 'From the Muntenia region in southern Romania, this energetic dance starts at a moderate walk and speeds up into a whirlwind.',
  },
  {
    id: 'ar-hyd-y-nos', title: 'Ar Hyd y Nos', iso: 'GB', region: 'Wales', at: [52.4, -3.7],
    tradition: 'Welsh traditional', meter: '4/4', beats: 4, tonic: 7, mode: 'major', fifths: 1, unitsPerBeat: 2,
    abc: 'G3FE2G2|A3GF2D2|E2F2G2A2|G4F4|G3FE2G2|A3GF2D2|E2G2A2F2|G8',
    chords: [1, 4, 1, 5, 1, 4, 5, 1],
    bpm: 76, groove: null, band: ['upright', 'organ', 'choir'],
    genre: 'A calm evening lullaby traditionally sung in four-part harmony.',
    story: 'First printed in 1784 by Welsh harpist Edward Jones, it is best known in English as “All Through the Night.”',
  },
  {
    id: 'doraji-taryeong', title: 'Doraji Taryeong', iso: 'KR', region: 'Gyeonggi', at: [37.27, 127.4],
    tradition: 'Korean traditional', meter: '9/8', beats: 3, tonic: 5, mode: 'major', fifths: -1, unitsPerBeat: 3,
    abc: 'c3c3c3|c3A3G3|F3G3A3|G6F3|c3d3c3|A3G3F3|G3A3G3|F9',
    chords: [1, 1, 4, 5, 1, 4, 5, 1],
    bpm: 88, groove: null, band: ['upright', 'nylon', 'koto'], backing: 'drone',
    genre: 'A swaying harvest song about gathering bellflower roots, on five notes.',
    story: 'A Gyeonggi-style folk song that shares its swaying triple pulse and five-note scale with Arirang.',
  },
  {
    id: 'kye-kye-kule', title: 'Kye Kye Kule', iso: 'GH', region: 'Ashanti', at: [6.7, -1.6],
    tradition: 'Akan traditional', meter: '4/4', beats: 4, tonic: 5, mode: 'major', fifths: -1, unitsPerBeat: 2,
    abc: 'C2F2F2F2|G2F2E2F2|C2F2F2G2|A4z2F2|c2A2G2F2|G2F2E2D2|C2D2E2G2|F8',
    chords: [1, 4, 1, 5, 1, 4, 5, 1],
    bpm: 112, groove: 'soft', band: ['upright', 'nylon', 'choir'],
    genre: 'A playful call-and-response song accompanied by clapping and movement.',
    story: 'An Akan children’s game song from West Africa where a leader sings each phrase and the group echoes it back.',
  },
  {
    id: 'sidi-mansour', title: 'Sidi Mansour', iso: 'TN', region: 'Sfax', at: [34.74, 10.76],
    tradition: 'North African traditional', meter: '4/4', beats: 4, tonic: 2, mode: 'minor', fifths: -1, unitsPerBeat: 2,
    abc: 'd2efe2d2|c2d2e4|f2ed^c2d2|e4z2A2|d2efe2d2|c2B2A4|B2A2G2^c2|d8', raisedSeventh: true,
    chords: [1, 5, 4, 5, 1, 4, 5, 1],
    bpm: 116, groove: 'soft', band: ['upright', 'nylon', 'clarinet'],
    genre: 'A famous minor-key folk chant honoring a local saint.',
    story: 'Centuries-old in its traditional form, this North African melody asks the revered saint Sidi Mansour for protection.',
  },
  {
    id: 'chemutengure', title: 'Chemutengure', iso: 'ZW', region: 'Mashonaland', at: [-17.83, 31.05],
    tradition: 'Shona traditional', meter: '4/4', beats: 4, tonic: 7, mode: 'major', fifths: 1, unitsPerBeat: 2,
    abc: 'G2B2d2d2|e2d2B2G2|A2c2e2c2|d4z2B2|G2B2d2e2|d2B2A2G2|A2B2c2A2|G8',
    chords: [1, 1, 4, 5, 1, 1, 5, 1],
    bpm: 116, groove: 'baiao', band: ['upright', 'nylon', 'dulcimer'],
    genre: 'A driving travel song about pushing a heavy wooden cart.',
    story: 'A traditional Shona melody describing the creaking wheels of an ox-drawn wagon, often played on mbira or marimba.',
  },
  {
    id: 'kaira', title: 'Kaira', iso: 'ML', region: 'Mande', at: [12.64, -8.0],
    tradition: 'Mandinka traditional', meter: '4/4', beats: 4, tonic: 0, mode: 'major', fifths: 0, unitsPerBeat: 2,
    abc: 'G2E2G2A2|c2A2G2E2|D2E2G2A2|G4z2E2|c2d2e2c2|A2G2E2D2|E2G2A2G2|C8',
    chords: [1, 1, 4, 1, 1, 4, 5, 1],
    bpm: 108, groove: null, band: ['upright', 'nylon', 'guitar'], backing: 'drone',
    genre: 'A serene harp-style melody whose title simply means “peace.”',
    story: 'Originally part of the Mandinka kora repertoire, Kaira became a staple acoustic melody across West Africa.',
  },
  {
    id: 'lamma-bada', title: 'Lamma Bada Yatathanna', iso: 'LB', region: 'Levant', at: [33.89, 35.5],
    tradition: 'Andalusian-Levantine muwashshah', meter: '4/4', beats: 4, tonic: 2, mode: 'minor', fifths: -1, unitsPerBeat: 2,
    abc: 'd2^c2d2e2|f2e2d2A2|B2A2G2F2|E4z2A2|d2f2e2d2|^c2d2e2f2|e2d2^c2e2|d8', raisedSeventh: true,
    chords: [1, 1, 4, 5, 1, 4, 5, 1],
    bpm: 96, groove: null, band: ['upright', 'nylon', 'dulcimer'], backing: 'drone',
    genre: 'A classic poetic song rooted in medieval courtly tradition.',
    story: 'Sung across the Levant and North Africa for centuries, this muwashshah is a cornerstone of classical Arabic vocal repertoire.',
  },
  {
    id: 'gole-gandom', title: 'Gole Gandom', iso: 'IR', region: 'Persia', at: [35.69, 51.39],
    tradition: 'Persian traditional', meter: '6/8', beats: 2, tonic: 9, mode: 'minor', fifths: 0, unitsPerBeat: 3,
    abc: 'A2Bc2B|A2^GE2E|c2de2d|c2BA3|e2fe2d|c2BA2^G|A2Bc2B|A6', raisedSeventh: true,
    chords: [1, 5, 4, 1, 4, 5, 5, 1],
    bpm: 78, groove: null, band: ['upright', 'nylon', 'flute'], backing: 'drone',
    genre: 'A tender harvest love song comparing a sweetheart to a blossom of wheat.',
    story: 'A traditional melody from southwestern Iran whose gentle swaying 6/8 phrasing carries centuries of oral tradition.',
  },
  {
    id: 'sari-gelin', title: 'Sarı Gəlin', iso: 'AZ', region: 'Caucasus', at: [40.41, 49.87],
    tradition: 'Azerbaijani traditional', meter: '3/4', beats: 3, tonic: 9, mode: 'minor', fifths: 0, unitsPerBeat: 2,
    abc: 'e2d2c2|d2c2B2|c2B2A2|B4z2|e2g2f2|e2d2c2|B2c2B2|A6',
    chords: [1, 7, 6, 5, 1, 7, 5, 1],
    bpm: 74, groove: null, band: ['upright', 'nylon', 'flute'], backing: 'drone',
    genre: 'A wistful folk ballad shared across mountain borders.',
    story: 'One of the oldest folk songs of the South Caucasus, sung in several neighboring languages with subtle modal variations.',
  },
  {
    id: 'elim-ai', title: 'Elim-ai', iso: 'KZ', region: 'Steppe', at: [48.0, 66.9],
    tradition: 'Kazakh traditional', meter: '4/4', beats: 4, tonic: 2, mode: 'minor', fifths: -1, unitsPerBeat: 2,
    abc: 'A2d2e2f2|e4d2A2|B2A2G2F2|E4z2A2|d2e2f2g2|f4e2d2|c2B2A2^c2|d8', raisedSeventh: true,
    chords: [1, 1, 4, 5, 1, 4, 5, 1],
    bpm: 68, groove: null, band: ['upright', 'nylon', 'choir'], backing: 'drone',
    genre: 'A solemn 18th-century lament remembering a lost homeland.',
    story: 'Meaning “Oh my people,” this historic steppe song commemorates the migrations of the 1720s.',
  },
  {
    id: 'resham-firiri', title: 'Resham Firiri', iso: 'NP', region: 'Himalaya', at: [27.72, 85.32],
    tradition: 'Nepali traditional', meter: '4/4', beats: 4, tonic: 7, mode: 'major', fifths: 1, unitsPerBeat: 2,
    abc: 'B2d2d2d2|e2d2B2G2|A2B2d2B2|A4z2G2|G2A2B2d2|e2d2B2A2|G2A2B2A2|G8',
    chords: [1, 1, 4, 5, 1, 4, 5, 1],
    bpm: 108, groove: 'soft', band: ['upright', 'nylon', 'flute'],
    genre: 'A breezy mountain song about silk fluttering in the wind.',
    story: 'Passed down by mountain villagers and trekkers, its bright flute-led melody is widely recognized across the Himalayas.',
  },
  {
    id: 'loy-krathong', title: 'Loy Krathong', iso: 'TH', region: 'Chao Phraya', at: [13.76, 100.5],
    tradition: 'Thai traditional', meter: '4/4', beats: 4, tonic: 0, mode: 'major', fifths: 0, unitsPerBeat: 2,
    abc: 'G2G2E2G2|A2c2G4|E2D2C2D2|E4z2G2|A2c2d2c2|A2G2E2D2|C2D2E2D2|C8',
    chords: [1, 4, 5, 1, 4, 1, 5, 1],
    bpm: 104, groove: 'soft', band: ['upright', 'nylon', 'flute'],
    genre: 'A festival song for floating candlelit baskets on a river.',
    story: 'Sung during the full-moon lantern festival each autumn, pairing a gentle circle dance with a five-note melody.',
  },
  {
    id: 'chan-mali-chan', title: 'Chan Mali Chan', iso: 'MY', region: 'Malacca', at: [3.14, 101.69],
    tradition: 'Malay traditional', meter: '2/4', beats: 2, tonic: 5, mode: 'major', fifths: -1, unitsPerBeat: 2,
    abc: 'F2GA|c2AG|F2GA|G4|A2Bc|d2cA|G2FE|F4',
    chords: [1, 1, 4, 5, 1, 4, 5, 1],
    bpm: 112, groove: 'soft', band: ['upright', 'nylon', 'flute'],
    genre: 'A cheeky folk song about looking for a runaway kid goat.',
    story: 'Built in traditional pantun verse, this lively Malay tune is a favorite across the Strait of Malacca.',
  },
  {
    id: 'wang-chunfeng', title: 'Wang Chunfeng', iso: 'TW', region: 'Taiwan', at: [24.0, 121.0],
    tradition: 'Teng Yu-hsien (1906–1944)', meter: '4/4', beats: 4, tonic: 0, mode: 'major', fifths: 0, unitsPerBeat: 2,
    abc: 'C2D2E2G2|A4G2E2|D2E2G2A2|G4z2E2|c2A2G2E2|D2C2D2E2|G2E2D2E2|C8',
    chords: [1, 4, 5, 1, 1, 4, 5, 1],
    bpm: 90, groove: null, band: ['upright', 'nylon', 'flute'], backing: 'drone',
    genre: 'A wistful 1933 song about longing for the spring breeze.',
    story: 'Composed by Teng Yu-hsien (1906–1944), it blends a five-note folk scale with early 20th-century parlor ballad warmth.',
  },
  {
    id: 'dilmano-dilbero', title: 'Dilmano, Dilbero', iso: 'BG', region: 'Bulgaria', at: [42.7, 23.32],
    tradition: 'Bulgarian traditional', meter: '7/8', beats: 7, tonic: 9, mode: 'minor', fifths: 0, unitsPerBeat: 1,
    abc: 'ABcd2cB|ABcd2e2|fedc2BA|^G2E2E3|ABcd2cB|cdef2ed|c2BA2^G2|A7', raisedSeventh: true,
    chords: [1, 1, 4, 5, 1, 4, 5, 1],
    bpm: 185, groove: 'rachenitsa', band: ['upright', 'nylon', 'accordion'],
    genre: 'A fast asymmetric folk dance grouped in 2+2+3.',
    story: 'One of the most famous rachenitsa songs in 7/8 time, joking about how to plant and harvest red peppers.',
  },
  {
    id: 'jovano-jovanke', title: 'Jovano, Jovanke', iso: 'MK', region: 'Macedonia', at: [41.99, 21.43],
    tradition: 'Macedonian traditional', meter: '7/8', beats: 7, tonic: 2, mode: 'minor', fifths: -1, unitsPerBeat: 1,
    abc: 'd3e2f2|g3f2e2|d3c2B2|A4z3|d3e2f2|g3f2ed|c3B2^c2|d7', raisedSeventh: true,
    chords: [1, 4, 6, 5, 1, 4, 5, 1],
    bpm: 165, groove: 'lesnoto', band: ['upright', 'nylon', 'clarinet'],
    genre: 'A lyrical asymmetric love song swaying in 3+2+2.',
    story: 'A classic lesnoto tune in 7/8 time describing two lovers waiting by opposite banks of the Vardar river.',
  },
  {
    id: 'jeg-gik-mig', title: 'Jeg gik mig over sø og land', iso: 'DK', region: 'Jutland', at: [56.16, 10.2],
    tradition: 'Danish traditional', meter: '2/4', beats: 2, tonic: 0, mode: 'major', fifths: 0, unitsPerBeat: 2,
    abc: 'G2AB|c2AG|F2ED|E2C2|G2AB|c2d2|e2dc|c4',
    chords: [1, 1, 5, 1, 1, 4, 5, 1],
    bpm: 108, groove: 'polka', band: ['upright', 'piano', 'fiddle'],
    genre: 'A cheerful circle-game song about wandering over sea and land.',
    story: 'Sung by generations of Scandinavian children while acting out meeting an old friend along the road.',
  },
  {
    id: 'sofdu-unga', title: 'Sofðu unga ástin mín', iso: 'IS', region: 'Highlands', at: [64.96, -19.02],
    tradition: 'Icelandic traditional', meter: '3/4', beats: 3, tonic: 9, mode: 'minor', fifths: 0, unitsPerBeat: 2,
    abc: 'c2B2A2|e4d2|c2B2A2|B4z2|c2d2e2|f4e2|d2c2B2|A6',
    chords: [1, 1, 1, 5, 1, 4, 5, 1],
    bpm: 72, groove: null, band: ['upright', 'nylon', 'choir'], backing: 'drone',
    genre: 'A quiet, haunting lullaby promising safety while the dark wind blows outside.',
    story: 'Written to an old folk melody, this north-Atlantic lullaby contrasts tender warmth indoors with the wild weather outside.',
  },
  {
    id: 'lueget-vo-barg', title: 'Lueget, vo Bärg und Tal', iso: 'CH', region: 'Central Alps', at: [46.82, 8.23],
    tradition: 'Swiss traditional', meter: '3/4', beats: 3, tonic: 5, mode: 'major', fifths: -1, unitsPerBeat: 2,
    abc: 'F2A2c2|d4c2|B2A2G2|A4z2|F2A2c2|d4f2|c2B2G2|F6',
    chords: [1, 4, 5, 1, 1, 4, 5, 1],
    bpm: 112, groove: 'waltz', band: ['upright', 'piano', 'choir'],
    genre: 'An alpine evening song about sunlight fading across peaks and valleys.',
    story: 'A traditional folk song in dialect, long sung by mountain choirs at dusk.',
  },
  {
    id: 'put-vejini', title: 'Pūt, vējiņi', iso: 'LV', region: 'Kurzeme', at: [56.95, 24.11],
    tradition: 'Latvian / Livonian traditional', meter: '3/4', beats: 3, tonic: 2, mode: 'minor', fifths: -1, unitsPerBeat: 2,
    abc: 'd2e2f2|g4f2|e2d2c2|d4z2|f2g2a2|g4f2|e2d2^c2|d6', raisedSeventh: true,
    chords: [1, 4, 7, 1, 4, 4, 5, 1],
    bpm: 84, groove: null, band: ['upright', 'organ', 'choir'],
    genre: 'A sweeping choral folk song asking the wind to push a boat home.',
    story: 'One of the most treasured Baltic folk songs, famously sung by thousands together at summer song festivals.',
  },
  {
    id: 'ant-kalno-murai', title: 'Ant kalno mūrai', iso: 'LT', region: 'Aukštaitija', at: [55.17, 23.88],
    tradition: 'Lithuanian traditional', meter: '3/4', beats: 3, tonic: 7, mode: 'minor', fifths: -2, unitsPerBeat: 2,
    abc: 'G2B2d2|e4d2|c2B2A2|B4z2|d2e2g2|f4e2|d2c2^F2|G6', raisedSeventh: true,
    chords: [1, 4, 5, 1, 1, 4, 5, 1],
    bpm: 96, groove: 'waltz', band: ['upright', 'nylon', 'accordion'],
    genre: 'A stately folk song about stone walls standing on a hill.',
    story: 'A staple of Baltic vocal tradition, often harmonized in warm minor-key thirds.',
  },
  {
    id: 'kungla-rahvas', title: 'Kungla rahvas', iso: 'EE', region: 'Estonia', at: [58.6, 25.0],
    tradition: 'Karl August Hermann (1851–1909)', meter: '4/4', beats: 4, tonic: 7, mode: 'major', fifths: 1, unitsPerBeat: 2,
    abc: 'G2B2d2d2|e2d2c2B2|A2c2e2c2|d4z2B2|G2B2d2e2|d2B2c2A2|B2A2G2F2|G8',
    chords: [1, 1, 4, 5, 1, 1, 5, 1],
    bpm: 112, groove: 'march', band: ['upright', 'piano', 'choir'],
    genre: 'A bright choral song celebrating a mythical golden age.',
    story: 'Set by composer Karl August Hermann in the late 19th century, it remains a beloved chorus at song festivals.',
  },
  {
    id: 'kupalinka', title: 'Kupalinka', iso: 'BY', region: 'Belarus', at: [53.9, 27.56],
    tradition: 'Belarusian traditional / Uladzimir Terauksi (d. 1938)', meter: '4/4', beats: 4, tonic: 9, mode: 'minor', fifths: 0, unitsPerBeat: 2,
    abc: 'A2B2c2B2|A4z2E2|c2d2e2d2|c4z2A2|e2f2e2d2|c2B2A4|B2c2B2^G2|A8', raisedSeventh: true,
    chords: [1, 1, 4, 1, 4, 1, 5, 1],
    bpm: 90, groove: null, band: ['upright', 'nylon', 'choir'],
    genre: 'A tender midsummer song about weaving flower wreaths at night.',
    story: 'Linked to the ancient Kupala Night solstice celebration, it was arranged into a beloved stage song in 1921.',
  },
  {
    id: 'tamo-daleko', title: 'Tamo daleko', iso: 'RS', region: 'Šumadija', at: [44.02, 20.92],
    tradition: 'Serbian traditional (1916)', meter: '3/4', beats: 3, tonic: 9, mode: 'minor', fifths: 0, unitsPerBeat: 2,
    abc: 'e2d2c2|B4A2|c2d2e2|B4z2|e2f2g2|f4e2|d2c2B2|A6',
    chords: [1, 5, 4, 5, 1, 4, 5, 1],
    bpm: 92, groove: 'waltz', band: ['upright', 'nylon', 'accordion'],
    genre: 'A nostalgic waltz longing for a village far away by the sea.',
    story: 'Composed during the First World War in 1916, it became a lasting emblem of homesickness and resilience.',
  },
  {
    id: 'u-boj-u-boj', title: 'U boj, u boj', iso: 'HR', region: 'Croatia', at: [45.81, 15.98],
    tradition: 'Ivan Zajc (1832–1914)', meter: '4/4', beats: 4, tonic: 0, mode: 'major', fifths: 0, unitsPerBeat: 2,
    abc: 'C2E2G2G2|A2G2F2E2|D2F2A2F2|G4z2E2|C2E2G2c2|B2A2G2F2|E2D2C2B,2|C8',
    chords: [1, 4, 2, 5, 1, 4, 5, 1],
    bpm: 112, groove: 'march', band: ['upright', 'piano', 'choir'],
    genre: 'A rousing 19th-century choral march from an opera.',
    story: 'Written by Ivan Zajc in 1866 and later incorporated into his opera Nikola Šubić Zrinjski, it is even sung annually by university choirs in Japan.',
  },
  {
    id: 'ojos-azules', title: 'Ojos Azules', iso: 'BO', region: 'Altiplano', at: [-16.5, -68.15],
    tradition: 'Andean traditional', meter: '2/4', beats: 2, tonic: 9, mode: 'minor', fifths: 0, unitsPerBeat: 2,
    abc: 'e2dc|B2A2|c2BA|G2E2|A2Bc|d2cB|c2BA|A4',
    chords: [1, 1, 4, 5, 1, 4, 5, 1],
    bpm: 112, groove: 'soft', band: ['upright', 'nylon', 'flute'],
    genre: 'A brisk high-mountain huayno song about blue eyes and heartbreak.',
    story: 'A classic Andean huayno built on a pentatonic minor contour, widely performed with panpipes and charango.',
  },
  {
    id: 'el-tortillero', title: 'El Tortillero', iso: 'CL', region: 'Central Valley', at: [-33.45, -70.67],
    tradition: '19th-century Chilean traditional', meter: '3/4', beats: 3, tonic: 7, mode: 'major', fifths: 1, unitsPerBeat: 2,
    abc: 'B2d2d2|e4d2|c2B2A2|B4z2|A2c2e2|d4c2|B2A2F2|G6',
    chords: [1, 4, 5, 1, 4, 4, 5, 1],
    bpm: 108, groove: 'waltz', band: ['upright', 'nylon', 'guitar'],
    genre: 'A warm street-vendor ballad sung through the evening streets.',
    story: 'A 19th-century tonada echoing the cries of a wandering baker selling warm bread and tortillas at night.',
  },
  {
    id: 'pajaro-campana', title: 'Pájaro Campana', iso: 'PY', region: 'Paraguay', at: [-25.26, -57.58],
    tradition: 'Félix Pérez Cardozo (1908–1952)', meter: '6/8', beats: 2, tonic: 7, mode: 'major', fifths: 1, unitsPerBeat: 3,
    abc: 'g2dg2d|e2ce2c|d2Bd2B|c2Ac2A|g2dg2d|e2ce2c|d2BA2F|G6',
    chords: [1, 4, 1, 5, 1, 4, 5, 1],
    bpm: 120, groove: 'jig', band: ['upright', 'nylon', 'dulcimer'],
    genre: 'A sparkling piece imitating the ringing call of a forest bellbird.',
    story: 'Popularized by harpist Félix Pérez Cardozo (1908–1952), its shimmering arpeggios evoke the bare-throated bellbird.',
  },
  {
    id: 'la-borinquena', title: 'La Borinqueña', iso: 'PR', region: 'Puerto Rico', at: [18.22, -66.59],
    tradition: 'Félix Astol Artés (1813–1901)', meter: '2/4', beats: 2, tonic: 5, mode: 'major', fifths: -1, unitsPerBeat: 2,
    abc: 'A2FA|c2dc|B2GB|A4|c2Ac|d2cB|A2GF|F4',
    chords: [1, 1, 5, 1, 1, 4, 5, 1],
    bpm: 100, groove: 'habanera', band: ['upright', 'nylon', 'guitar'],
    genre: 'A swaying 19th-century danza celebrating a lush island home.',
    story: 'Written as a graceful habanera-influenced danza in 1867 by Félix Astol Artés (1813–1901).',
  },
  {
    id: 'isa-lei', title: 'Isa Lei', iso: 'FJ', region: 'Viti Levu', at: [-18.14, 178.44],
    tradition: 'Fijian traditional (c. 1916)', meter: '4/4', beats: 4, tonic: 0, mode: 'major', fifths: 0, unitsPerBeat: 2,
    abc: 'E2G2A2G2|c4G2E2|D2F2A2F2|E4z2G2|E2G2c2d2|e4c2A2|G2E2D2B,2|C8',
    chords: [1, 1, 4, 1, 1, 4, 5, 1],
    bpm: 84, groove: null, band: ['upright', 'steel', 'choir'],
    genre: 'A tender island song of farewell sung to departing travelers.',
    story: 'Rooted in early 20th-century Pacific tradition, it bids guests a safe journey and a swift return.',
  },
  {
    id: 'in-holland', title: 'In Holland staat een huis', iso: 'NL', region: 'Holland', at: [52.37, 4.9],
    tradition: 'Dutch traditional', meter: '2/4', beats: 2, tonic: 0, mode: 'major', fifths: 0, unitsPerBeat: 2,
    abc: 'G2EC|G2EC|F2ED|E2C2|G2AG|F2GF|E2DC|C4',
    chords: [1, 1, 5, 1, 1, 4, 5, 1],
    bpm: 108, groove: 'polka', band: ['upright', 'piano', 'clarinet'],
    genre: 'A cheerful ring-game song about choosing a partner to live in a little house.',
    story: 'A classic children’s singing game passed down across the Low Countries since the 19th century.',
  },
  {
    id: 'al-die-willen', title: 'Al die willen te kap’ren varen', iso: 'BE', region: 'Flanders', at: [51.05, 3.72],
    tradition: 'Flemish traditional', meter: '6/8', beats: 2, tonic: 7, mode: 'major', fifths: 1, unitsPerBeat: 3,
    abc: 'G2AB2G|c2BA2G|F2GA2F|G3D3|G2AB2G|c2de2c|d2cB2A|G6',
    chords: [1, 4, 5, 1, 1, 4, 5, 1],
    bpm: 112, groove: 'jig', band: ['upright', 'nylon', 'accordion'],
    genre: 'A rollicking sea song about brave men sailing out to sea.',
    story: 'A centuries-old maritime ballad known across Flanders and the North Sea coast.',
  },
  {
    id: 'kje-so-tiste', title: 'Kje so tiste stezice', iso: 'SI', region: 'Carniola', at: [46.05, 14.51],
    tradition: 'Slovenian traditional', meter: '3/4', beats: 3, tonic: 7, mode: 'major', fifths: 1, unitsPerBeat: 2,
    abc: 'G2B2d2|e4d2|c2B2A2|B4z2|d2e2d2|c4B2|A2c2B2|G6',
    chords: [1, 4, 5, 1, 1, 4, 5, 1],
    bpm: 96, groove: 'waltz', band: ['upright', 'nylon', 'accordion'],
    genre: 'A wistful alpine waltz remembering forest paths that once existed.',
    story: 'A nostalgic folk song blending Slavic warmth with Central European waltz phrasing.',
  },
  {
    id: 'moj-e-bukura', title: 'Moj e bukura More', iso: 'AL', region: 'Albania', at: [41.33, 19.82],
    tradition: 'Albanian / Arbëreshë traditional', meter: '3/4', beats: 3, tonic: 9, mode: 'minor', fifths: 0, unitsPerBeat: 2,
    abc: 'e2d2c2|d4c2|B2A2B2|c4z2|e2f2e2|d4c2|B2c2^G2|A6', raisedSeventh: true,
    chords: [1, 4, 5, 1, 1, 4, 5, 1],
    bpm: 78, groove: null, band: ['upright', 'nylon', 'choir'], backing: 'drone',
    genre: 'A centuries-old lament looking back across the sea toward a lost homeland.',
    story: 'Preserved since the 15th century by Arbëreshë communities, it is one of the oldest songs in the Albanian repertoire.',
  },
  {
    id: 'moj-dilbere', title: 'Moj dilbere', iso: 'BA', region: 'Bosnia', at: [43.86, 18.41],
    tradition: 'Sevdalinka traditional', meter: '4/4', beats: 4, tonic: 2, mode: 'minor', fifths: -1, unitsPerBeat: 2,
    abc: 'd2e2f2e2|d4A2z2|B2A2G2F2|E4z2A2|d2e2f2g2|f4e2d2|c2B2A2^c2|d8', raisedSeventh: true,
    chords: [1, 1, 4, 5, 1, 4, 5, 1],
    bpm: 84, groove: null, band: ['upright', 'nylon', 'accordion'], backing: 'drone',
    genre: 'A longing urban ballad built on ornamental minor phrasing.',
    story: 'A classic sevdalinka blending Slavic lyricism with Ottoman-era melodic turns.',
  },
  {
    id: 'oj-svijetla', title: 'Oj, svijetla majska zoro', iso: 'ME', region: 'Montenegro', at: [42.44, 19.26],
    tradition: '19th-century folk song', meter: '4/4', beats: 4, tonic: 7, mode: 'major', fifths: 1, unitsPerBeat: 2,
    abc: 'G2B2d2d2|c4B2A2|B2c2d2e2|d4z2B2|G2B2d2e2|c4B2A2|G2B2A2F2|G8',
    chords: [1, 4, 1, 5, 1, 4, 5, 1],
    bpm: 88, groove: null, band: ['upright', 'organ', 'choir'],
    genre: 'A stately dawn song praising rugged mountains and a bright May morning.',
    story: 'Recorded in the 19th century as a folk song celebrating the dramatic mountain landscape above the Adriatic.',
  },
  {
    id: 'amar-shonar-bangla', title: 'Amar Shonar Bangla', iso: 'BD', region: 'Bengal', at: [23.81, 90.41],
    tradition: 'Rabindranath Tagore (1861–1941)', meter: '4/4', beats: 4, tonic: 0, mode: 'major', fifths: 0, unitsPerBeat: 2,
    abc: 'C2E2G2G2|A2G2E2C2|D2E2G2A2|G4z2E2|c2B2A2G2|A2G2F2E2|D2E2F2D2|C8',
    chords: [1, 1, 4, 5, 1, 4, 5, 1],
    bpm: 92, groove: null, band: ['upright', 'nylon', 'flute'], backing: 'drone',
    genre: 'A lyrical 1905 song praising golden fields and river breezes.',
    story: 'Written by Rabindranath Tagore in 1905 to a traditional Baul folk tune from the Bengal delta.',
  },
  {
    id: 'danno-budunge', title: 'Danno Budunge', iso: 'LK', region: 'Sri Lanka', at: [7.29, 80.63],
    tradition: 'John de Silva (1857–1922)', meter: '4/4', beats: 4, tonic: 2, mode: 'minor', fifths: -1, unitsPerBeat: 2,
    abc: 'd2c2B2A2|d4e2f2|e2d2c2B2|A4z2A2|d2f2e2d2|c2B2A4|B2A2G2^c2|d8', raisedSeventh: true,
    chords: [1, 1, 4, 5, 1, 4, 5, 1],
    bpm: 84, groove: null, band: ['upright', 'nylon', 'flute'], backing: 'drone',
    genre: 'A serene 1903 theatrical hymn describing an ancient sacred city.',
    story: 'Composed for the stage in 1903 by playwright John de Silva, it evokes the ruins and lakes of Anuradhapura.',
  },
  {
    id: 'damadam-mast-qalandar', title: 'Damadam Mast Qalandar', iso: 'PK', region: 'Sindh', at: [26.42, 67.86],
    tradition: 'Traditional Sufi folk song', meter: '4/4', beats: 4, tonic: 9, mode: 'minor', fifths: 0, unitsPerBeat: 2,
    abc: 'A2c2e2e2|f2e2d2c2|B2c2d2B2|A4z2E2|A2c2e2g2|f2e2d2c2|B2c2B2^G2|A8', raisedSeventh: true,
    chords: [1, 4, 5, 1, 1, 4, 5, 1],
    bpm: 112, groove: 'soft', band: ['upright', 'nylon', 'dulcimer'], backing: 'drone',
    genre: 'An ecstatic devotional folk chant built on driving repetition.',
    story: 'Honoring the 13th-century Sufi saint Lal Shahbaz Qalandar, this tune is sung across shrines in Sindh and Punjab.',
  },
  {
    id: 'ulemjiin-chanar', title: 'Ulemjiin Chanar', iso: 'MN', region: 'Steppe', at: [47.92, 106.92],
    tradition: 'Danzanravjaa (1803–1856)', meter: '3/4', beats: 3, tonic: 0, mode: 'major', fifths: 0, unitsPerBeat: 2,
    abc: 'G2A2c2|d4c2|A2G2E2|G4z2|c2d2e2|d4c2|A2G2E2|C6',
    chords: [1, 4, 1, 5, 1, 4, 5, 1],
    bpm: 84, groove: null, band: ['upright', 'nylon', 'flute'], backing: 'drone',
    genre: 'A serene five-note praise song from the wide grasslands.',
    story: 'Written by the 19th-century poet and monk Danzanravjaa, its soaring pentatonic contour is cherished across the steppe.',
  },
  {
    id: 'tanovar', title: 'Tanovar', iso: 'UZ', region: 'Fergana', at: [40.38, 71.78],
    tradition: 'Central Asian traditional', meter: '6/8', beats: 2, tonic: 2, mode: 'minor', fifths: -1, unitsPerBeat: 3,
    abc: 'd2fe2d|^c2dA3|B2AG2F|E3A3|d2ef2e|d2^cd2e|f2ed2^c|d6', raisedSeventh: true,
    chords: [1, 1, 4, 5, 1, 4, 5, 1],
    bpm: 76, groove: null, band: ['upright', 'nylon', 'dulcimer'], backing: 'drone',
    genre: 'A graceful, introspective dance-song shaped by Silk Road phrasing.',
    story: 'Originating in the Fergana Valley, Tanovar exists in dozens of classical vocal and instrumental versions.',
  },
  {
    id: 'mash-botoi', title: 'Mash Botoi', iso: 'KG', region: 'Tien Shan', at: [42.87, 74.59],
    tradition: 'Traditional komuz melody', meter: '2/4', beats: 2, tonic: 9, mode: 'minor', fifths: 0, unitsPerBeat: 2,
    abc: 'A2ce|d2cB|A2ce|B4|e2dc|B2AG|A2B^G|A4', raisedSeventh: true,
    chords: [1, 4, 1, 5, 1, 4, 5, 1],
    bpm: 118, groove: 'soft', band: ['upright', 'nylon', 'dulcimer'], backing: 'drone',
    genre: 'A brisk plucked-string showpiece from high mountain pastures.',
    story: 'Traditionally played on the three-stringed komuz, featuring crisp rhythmic turns and playful improvisation.',
  },
  {
    id: 'afindrafindrao', title: 'Afindrafindrao', iso: 'MG', region: 'Highlands', at: [-18.88, 47.51],
    tradition: '19th-century traditional dance', meter: '4/4', beats: 4, tonic: 5, mode: 'major', fifths: -1, unitsPerBeat: 2,
    abc: 'F2A2c2c2|d2c2A2F2|G2B2d2B2|c4z2A2|F2A2c2d2|c2A2G2F2|A2G2F2E2|F8',
    chords: [1, 4, 4, 5, 1, 4, 5, 1],
    bpm: 116, groove: 'soft', band: ['upright', 'nylon', 'accordion'],
    genre: 'A joyful line-dance melody traditionally sung to open celebrations.',
    story: 'Born in the 19th century, this bright couple dance invites everyone on the floor to begin the party.',
  },
  {
    id: 'la-paloma', title: 'La Paloma', iso: 'CU', region: 'Havana', at: [23.11, -82.37],
    tradition: 'Sebastián Iradier (1809–1865)', meter: '2/4', beats: 2, tonic: 7, mode: 'major', fifths: 1, unitsPerBeat: 2,
    abc: 'G2Bd|c2BA|G2Bd|A4|d2Bd|e2dc|B2AF|G4',
    chords: [1, 4, 1, 5, 1, 4, 5, 1],
    bpm: 96, groove: 'habanera', band: ['upright', 'nylon', 'guitar'],
    genre: 'A swaying habanera about a white dove carrying a sailor’s farewell.',
    story: 'Composed around 1861 after a visit to Havana, it became one of the first truly global pop melodies.',
  },
  {
    id: 'bunde-tolimense', title: 'Bunde Tolimense', iso: 'CO', region: 'Tolima', at: [4.44, -75.23],
    tradition: 'Alberto Castilla (1878–1937)', meter: '2/4', beats: 2, tonic: 2, mode: 'major', fifths: 2, unitsPerBeat: 2,
    abc: 'D2FA|d2AF|G2EG|F4|A2FA|d2BA|G2FE|D4',
    chords: [1, 1, 5, 1, 1, 4, 5, 1],
    bpm: 112, groove: 'baiao', band: ['upright', 'nylon', 'guitar'],
    genre: 'A sparkling Andean-valley instrumental piece published in 1914.',
    story: 'Written by Alberto Castilla, this bright melody helped define the traditional acoustic string sound of central Tolima.',
  },
  {
    id: 'punto-guanacasteco', title: 'Punto Guanacasteco', iso: 'CR', region: 'Guanacaste', at: [10.63, -85.44],
    tradition: '19th-century folk dance', meter: '6/8', beats: 2, tonic: 0, mode: 'major', fifths: 0, unitsPerBeat: 3,
    abc: 'G2EG2E|A2FA2F|G2EG2E|D3G3|c2Ac2A|G2EG2E|F2ED2B,|C6',
    chords: [1, 4, 1, 5, 4, 1, 5, 1],
    bpm: 120, groove: 'jig', band: ['upright', 'nylon', 'guitar'],
    genre: 'A lively marimba-style courtship dance in rolling sixes.',
    story: 'Known for dancers pausing to shout playful rhyming verses, it is the signature folk dance of Guanacaste.',
  },
  {
    id: 'kalamatianos', title: 'Kalamatianos', iso: 'GR', region: 'Peloponnese', at: [37.04, 22.11],
    tradition: 'Greek traditional', meter: '7/8', beats: 7, tonic: 2, mode: 'minor', fifths: -1, unitsPerBeat: 1,
    abc: 'd3e2f2|g3f2e2|d3c2B2|A4z3|d3e2f2|f2ed2c2|B3A2^c2|d7', raisedSeventh: true,
    chords: [1, 4, 6, 5, 1, 4, 5, 1],
    bpm: 168, groove: 'lesnoto', band: ['upright', 'nylon', 'clarinet'],
    genre: 'A celebratory circle dance swaying in a brisk 3+2+2 meter.',
    story: 'Danced at weddings and village festivals across the Peloponnese, its unmistakable 7/8 step leads the line in a wide arc.',
  },
  {
    id: 'runonlaulu', title: 'Runonlaulu', iso: 'FI', region: 'Karelia', at: [62.6, 29.76],
    tradition: 'Traditional rune-singing meter', meter: '5/4', beats: 5, tonic: 9, mode: 'minor', fifths: 0, unitsPerBeat: 1,
    abc: 'A2Bc2|B2AG2|A2Bc2|e2dc2|d2cB2|A2B^G2|A2Bc2|A5', raisedSeventh: true,
    chords: [1, 7, 1, 4, 7, 5, 1, 1],
    bpm: 112, groove: null, band: ['upright', 'nylon', 'dulcimer'], backing: 'drone',
    genre: 'An ancient storytelling chant swaying in five-beat lines.',
    story: 'Rooted in the Kalevala oral tradition, singers chant five-beat verses accompanied by a plucked kantele.',
  },
  {
    id: 'la-bamba', title: 'La Bamba', iso: 'MX', region: 'Veracruz', at: [19.17, -96.13],
    tradition: 'Son jarocho traditional', meter: '4/4', beats: 4, tonic: 0, mode: 'major', fifths: 0, unitsPerBeat: 2,
    abc: 'C2E2G2G2|F2A2G4|F2E2D2C2|D2E2G4|C2E2G2c2|A2F2G4|F2E2D2D2|C8',
    chords: [1, 4, 5, 4, 1, 4, 5, 1],
    bpm: 124, groove: 'baiao', band: ['upright', 'nylon', 'guitar'],
    genre: 'An energetic wedding dance built on a repeating three-chord loop.',
    story: 'A classic son jarocho from Veracruz, traditionally played on small plucked guitars while dancers tie a red ribbon with their feet.',
  },
  {
    id: 'shenandoah', title: 'Shenandoah', iso: 'US', region: 'Virginia', at: [38.5, -78.4],
    tradition: '19th-century traditional', meter: '4/4', beats: 4, tonic: 5, mode: 'major', fifths: -1, unitsPerBeat: 2,
    abc: 'C2F2G2A2|c4A2G2|F2G2A2F2|G4z2C2|F2G2A2c2|d4c2A2|G2F2E2G2|F8',
    chords: [1, 1, 4, 5, 1, 4, 5, 1],
    bpm: 72, groove: null, band: ['upright', 'nylon', 'choir'],
    genre: 'A sweeping folk ballad about longing for a distant river valley.',
    story: 'Once sung by riverboatmen and sailors as a slow capstan shanty in the 19th century.',
  },
  {
    id: 'wayfaring-stranger', title: 'Wayfaring Stranger', iso: 'US', region: 'Appalachia', at: [36.5, -82.2],
    tradition: '19th-century folk hymn', meter: '4/4', beats: 4, tonic: 9, mode: 'minor', fifths: 0, unitsPerBeat: 2,
    abc: 'E2A2B2c2|A4E4|A2c2d2e2|B4z2E2|A2c2e2d2|c2B2A4|E2G2A2^G2|A8', raisedSeventh: true,
    chords: [1, 1, 4, 5, 1, 4, 5, 1],
    bpm: 78, groove: null, band: ['upright', 'steel', 'guitar'],
    genre: 'A somber folk hymn about traveling onward through a troubled world.',
    story: 'First published in shape-note hymnals in the early 1800s, this minor ballad became an Appalachian standard.',
  },
]

export interface AtlasTrack extends TrackManifestItem {
  tune: Tune
  groove: Groove | null
  band: Band
  backing: Backing
  chords?: readonly number[]
  raisedSeventh?: boolean
  genre: string
  story: string
}

const SCALES: Record<KeyMode, readonly number[]> = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] }
const printed = new Map((tuneData as unknown as Tune[]).map((t) => [t.id, t]))

/** Article title and address from an entry's `checked` field. */
function article(checked: string) {
  const [, lang = 'en', title = checked] = /^([a-z]{2}):(.+)$/.exec(checked) ?? []
  return { title, url: `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title.replaceAll(' ', '_'))}` }
}

function makeTrack(e: Entry): AtlasTrack {
  const source = e.abc ? undefined : printed.get(e.id)
  if (!e.abc && !source) throw new Error(`Atlas entry "${e.id}" has no melody`)
  const tune: Tune = source ?? {
    id: e.id, title: e.title, book: '', year: 0, originCountryIso: e.iso, regionLabel: e.region, kind: '',
    transcriber: '', meter: e.meter, beatsPerBar: e.beats, keyTonic: e.tonic, mode: e.mode,
    notes: parseAbc(e.abc, { fifths: e.fifths, unitsPerBeat: e.unitsPerBeat, beatsPerBar: e.beats }),
  }
  const pitches = tune.notes.flatMap(([midi]) => (midi === null ? [] : [midi]))
  const [bass, harmony, melody] = e.band
  const backing = e.backing ?? 'comp'
  return {
    id: `atlas-${e.id}`,
    title: e.title,
    composerOrTradition: e.tradition,
    originCountryIso: e.iso,
    regionLabel: e.region,
    lat: e.at[0],
    lng: e.at[1],
    genreTags: ['folk'],
    keyTonic: tune.keyTonic,
    mode: tune.mode,
    bpm: e.bpm,
    meter: e.meter,
    difficultyScore: computeDifficulty({
      noteRangeSemitones: Math.max(...pitches) - Math.min(...pitches),
      chromaticism: pitches.filter((p) => !SCALES[tune.mode].includes(mod(p - tune.keyTonic, 12))).length / pitches.length,
      onsetsPerBeat: pitches.length / (barCount(tune) * tune.beatsPerBar),
      bpm: e.bpm,
    }),
    stemChannels: {
      ...(e.groove && { drums: [STEM_CHANNEL.drums] }),
      ...(backing !== 'none' && { bass: [STEM_CHANNEL.bass], harmony: [STEM_CHANNEL.harmony] }),
      melody: [STEM_CHANNEL.melody],
    },
    license: 'PD',
    attribution: source
      ? `Melody: ${source.book} (${source.year}), public domain${source.transcriber && `, transcribed by ${source.transcriber}`}, via the music21 corpus.`
      : e.credit ?? (e.checked
        ? `Public domain melody, written down for Toneling and checked against the score in Wikipedia’s article “${article(e.checked).title}”.`
        : 'Public domain melody, written down for Toneling.'),
    sourceUrl:
      source || e.credit ? 'https://www.music21.org/'
      : e.checked ? article(e.checked).url
      : 'https://github.com/MrJanHorak/toneling',
    tune,
    groove: e.groove && BEATS[e.groove],
    band: { bass, harmony, melody },
    backing,
    chords: e.chords,
    raisedSeventh: e.raisedSeventh,
    genre: e.genre,
    story: e.story,
  }
}

/** Every tune the map can ask about. Checked by atlas.test.ts. */
export const ATLAS: readonly AtlasTrack[] = ENTRIES.map(makeTrack)

/** Plucked leads fade fast, so everyone else steps back for them. */
const PLUCKED = new Set<Melody>(['dulcimer', 'guitar', 'banjo'])

export function atlasScore({ tune, groove, bpm, band, backing, chords, raisedSeventh }: AtlasTrack): Score {
  const score = arrange(tune, groove, bpm, band, { backing, chords, raisedSeventh })
  if (!PLUCKED.has(band.melody)) return score
  const events = score.events.map((e) => ({
    ...e,
    velocity: e.voice === 'melody' ? Math.min(1, (e.velocity ?? 0.7) * 1.25) : (e.velocity ?? 0.7) * 0.65,
  }))
  return { ...score, events }
}
