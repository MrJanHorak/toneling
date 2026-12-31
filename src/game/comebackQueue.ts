import { levelsFor } from './make'
import { SPOT_KINDS } from './result'
import type { SpotKind } from './result'
import { dueSpots } from '../state/save'
import type { SaveData } from '../state/save'

export interface ComebackItem {
  kind: SpotKind
  id: string
}

/** The queue, one kind after the other so neighbouring rounds differ. */
export function queueOf(save: SaveData): ComebackItem[] {
  const lists = SPOT_KINDS.map((kind) =>
    dueSpots(save, kind)
      .filter((id) => levelsFor(kind, id, save.settings))
      .map((id): ComebackItem => ({ kind, id })),
  )
  const longest = Math.max(...lists.map((l) => l.length))
  return Array.from({ length: longest }, (_, i) => lists.flatMap((l) => l.slice(i, i + 1))).flat()
}

export const comebackCount = (save: SaveData) => queueOf(save).length
