import { decodeAssignment } from '../game/assignment'

export const MAX_FOLLOWING = 20
export const MAX_COLLECTIONS = 12
export const MAX_CODES = 16
export type Collection = { name: string; codes: string[] }
export const validHandle = (name: string) => /^[a-z][a-z0-9_]{2,19}$/.test(name)

export function parseFollowing(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return [...new Set(value.filter(h => typeof h === 'string' && validHandle(h)))].slice(0, MAX_FOLLOWING)
}

export function availableName(name: string, lists: Collection[]) {
  return !!name.trim() && name.trim().length <= 48 &&
    !lists.some(list => list.name.toLowerCase() === name.trim().toLowerCase())
}

export function parseCollections(value: unknown): Collection[] {
  const lists: Collection[] = []
  if (!Array.isArray(value)) return lists
  for (const item of value) {
    if (lists.length === MAX_COLLECTIONS) break
    if (typeof item?.name !== 'string' || !availableName(item.name, lists) || !Array.isArray(item.codes)) continue
    const codes = new Set<string>()
    for (const code of item.codes) {
      if (typeof code === 'string' && code.length <= 1100 && new TextEncoder().encode(JSON.stringify(code)).length <= 1102 && decodeAssignment(code)) codes.add(code)
      if (codes.size === MAX_CODES) break
    }
    if (codes.size) lists.push({ name: item.name.trim(), codes: [...codes] })
  }
  return lists
}

// Links contain only a frozen copy of the name and playable codes.
export function collectionPath({ name, codes }: Collection) {
  const bytes = new TextEncoder().encode(JSON.stringify({ name, codes }))
  return '#/collection/' + btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

export function readCollection(token: string): Collection | null {
  if (!token || token.length > 25000) return null
  try {
    const binary = atob(token.replaceAll('-', '+').replaceAll('_', '/'))
    const data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(binary, c => c.charCodeAt(0))))
    const [list] = parseCollections([data])
    return list && collectionPath(list) === '#/collection/' + token ? list : null
  } catch { return null }
}
