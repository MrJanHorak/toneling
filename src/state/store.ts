import { useSyncExternalStore } from 'react'
import { trackEvent } from '../analytics'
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
let accountActive = false
const accountChanges = new Set<(save: SaveData) => void>()
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((l) => l())

export const getSave = () => data

function reportProgressEvents(before: SaveData, next: SaveData) {
  for (const [skill, entry] of Object.entries(next.skills)) {
    if (entry.rounds > before.skills[skill as keyof SaveData['skills']].rounds) {
      trackEvent('round_completed', { skill, guest: !accountActive })
    }
  }
  const latest = next.history[0]
  if (latest && latest.day !== before.history[0]?.day) {
    trackEvent('daily_completed', { guest: !accountActive })
  }
}

export function updateSave(change: (data: SaveData) => SaveData, requireStorage = false) {
  const before = data
  data = change(data)
  if (accountActive) {
    // Calibration is specific to this browser's audio hardware, not a cloud account.
    if (data.latencyMs !== before.latencyMs || data.clapLatencyMs !== before.clapLatencyMs) {
      try {
        const guest = parseSave(read())
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...guest, latencyMs: data.latencyMs, clapLatencyMs: data.clapLatencyMs }))
      } catch {
        // Calibration remains available until this tab closes.
      }
    }
    accountChanges.forEach((listener) => listener(data))
  } else {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    } catch {
      if (requireStorage) {
        data = before
        throw Error('Guest storage unavailable')
      }
      // Still playable: progress just lasts for this visit.
    }
  }
  reportProgressEvents(before, data)
  notify()
}

/** Account data stays in memory, separate from the browser's guest save. */
export function useAccountData(save: SaveData) {
  accountActive = true
  data = save
  notify()
}

export function useGuestData() {
  accountActive = false
  data = parseSave(read())
  notify()
}

export const readGuestData = () => accountActive ? parseSave(read()) : data

export function onAccountChange(listener: (save: SaveData) => void) {
  accountChanges.add(listener)
  return () => { accountChanges.delete(listener) }
}

export const updateSettings = (patch: Partial<Settings>) =>
  updateSave((d) => ({ ...d, settings: { ...d.settings, ...patch } }))

// Keep a second open tab from overwriting this one's progress with stale data.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== STORAGE_KEY || accountActive) return
    data = parseSave(e.newValue)
    notify()
  })
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

export const useSave = () => useSyncExternalStore(subscribe, getSave)
