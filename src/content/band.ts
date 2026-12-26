import type { StemId } from '../types/track'

/** The SoundFont's MIDI channel per stem. 9 is General MIDI's drum channel. */
export const STEM_CHANNEL: Record<StemId, number> = { bass: 0, harmony: 1, melody: 2, drums: 9 }

/** Order in which Stem Unmask reveals a track. */
export const STEMS: readonly StemId[] = ['drums', 'bass', 'harmony', 'melody']

/** GM programs contained in src/assets/band.sf3 (see scripts/trim_soundfont.mjs). */
export const INSTRUMENTS = {
  piano: { stem: 'harmony', program: 0, name: 'Piano' },
  rhodes: { stem: 'harmony', program: 4, name: 'Electric piano' },
  organ: { stem: 'harmony', program: 20, name: 'Reed organ' },
  nylon: { stem: 'harmony', program: 24, name: 'Nylon guitar' },
  steel: { stem: 'harmony', program: 25, name: 'Steel guitar' },
  upright: { stem: 'bass', program: 32, name: 'Upright bass' },
  electric: { stem: 'bass', program: 33, name: 'Electric bass' },
  fretless: { stem: 'bass', program: 35, name: 'Fretless bass' },
  accordion: { stem: 'melody', program: 21, name: 'Accordion' },
  harmonica: { stem: 'melody', program: 22, name: 'Harmonica' },
  clarinet: { stem: 'melody', program: 71, name: 'Clarinet' },
  flute: { stem: 'melody', program: 73, name: 'Flute' },
  banjo: { stem: 'melody', program: 105, name: 'Banjo' },
  fiddle: { stem: 'melody', program: 110, name: 'Fiddle' },
} as const

/** Kick, rim, snare, hi-hats, ride and ride bell: every note the drum loops use. */
export const DRUM_NOTES = [36, 37, 38, 42, 44, 46, 51, 53] as const

export type Harmony = 'piano' | 'rhodes' | 'organ' | 'nylon' | 'steel'
export type Bass = 'upright' | 'electric' | 'fretless'
export type Melody = 'accordion' | 'harmonica' | 'clarinet' | 'flute' | 'banjo' | 'fiddle'

/** Who plays each pitched stem. Drums always use the standard kit. */
export interface Band {
  bass: Bass
  harmony: Harmony
  melody: Melody
}
