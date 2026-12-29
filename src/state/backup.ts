import { parseSave, type SaveData } from './save'

export const MAX_BACKUP_BYTES = 2_000_000

// Normal loading repairs damaged fields. A user-requested replacement should fail
// if that repair would silently drop data or turn a malformed file into a blank save.
function sameData(input: unknown, parsed: unknown): boolean {
  if (input === parsed) return true
  if (!input || !parsed || typeof input !== 'object' || typeof parsed !== 'object') return false
  if (Array.isArray(input) !== Array.isArray(parsed)) return false
  return Object.keys(input).length === Object.keys(parsed).length &&
    Object.entries(parsed).every(([key, value]) => Object.hasOwn(input, key)
      && sameData((input as Record<string, unknown>)[key], value))
}

export function readBackup(text: string): SaveData {
  const data = JSON.parse(text)
  if (data?.version !== 1) throw Error('Unsupported backup')
  for (const key of ['favorites', 'following', 'collections', 'weeks']) {
    if (!Object.hasOwn(data, key)) data[key] = []
  }
  const parsed = parseSave(text)
  if (!Object.hasOwn(data, 'style')) data.style = parsed.style
  if (!Object.hasOwn(data, 'portrait')) data.portrait = 'gold'
  if (!Object.hasOwn(data, 'look')) data.look = 'classic'
  if (!Object.hasOwn(data, 'finishedChallenge')) data.finishedChallenge = parsed.finishedChallenge
  if (!sameData(data, parsed) || JSON.stringify(parsed).length >= 500000) throw Error('Invalid backup')
  const dates = [parsed.streak.lastDay, parsed.daily.day, ...parsed.history.map(result => result.day)]
  if (dates.some(day => day !== null && new Date(day).toISOString().slice(0, 10) !== day)) {
    throw Error('Invalid calendar date')
  }
  return parsed
}

export function preserveCalibration(current: SaveData, restored: SaveData) {
  return { ...restored, latencyMs: current.latencyMs, clapLatencyMs: current.clapLatencyMs }
}

export function downloadProgress(save: SaveData, filename: string) {
  const url = URL.createObjectURL(new Blob([JSON.stringify({ ...save, latencyMs: null, clapLatencyMs: null })], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
