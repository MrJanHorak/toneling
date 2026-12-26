import { describe, expect, it } from 'vitest'
import {
  attemptPoints,
  roundTotal,
  scoreBpm,
  scoreContour,
  scoreGeoDistance,
  scoreKey,
  scoreRhythmTaps,
  scoreSequence,
  tapWindows,
} from './scoring'

const C = 0, Db = 1, D = 2, Eb = 3, F = 5, Fs = 6, G = 7, A = 9, B = 11

describe('scoreKey', () => {
  it('gives full marks to the exact key', () => {
    for (let t = 0; t < 12; t++) {
      expect(scoreKey(t, 'major', t, 'major')).toEqual({ points: 1000, steps: 0 })
      expect(scoreKey(t, 'minor', t, 'minor')).toEqual({ points: 1000, steps: 0 })
    }
  })

  it('decays with circle-of-fifths distance', () => {
    const table: [number, number, number][] = [
      [G, 1, 638], [D, 2, 407], [A, 3, 259], [Eb, 3, 259], [4, 4, 165], [B, 5, 105], [Fs, 6, 67],
    ]
    for (const [guess, steps, points] of table) {
      expect(scoreKey(guess, 'major', C, 'major')).toEqual({ points, steps })
    }
  })

  it('wraps around the circle and is symmetric', () => {
    expect(scoreKey(F, 'major', C, 'major').steps).toBe(1)
    expect(scoreKey(Db, 'major', Fs, 'major').steps).toBe(1)
    expect(scoreKey(B, 'major', Db, 'major').steps).toBe(2)
    for (let a = 0; a < 12; a++) {
      for (let b = 0; b < 12; b++) {
        const s = scoreKey(a, 'major', b, 'major').steps
        expect(s).toBe(scoreKey(b, 'major', a, 'major').steps)
        expect(s).toBeLessThanOrEqual(6)
      }
    }
  })

  it('awards 850, not a full score, for the relative key in both directions', () => {
    const expected = { points: 850, steps: 0, badge: 'Relative Key!' }
    expect(scoreKey(A, 'minor', C, 'major')).toEqual(expected)
    expect(scoreKey(C, 'major', A, 'minor')).toEqual(expected)
    expect(scoreKey(Eb, 'minor', Fs, 'major')).toEqual(expected)
  })

  it('awards 650 for the parallel key', () => {
    const expected = { points: 650, steps: 3, badge: 'Right Tonic, Wrong Mode!' }
    expect(scoreKey(C, 'minor', C, 'major')).toEqual(expected)
    expect(scoreKey(C, 'major', C, 'minor')).toEqual(expected)
  })

  it('compares signatures when the modes differ', () => {
    // E minor has G major's signature: one fifth from C major.
    expect(scoreKey(4, 'minor', C, 'major')).toEqual({ points: 638, steps: 1 })
  })
})

describe('scoreBpm', () => {
  it('follows the exponential error curve', () => {
    const table: [number, number][] = [
      [120, 1000], [118, 920], [122, 920], [115, 812], [110, 659], [100, 435], [90, 287], [80, 189],
    ]
    for (const [guess, points] of table) expect(scoreBpm(guess, 120)).toEqual({ points })
  })

  it('rewards exact half-time and double-time on a 120 BPM track', () => {
    const expected = { points: 750, badge: 'Half/Double-Time Pulse!' }
    expect(scoreBpm(60, 120)).toEqual(expected)
    expect(scoreBpm(240, 120)).toEqual(expected)
  })

  it('tapers near half-time and stops outside the octave tolerance', () => {
    const near = scoreBpm(62, 120)
    expect(near.badge).toBe('Half/Double-Time Pulse!')
    expect(near.points).toBe(635)
    expect(scoreBpm(67, 120).badge).toBeUndefined()
  })

  it('guards against non-positive and non-finite input', () => {
    for (const bad of [0, -10, NaN, Infinity]) {
      expect(scoreBpm(bad, 120).points).toBe(0)
      expect(scoreBpm(120, bad).points).toBe(0)
    }
  })
})

describe('scoreRhythmTaps', () => {
  const quarters = [0, 500, 1000, 1500]

  it('caps windows for sixteenths at 120 BPM (125 ms apart)', () => {
    const w = tapWindows(125)
    expect(w.perfect).toBeCloseTo(25, 10)
    expect(w.good).toBeCloseTo(43.75, 10)
    expect(w.miss).toBeCloseTo(56.25, 10)
  })

  it('uses the full windows for wide spacing', () => {
    expect(tapWindows(500)).toEqual({ perfect: 45, good: 90, miss: 125 })
  })

  it('grades each window edge', () => {
    const grade = (delta: number) => scoreRhythmTaps([1000], [1000 + delta], 0, 125).taps[0]!.grade
    expect(grade(25)).toBe('perfect')
    expect(grade(-25)).toBe('perfect')
    expect(grade(25.5)).toBe('good')
    expect(grade(43.7)).toBe('good')
    expect(grade(44)).toBe('loose')
    expect(grade(56.2)).toBe('loose')
    expect(grade(57)).toBe('miss')
  })

  it('subtracts the latency offset and reports signed deltas', () => {
    const r = scoreRhythmTaps(quarters, [80, 570, 1090, 1580], 80, 500)
    expect(r.points).toBe(1000)
    expect(r.taps.map((t) => t.deltaMs)).toEqual([0, -10, 10, 0])
  })

  it('never uses one tap for two targets', () => {
    const r = scoreRhythmTaps([0, 125], [60], 0, 1000)
    expect(r.taps.map((t) => t.grade)).toEqual(['good', 'miss'])
    expect(r.taps.filter((t) => t.tapMs !== null)).toHaveLength(1)
  })

  it('pairs the closest tap first and counts the other as extra', () => {
    const r = scoreRhythmTaps([0], [40, 5], 0, 500)
    expect(r.taps[0]!.deltaMs).toBe(5)
    expect(r.extraTapsMs).toEqual([40])
    expect(r.points).toBe(500)
  })

  it('makes mashing worse than playing cleanly', () => {
    const mash = Array.from({ length: 33 }, (_, i) => i * 50)
    expect(scoreRhythmTaps(quarters, mash, 0, 500).points).toBeLessThan(200)
    expect(scoreRhythmTaps(quarters, [...quarters, 750], 0, 500).points).toBe(800)
  })

  it('handles silence', () => {
    expect(scoreRhythmTaps(quarters, [], 0, 500).points).toBe(0)
    expect(scoreRhythmTaps([], [], 0, 500).points).toBe(0)
  })
})

describe('scoreSequence', () => {
  it('gives 1000 for a perfect answer', () => {
    expect(scoreSequence([1, 3, 5, 3], [1, 3, 5, 3]).points).toBe(1000)
  })

  it('layers contour, endpoints and exact credit', () => {
    // Right shape and first note, wrong last note, half the notes exact.
    const r = scoreSequence([1, 2, 5, 4], [1, 3, 5, 3])
    expect(r.parts).toEqual({ contour: 300, endpoints: 100, exact: 250 })
    expect(r.points).toBe(650)
    expect(r.noteCorrect).toEqual([true, false, true, false])
  })

  it('credits pure shape when every note is wrong', () => {
    expect(scoreSequence([2, 4, 6], [1, 3, 5]).points).toBe(300)
  })

  it('treats repeated notes as their own direction', () => {
    expect(scoreSequence([1, 2, 1], [1, 1, 1]).parts.contour).toBe(0)
    expect(scoreSequence([5, 5, 5], [1, 1, 1]).parts.contour).toBe(300)
  })

  it('keeps octaves apart', () => {
    expect(scoreSequence([5, 1], [5, 8]).parts.contour).toBe(0)
  })

  it('does not reward missing or surplus notes', () => {
    expect(scoreSequence([], [1, 2, 3]).points).toBe(0)
    expect(scoreSequence([1, 2], [1, 2, 3]).points).toBeLessThan(700)
    expect(scoreSequence([1, 2, 3, 4], [1, 2, 3]).points).toBeLessThan(1000)
    expect(scoreSequence([4], [4]).points).toBe(1000)
  })
})

describe('scoreContour', () => {
  it('scores the share of matching arrows', () => {
    expect(scoreContour([1, -1, 0], [1, 1, 0])).toEqual({ points: 667, correct: [true, false, true] })
  })
})

describe('scoreGeoDistance', () => {
  it('snaps to full marks within 25 km, then decays', () => {
    expect(scoreGeoDistance(0).points).toBe(1000)
    expect(scoreGeoDistance(25).points).toBe(1000)
    expect(scoreGeoDistance(25.1).points).toBe(983)
    expect(scoreGeoDistance(1000).points).toBe(512)
    expect(scoreGeoDistance(5000).points).toBe(35)
    expect(scoreGeoDistance(20000).points).toBe(0)
  })

  it('rejects invalid distances', () => {
    expect(scoreGeoDistance(NaN).points).toBe(0)
    expect(scoreGeoDistance(-1).points).toBe(0)
  })
})

describe('round totals', () => {
  it('scales any mix of skills to 5000 and equals the sum of all five', () => {
    expect(roundTotal([1000])).toBe(5000)
    expect(roundTotal([800, 600])).toBe(3500)
    expect(roundTotal([1000, 900, 800, 700, 600])).toBe(4000)
    expect(roundTotal([])).toBe(0)
  })

  it('takes 10% off per extra attempt', () => {
    expect([0, 1, 2].map((a) => attemptPoints(1000, a))).toEqual([1000, 900, 800])
  })
})
