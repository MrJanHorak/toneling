import type { Tune } from './arrange'

const LETTERS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
const SHARPS = 'FCGDAEB'
const TICKS = 192

/**
 * Reads the small part of ABC notation the atlas tunes need: notes, rests, lengths, `>` pairs,
 * `^`/`=`/`_` for one note, and bar lines. Every bar is checked, so a typo can't shift the tune.
 * `fifths` is the key signature (positive = sharps), `unitsPerBeat` how many plain letters fill
 * a beat.
 */
export function parseAbc(
  abc: string,
  { fifths, unitsPerBeat, beatsPerBar }: { fifths: number; unitsPerBeat: number; beatsPerBar: number },
): Tune['notes'] {
  const signature: Record<string, number> = {}
  for (let i = 0; i < Math.abs(fifths); i++) {
    if (fifths > 0) signature[SHARPS[i]!] = 1
    else signature[SHARPS[6 - i]!] = -1
  }
  const notes: [number | null, number][] = []
  abc.split('|').forEach((bar, index) => {
    const parsed: { midi: number | null; units: number }[] = []
    let dotted = false
    const rest = bar.replace(
      /([\^=_]?)([A-Ga-gz])([,']*)(\d*)(\/2)?(>?)/g,
      (_, accidental: string, letter: string, octave: string, count: string, half: string, pair: string) => {
        const upper = letter.toUpperCase()
        const shift = accidental ? { '^': 1, '=': 0, _: -1 }[accidental]! : (signature[upper] ?? 0)
        const octaves = (letter === upper ? 0 : 1) + octave.split("'").length - octave.split(',').length
        const midi = letter === 'z' ? null : 60 + LETTERS[upper]! + shift + 12 * octaves
        let units = Number(count || 1) * (half ? 0.5 : 1)
        if (dotted) units *= 0.5
        dotted = pair === '>'
        if (dotted) units *= 1.5
        parsed.push({ midi, units })
        return ''
      },
    )
    const total = parsed.reduce((sum, n) => sum + n.units, 0)
    if (rest.trim() || dotted || total !== unitsPerBeat * beatsPerBar) {
      throw new Error(`Bar ${index + 1} ("${bar}") is ${total} units long, or has unknown signs`)
    }
    for (const { midi, units } of parsed) notes.push([midi, (units * TICKS) / unitsPerBeat])
  })
  return notes
}
