import { METER, syllable } from '../game/rhythm'
import type { RhythmPattern, SyllableSystem } from '../game/rhythm'
import type { RhythmScore, TapGrade } from '../game/scoring'

const GRADE: Record<TapGrade, { label: string; bar: string; dot: string; text: string }> = {
  perfect: { label: 'On time', bar: 'bg-good', dot: 'bg-good', text: 'text-good' },
  good: { label: 'Close', bar: 'bg-close', dot: 'bg-close', text: 'text-close' },
  loose: { label: 'Loose', bar: 'bg-off', dot: 'bg-off', text: 'text-off' },
  miss: { label: 'Missed', bar: 'bg-cream/40', dot: '', text: 'text-muted' },
}

const describeDelta = (ms: number) => {
  const n = Math.round(ms)
  return n === 0 ? '0 ms' : `${Math.abs(n)} ms ${n < 0 ? 'early' : 'late'}`
}

/**
 * One lane per bar. Bars standing on the line are the written notes, dots below are the
 * player's taps at their true offset, so early and late can be seen as distance.
 */
export function HitTimeline({ pattern, bpm, score, syllables }: {
  pattern: RhythmPattern
  bpm: number
  score: RhythmScore
  syllables: SyllableSystem
}) {
  const { beatsPerBar, slotsPerBeat } = METER[pattern.feel]
  const beatMs = 60_000 / bpm
  const barMs = beatsPerBar * beatMs
  // Room at the edges for early first taps and late last ones.
  const pad = beatMs * 0.35
  const left = (ms: number, bar: number) => `${((ms - bar * barMs + pad) / (barMs + pad * 2)) * 100}%`

  const notes = pattern.cells
    .flatMap((cell, beat) => cell.map((slot) => ({ beat, slot })))
    .map((n, i) => ({ ...n, result: score.taps[i]!, name: syllable(syllables, pattern.feel, n.beat, n.slot) }))
  const lastBar = pattern.bars - 1
  const barOfExtra = (ms: number) => Math.min(lastBar, Math.max(0, Math.floor(ms / barMs)))

  return (
    <div className="flex flex-col gap-4 rounded-2xl bg-panel p-4 sm:p-5">
      <div aria-hidden="true" className="flex flex-col gap-4">
        {Array.from({ length: pattern.bars }, (_, bar) => (
          <div key={bar} className="relative h-28">
            {Array.from({ length: beatsPerBar * slotsPerBeat + 1 }, (_, slot) => (
              <span
                key={slot}
                className={`absolute top-8 bottom-8 w-px ${slot % slotsPerBeat === 0 ? 'bg-line' : 'bg-raised'}`}
                style={{ left: left(bar * barMs + (slot * beatMs) / slotsPerBeat, bar) }}
              />
            ))}
            <span className="absolute inset-x-0 top-20 h-px bg-line" />
            {notes.filter((n) => Math.floor(n.beat / beatsPerBar) === bar).map((n) => (
              <span key={n.result.targetMs}>
                <span
                  className="absolute top-1 -translate-x-1/2 text-base font-bold"
                  style={{ left: left(n.result.targetMs, bar) }}
                >
                  {n.name}
                </span>
                <span
                  className={`absolute top-9 h-11 w-1.5 -translate-x-1/2 rounded-t ${GRADE[n.result.grade].bar}`}
                  style={{ left: left(n.result.targetMs, bar) }}
                />
                {n.result.tapMs !== null && (
                  <span
                    className={`absolute top-[5.500rem] size-3 -translate-x-1/2 rounded-full ${GRADE[n.result.grade].dot}`}
                    style={{ left: left(n.result.tapMs, bar) }}
                  />
                )}
              </span>
            ))}
            {score.extraTapsMs.filter((ms) => barOfExtra(ms) === bar).map((ms) => (
              <span
                key={ms}
                className="absolute top-[5.250rem] -translate-x-1/2 text-base leading-none font-bold text-muted"
                style={{ left: left(ms, bar) }}
              >
                ×
              </span>
            ))}
          </div>
        ))}
      </div>

      <ol className="grid grid-cols-[repeat(auto-fill,minmax(6.500rem,1fr))] gap-x-3 gap-y-2 text-sm">
        {notes.map((n, i) => (
          <li key={n.result.targetMs}>
            <span className="font-bold">{n.name || `Note ${i + 1}`}</span>{' '}
            <span className={`block ${GRADE[n.result.grade].text}`}>
              {n.result.deltaMs === null ? 'missed' : describeDelta(n.result.deltaMs)}
            </span>
          </li>
        ))}
      </ol>

      <p className="text-sm text-muted">
        Bars are the pattern, dots are your taps.{' '}
        {score.extraTapsMs.length > 0 &&
          `× marks ${score.extraTapsMs.length === 1 ? 'an extra tap' : `${score.extraTapsMs.length} extra taps`}. `}
        On time here means within {Math.round(score.windows.perfect)} ms.
      </p>
    </div>
  )
}

/** The pattern's beat groups in syllables, e.g. "ta-di  ta-ka-di-mi  ta". */
export function SyllableLine({ pattern, syllables }: { pattern: RhythmPattern; syllables: SyllableSystem }) {
  if (syllables === 'off') return null
  return (
    <span className="font-semibold">
      {pattern.cells
        .map((cell, beat) =>
          cell.length === 0
            ? '(rest)'
            : cell.map((slot) => syllable(syllables, pattern.feel, beat, slot)).join('-'),
        )
        .join(' · ')}
    </span>
  )
}
