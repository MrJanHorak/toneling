import { useSyncExternalStore } from 'react'
import { parseSave } from './save'
import type { SaveData, Settings } from './save'

const STORAGE_KEY = 'toneling:save'

function read(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null // Storage can be blocked entirely (private mode, embedded views).
  }
}

let data: SaveData = parseSave(read())
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((l) => l())

export const getSave = () => data

export function updateSave(change: (data: SaveData) => SaveData) {
  data = change(data)
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    // Still playable: progress just lasts for this visit.
  }
  notify()
}

export const updateSettings = (patch: Partial<Settings>) =>
  updateSave((d) => ({ ...d, settings: { ...d.settings, ...patch } }))

// Keep a second open tab from overwriting this one's progress with stale data.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== STORAGE_KEY) return
    data = parseSave(e.newValue)
    notify()
  })
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

export const useSave = () => useSyncExternalStore(subscribe, getSave)
