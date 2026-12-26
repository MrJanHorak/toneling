import { geoNaturalEarth1, geoPath } from 'd3-geo'
import { pointer, select } from 'd3-selection'
import { zoom, zoomIdentity } from 'd3-zoom'
import type { ZoomBehavior } from 'd3-zoom'
import { memo, useEffect, useMemo, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import { COUNTRIES, countryAt } from '../game/geo'
import type { LngLat } from '../game/geo'
import { Button } from './ui'

const WIDTH = 960
const HEIGHT = 450
const MAX_ZOOM = 16
/** Phones get a taller window onto the same map, and bigger pins. */
const PHONE = { height: 640, pin: 2.2 }
const WIDE = { height: HEIGHT, pin: 1 }
// Fitted without Antarctica, which would take a fifth of the height. It stays as a strip below.
const projection = geoNaturalEarth1().fitExtent(
  [[4, 6], [WIDTH - 4, HEIGHT - 18]],
  { type: 'FeatureCollection', features: COUNTRIES.filter((c) => c.id !== 'AQ') },
)
const path = geoPath(projection)
const SHAPES = COUNTRIES.map((c, i) => ({ key: i, iso: c.id ? String(c.id) : null, d: path(c) ?? '' }))

export type Shade = 'answer' | 'neighbor' | 'missed'
const SHADES: Record<Shade, string> = { answer: 'fill-good', neighbor: 'fill-close', missed: 'fill-off/60' }

const Land = memo(function Land({ shades }: { shades: ReadonlyMap<string, Shade> }) {
  return SHAPES.map(({ key, iso, d }) => {
    const shade = iso && shades.get(iso)
    return (
      <path
        key={key}
        d={d}
        vectorEffect="non-scaling-stroke"
        className={`stroke-desk stroke-[0.8] ${shade ? SHADES[shade] : 'fill-line hover:fill-[#55605f]'}`}
      />
    )
  })
})

export interface MapPin {
  point: LngLat
  label: string
  tone: 'draft' | 'missed' | 'answer'
}
const TONES = { draft: 'fill-(--accent)', missed: 'fill-cream', answer: 'fill-good' }

/** Click or tap to choose a point. Scroll, pinch or use the buttons to zoom, drag to move. */
export function WorldMap({ pins, shades, frame, onPick }: {
  pins: readonly MapPin[]
  shades: ReadonlyMap<string, Shade>
  /** When set, the view moves so that all these points show. */
  frame?: readonly LngLat[]
  /** Leave out to stop taking pins. */
  onPick?: (point: LngLat, iso: string | null) => void
}) {
  const svg = useRef<SVGSVGElement>(null)
  const layer = useRef<SVGGElement>(null)
  const zoomer = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null)
  const [view, setView] = useState(zoomIdentity)
  const [shape] = useState(() => (window.matchMedia('(max-width: 639px)').matches ? PHONE : WIDE))
  const top = (HEIGHT - shape.height) / 2

  useEffect(() => {
    const target = select(svg.current!)
    const behavior = zoom<SVGSVGElement, unknown>()
      .extent([[0, top], [WIDTH, top + shape.height]])
      .translateExtent([[0, top], [WIDTH, top + shape.height]])
      .scaleExtent([1, MAX_ZOOM])
      .clickDistance(6)
      .filter((event: globalThis.MouseEvent & TouchEvent) => {
        // One finger scrolls the page until the map is zoomed in.
        if (event.type === 'touchstart' && event.touches.length < 2) return svg.current!.dataset.zoomed === 'true'
        return !event.button && (!event.ctrlKey || event.type === 'wheel')
      })
      .on('zoom', (event: { transform: typeof zoomIdentity }) => setView(event.transform))
    target.call(behavior).on('dblclick.zoom', null).style('touch-action', null)
    zoomer.current = behavior
    return () => void target.on('.zoom', null)
  }, [top, shape])

  const frameKey = JSON.stringify(frame ?? null)
  useEffect(() => {
    const points = (JSON.parse(frameKey) as LngLat[] | null)?.map((p) => projection(p)!)
    if (!points || points.length === 0) return
    const xs = points.map(([x]) => x)
    const ys = points.map(([, y]) => y)
    const [left, right, upper, lower] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    const k = Math.max(1, Math.min(5, WIDTH / (right - left + 160 * shape.pin), shape.height / (lower - upper + 130 * shape.pin)))
    const next = zoomIdentity
      .translate(WIDTH / 2, HEIGHT / 2)
      .scale(k)
      .translate(-(left + right) / 2, -(upper + lower) / 2)
    zoomer.current?.transform(select(svg.current!), next)
  }, [frameKey, shape])

  function pick(event: MouseEvent) {
    const point = projection.invert?.(pointer(event.nativeEvent, layer.current))
    if (!onPick || !point || !Number.isFinite(point[0]) || Math.abs(point[0]) > 180 || Math.abs(point[1]) > 90) return
    onPick(point, countryAt(point))
  }

  const zoomBy = (factor: number) => zoomer.current?.scaleBy(select(svg.current!), factor)
  const zoomed = view.k > 1.001
  const land = useMemo(() => <Land shades={shades} />, [shades])
  return (
    <div className="relative">
      <svg
        ref={svg}
        viewBox={`0 ${top} ${WIDTH} ${shape.height}`}
        data-zoomed={zoomed}
        role="img"
        aria-label="World map. To pick a country without pointing, use the list below."
        className={`block w-full rounded-2xl bg-[#10181d] ring-1 ring-line ring-inset select-none ${zoomed ? 'touch-none' : 'touch-pan-y'} ${onPick ? 'cursor-crosshair' : 'cursor-grab'}`}
        onClick={pick}
      >
        <g ref={layer} transform={view.toString()}>
          <rect y={top} width={WIDTH} height={shape.height} fill="transparent" />
          {land}
          {pins.map((pin, i) => {
            const [x, y] = projection(pin.point)!
            return (
              <g key={i} transform={`translate(${x} ${y}) scale(${shape.pin / view.k})`} className="pointer-events-none">
                <path d="M0 0C-3 -9 -11 -13 -11 -22a11 11 0 0 1 22 0C11 -13 3 -9 0 0z" className={`${TONES[pin.tone]} stroke-ink stroke-[1.5]`} />
                <text y="-17.500" textAnchor="middle" className="fill-ink text-[13px] font-bold">{pin.label}</text>
              </g>
            )
          })}
        </g>
      </svg>
      {/* Below the map on phones, where they would cover East Asia. */}
      <div className="mt-2 flex justify-end gap-1.5 sm:absolute sm:top-2 sm:right-2 sm:mt-0 sm:flex-col">
        <Button aria-label="Zoom in" className="w-11 px-0! text-xl" disabled={view.k >= MAX_ZOOM} onClick={() => zoomBy(2)}>+</Button>
        <Button aria-label="Zoom out" className="w-11 px-0! text-xl" disabled={!zoomed} onClick={() => zoomBy(0.5)}>−</Button>
      </div>
    </div>
  )
}
