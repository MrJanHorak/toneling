import { ATLAS, type AtlasTrack } from '../content/atlas'
import { countryName } from './countryName'
import { createRng } from './rng'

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

export const placeText = ({ regionLabel, originCountryIso }: AtlasTrack) => {
  const country = countryName(originCountryIso)
  return regionLabel === country ? country : `${regionLabel}, ${country}`
}
