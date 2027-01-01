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
  meter: '2/4' | '3/4' | '4/4' | '6/8' | '9/8'
  /** Felt beats per bar. Fast 4/4 is felt in two. */
  beats: 2 | 3 | 4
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
