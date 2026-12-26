import { geoContains, geoDistance, geoInterpolate } from 'd3-geo'
import { feature, neighbors } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import type { FeatureCollection, MultiPolygon, Polygon, Position } from 'geojson'
import world from '../content/world.json'

/** [longitude, latitude] in degrees, the order GeoJSON and d3 use. */
export type LngLat = [number, number]

const EARTH_KM = 6371.0088
const topology = world as unknown as Topology<{ countries: GeometryCollection }>
const { countries } = topology.objects

/** Country shapes. `id` is the ISO-3166-1 alpha-2 code, missing for two disputed areas. */
export const COUNTRIES = (feature(topology, countries) as FeatureCollection<Polygon | MultiPolygon>).features

const byIso = new Map(COUNTRIES.flatMap((c) => (c.id ? [[String(c.id), c] as const] : [])))
export const ISO_CODES: readonly string[] = [...byIso.keys()]

const borders = new Map(
  neighbors(countries.geometries).map((list, i) => [
    COUNTRIES[i]!.id,
    new Set(list.map((j) => COUNTRIES[j]!.id)),
  ]),
)

/** For display only. Countries are always compared by code. */
const names = new Intl.DisplayNames(['en'], { type: 'region' })
export const countryName = (iso: string) => names.of(iso) ?? iso

export const shareBorder = (a: string, b: string) => borders.get(a)?.has(b) ?? false

/** ISO code of the country at a point, or null at sea. */
export const countryAt = (point: LngLat): string | null => {
  const hit = COUNTRIES.find((c) => geoContains(c, point))
  return hit?.id ? String(hit.id) : null
}

const km = (a: LngLat, b: LngLat) => geoDistance(a, b) * EARTH_KM

const ringsOf = ({ geometry: g }: (typeof COUNTRIES)[number]): Position[][] =>
  g.type === 'Polygon' ? g.coordinates : g.coordinates.flat()

/** Great-circle distance to the closest part of a country, 0 inside it, and where that is. */
export function distanceToCountry(from: LngLat, iso: string): { km: number; nearest: LngLat } {
  const country = byIso.get(iso)
  if (!country) throw new Error(`No shape for country "${iso}"`)
  if (geoContains(country, from)) return { km: 0, nearest: from }
  let best = { km: Infinity, nearest: from }
  for (const ring of ringsOf(country)) {
    for (let i = 1; i < ring.length; i++) {
      const a = ring[i - 1] as LngLat
      const b = ring[i] as LngLat
      // Borders are drawn as long straight strokes, so look along them too.
      const steps = Math.max(1, Math.ceil(km(a, b) / 40))
      const along = geoInterpolate(a, b)
      for (let s = 0; s < steps; s++) {
        const point = along(s / steps)
        const distance = km(from, point)
        if (distance < best.km) best = { km: distance, nearest: point }
      }
    }
  }
  return best
}

const WINDS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'] as const
export type Wind = (typeof WINDS)[number]

/**
 * Compass course from one point to another in degrees clockwise from north, along a line of
 * constant bearing. That is the direction as it looks on the map. A great circle from Paris to
 * Tokyo would start out almost due north.
 */
export function bearing([lng1, lat1]: LngLat, [lng2, lat2]: LngLat): number {
  const rad = Math.PI / 180
  const stretch = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (Math.max(-89, Math.min(89, lat)) * rad) / 2))
  const dLng = ((lng2 - lng1 + 540) % 360) - 180
  return (Math.atan2(dLng * rad, stretch(lat2) - stretch(lat1)) / rad + 360) % 360
}
export const windOf = (degrees: number): Wind => WINDS[Math.round(degrees / 45) % 8]!

/** A point inside a country, for picking it without pointing at the map. */
export function pinFor(iso: string): LngLat {
  const country = byIso.get(iso)
  if (!country) throw new Error(`No shape for country "${iso}"`)
  const slices = ringsOf(country).flatMap((ring) => {
    const lats = ring.map(([, lat]) => lat!)
    const [south, north] = [Math.min(...lats), Math.max(...lats)]
    // West-to-east slices at several heights. The middle of a wide one is well inside.
    return [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8].flatMap((share) => {
      const lat = south + (north - south) * share
      const crossings = ring.slice(1).flatMap((b, i) => {
        const a = ring[i]!
        return a[1]! > lat === b[1]! > lat ? [] : [a[0]! + ((lat - a[1]!) / (b[1]! - a[1]!)) * (b[0]! - a[0]!)]
      }).sort((x, y) => x - y)
      return crossings.slice(1).map((east, i) => {
        const west = crossings[i]!
        return { width: east - west, point: [west + (east - west) / 2, lat] as LngLat }
      })
    })
  })
  slices.sort((a, b) => b.width - a.width)
  return (slices.find(({ point }) => geoContains(country, point)) ?? slices[0]!).point
}
