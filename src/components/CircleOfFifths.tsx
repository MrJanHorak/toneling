import { useRef } from 'react'
import type { KeyboardEvent } from 'react'
import { signatureText } from '../game/feedback'
import { fifthsPosition, keyAtPosition, keyName, sameKey, tonicName } from '../game/theory'
import type { KeyMode, MusicalKey } from '../game/theory'

const SIZE = 400
const CENTER = SIZE / 2
const RINGS: Record<KeyMode, { inner: number; outer: number }> = {
  major: { inner: 132, outer: 196 },
  minor: { inner: 74, outer: 130 },
}

const point = (radius: number, position: number) => {
  const angle = ((position * 30 - 90) * Math.PI) / 180
  return [CENTER + radius * Math.cos(angle), CENTER + radius * Math.sin(angle)] as const
}

function sector(position: number, { inner, outer }: { inner: number; outer: number }) {
  const [x1, y1] = point(outer, position - 0.5)
  const [x2, y2] = point(outer, position + 0.5)
  const [x3, y3] = point(inner, position + 0.5)
  const [x4, y4] = point(inner, position - 0.5)
  return `M${x1} ${y1}A${outer} ${outer} 0 0 1 ${x2} ${y2}L${x3} ${y3}A${inner} ${inner} 0 0 0 ${x4} ${y4}Z`
}

const KEYS = (['major', 'minor'] as const).flatMap((mode) =>
  Array.from({ length: 12 }, (_, position) => ({ position, key: keyAtPosition(position, mode) })),
)

export function CircleOfFifths({ selected, tried, answer, onSelect }: {
  selected: MusicalKey | null
  tried: readonly MusicalKey[]
  /** Set once the round is over: reveals the key and locks the wheel. */
  answer: MusicalKey | null
  onSelect: (key: MusicalKey) => void
}) {
  const svg = useRef<SVGSVGElement>(null)
  const focusable = selected ?? keyAtPosition(0, 'major')

  function onKeyDown(e: KeyboardEvent, key: MusicalKey) {
    const position = fifthsPosition(key)
    const moves: Record<string, () => MusicalKey> = {
      ArrowRight: () => keyAtPosition(position + 1, key.mode),
      ArrowLeft: () => keyAtPosition(position - 1, key.mode),
      ArrowUp: () => keyAtPosition(position, 'major'),
      ArrowDown: () => keyAtPosition(position, 'minor'),
      Enter: () => key,
      ' ': () => key,
    }
    const target = moves[e.key]?.()
    if (!target) return
    e.preventDefault()
    if (answer) return
    onSelect(target)
    svg.current?.querySelector<SVGGElement>(`[data-key="${keyName(target)}"]`)?.focus()
  }

  const shown = answer ?? selected
  return (
    <svg
      ref={svg}
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      role="radiogroup"
      aria-label="Circle of fifths. Arrow keys move around the wheel and between major and minor."
      className="mx-auto w-full max-w-md select-none"
    >
      {KEYS.map(({ position, key }) => {
        const ring = RINGS[key.mode]
        const [x, y] = point((ring.inner + ring.outer) / 2, position)
        const isAnswer = answer !== null && sameKey(key, answer)
        const isSelected = selected !== null && sameKey(key, selected)
        const wasTried = tried.some((t) => sameKey(t, key))
        const fill = isAnswer
          ? 'fill-good'
          : wasTried
            ? 'fill-desk'
            : isSelected
              ? 'fill-(--accent)'
              : key.mode === 'major'
                ? 'fill-raised group-hover:fill-line'
                : 'fill-panel group-hover:fill-line'
        const text = isAnswer || (isSelected && !wasTried)
          ? 'fill-ink'
          : wasTried
            ? 'fill-muted line-through'
            : 'fill-cream'
        return (
          <g
            key={keyName(key)}
            data-key={keyName(key)}
            role="radio"
            aria-checked={isSelected}
            aria-disabled={answer !== null}
            aria-label={`${keyName(key)}${wasTried ? ', tried' : ''}${isAnswer ? ', the answer' : ''}`}
            tabIndex={sameKey(key, focusable) ? 0 : -1}
            onClick={() => !answer && onSelect(key)}
            onKeyDown={(e) => onKeyDown(e, key)}
            className={`group outline-none ${answer ? '' : 'cursor-pointer'}`}
          >
            <path
              d={sector(position, ring)}
              className={`${fill} stroke-desk stroke-3 group-focus-visible:stroke-tape`}
            />
            <text
              x={x} y={y} textAnchor="middle" dominantBaseline="central"
              className={`${text} font-semibold ${key.mode === 'major' ? 'text-[22px]' : 'text-[17px]'}`}
            >
              {tonicName(key)}{key.mode === 'minor' ? 'm' : ''}
            </text>
          </g>
        )
      })}
      <g aria-hidden="true" className="pointer-events-none">
        <text x={CENTER} y={CENTER - 8} textAnchor="middle" className="fill-cream text-[20px] font-bold">
          {shown ? keyName(shown) : 'Pick a key'}
        </text>
        {shown && (
          <text x={CENTER} y={CENTER + 16} textAnchor="middle" className="fill-muted text-[13px]">
            {signatureText(shown).replace('no sharps or flats', 'no ♯ or ♭')}
          </text>
        )}
      </g>
    </svg>
  )
}
