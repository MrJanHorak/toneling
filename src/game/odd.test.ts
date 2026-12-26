import { describe, expect, it } from 'vitest'
import { oddScore } from '../audio/scores'
import { ODD_CLIPS, makeOddPrompt } from './odd'
import type { OddKind } from './odd'

const KINDS: OddKind[] = ['sound', 'chord', 'rhythm', 'tune']
const seeds = Array.from({ length: 200 }, (_, i) => `o${i}`)

/** What is left of a clip once the thing that may vary between matching clips is taken away. */
function essence(p: ReturnType<typeof makeOddPrompt>, i: number): string {
  const { events, band } = oddScore(p, i)
  const notes = events.filter((e) => e.voice !== 'click' && e.voice !== 'bass')
  const lowest = p.kind === 'sound' ? 0 : p.kind === 'tune' ? notes.at(-1)!.midi[0]! : Math.min(...notes.flatMap((e) => e.midi))
  return JSON.stringify([band?.melody, notes.map((e) => [e.beat, e.midi.map((m) => m - lowest)])])
}

describe('Odd-Sound-Out', () => {
  it.each(KINDS)('%s: four clips match and exactly the odd one differs', (kind) => {
    const places = new Set<number>()
    for (const seed of seeds) {
      const p = makeOddPrompt(seed, kind)
      places.add(p.odd)
      expect(p.clips).toHaveLength(ODD_CLIPS)
      const all = p.clips.map((_, i) => essence(p, i))
      const others = all.filter((_, i) => i !== p.odd)
      expect(new Set(others).size, `${seed} ${kind}`).toBe(1)
      expect(others).not.toContain(all[p.odd])
      expect(p.why).toContain(`Number ${p.odd + 1} `)
      // Hints help to hear it, but never give the number away.
      for (const h of p.hints) expect(h).not.toMatch(/number \d/i)
    }
    expect(places.size).toBe(ODD_CLIPS)
    expect(makeOddPrompt('same', kind)).toEqual(makeOddPrompt('same', kind))
  })

  it('keeps every clip in a comfortable range', () => {
    for (const kind of KINDS) for (const seed of seeds) {
      const p = makeOddPrompt(seed, kind)
      for (let i = 0; i < ODD_CLIPS; i++) {
        for (const e of oddScore(p, i).events) for (const m of e.midi) {
          expect(m).toBeGreaterThanOrEqual(38)
          expect(m).toBeLessThanOrEqual(88)
        }
      }
    }
  })
})
