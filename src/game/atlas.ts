import { ATLAS } from '../content/atlas'
import type { AtlasTrack } from '../content/atlas'
import { INSTRUMENTS } from '../content/band'
import { bearing, countryAt, countryName, distanceToCountry, shareBorder, windOf } from './geo'
import type { LngLat, Wind } from './geo'
import { createRng } from './rng'
import { MAX_SKILL, attemptPoints, scoreGeoDistance } from './scoring'

export interface AtlasPrompt {
  skill: 'atlas'
  /** The seed: regenerating from it gives the identical prompt. */
  id: string
  track: AtlasTrack
}

export const makeAtlasPrompt = (seed: string): AtlasPrompt => ({
  skill: 'atlas',
  id: seed,
  track: createRng(seed).pick(ATLAS),
})

/** Four pins, so each of the three clues can still be used. */
export const ATLAS_TRIES = 4

export interface PinResult {
  point: LngLat
  /** Country under the pin, or null at sea. */
  iso: string | null
  /** From the pin to the closest part of the right country, 0 inside it. */
  km: number
  /** Course towards it, clockwise from north. */
  degrees: number
  wind: Wind
  borders: boolean
  /** Right country, or as good as on its border. */
  solved: boolean
  points: number
}

/** `iso` comes along when the country was picked by name rather than by pin. */
export function judgePin(point: LngLat, truth: string, attempt: number, iso = countryAt(point)): PinResult {
  const { km, nearest } = iso === truth ? { km: 0, nearest: point } : distanceToCountry(point, truth)
  const degrees = bearing(point, nearest)
  const { points } = scoreGeoDistance(km)
  return {
    point, iso, km, degrees,
    wind: windOf(degrees),
    borders: iso !== null && iso !== truth && shareBorder(iso, truth),
    solved: points === MAX_SKILL,
    points: attemptPoints(points, attempt),
  }
}

const WARMTH = [
  [400, 'Boiling'], [1000, 'Hot'], [2200, 'Warm'], [4500, 'Cool'], [8000, 'Cold'], [12000, 'Icy'],
] as const

/** Steps away from boiling (0 to 6), in the scale the Warmth pips use. */
export function warmth(km: number): { steps: number; label: string } {
  const steps = WARMTH.findIndex(([limit]) => km <= limit)
  return steps < 0 ? { steps: 6, label: 'Freezing' } : { steps, label: WARMTH[steps]![1] }
}

/** Rounded the way people say distances. */
export const formatKm = (km: number) => {
  const step = km < 100 ? 10 : km < 1000 ? 50 : 100
  return `${Math.max(step, Math.round(km / step) * step).toLocaleString('en-US')} km`
}

const FEEL = {
  simple: 'The beat goes in twos or fours, and each one splits evenly.',
  triple: 'The beat goes in threes, like a waltz.',
  compound: 'Each beat rolls in three, as in 6/8.',
}

/** The clues, in the order wrong pins unlock them. */
export function clues({ track }: AtlasPrompt): { name: string; text: string }[] {
  const feel = track.meter === '3/4' ? 'triple' : track.meter === '6/8' ? 'compound' : 'simple'
  return [
    { name: 'Genre', text: track.genre },
    { name: 'Meter', text: `${track.meter}. ${FEEL[feel]}` },
    { name: 'Lead instrument', text: `${INSTRUMENTS[track.band.melody].name}.` },
  ]
}

export const placeText = ({ regionLabel, originCountryIso }: AtlasTrack) => {
  const country = countryName(originCountryIso)
  return regionLabel === country ? country : `${regionLabel}, ${country}`
}
