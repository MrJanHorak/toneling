import { downloadProgress } from '../state/backup'
import { onAuthStateChanged, signOut, type User } from 'firebase/auth'
import { useSyncExternalStore } from 'react'
import { defaultSave, parseSave, type SaveData } from '../state/save'
import { onAccountChange, readGuestData, useAccountData, useGuestData } from '../state/store'
import { auth, sessionReady } from './firebase'

type Phase = 'disabled' | 'loading' | 'guest' | 'choose' | 'ready' | 'error'
type Sync = 'saved' | 'saving' | 'error' | 'conflict'
interface State { phase: Phase; user: User | null; sync: Sync; message?: string }
let state: State = { phase: auth ? 'loading' : 'disabled', user: null, sync: 'saved' }
const listeners = new Set<() => void>()
const publish = (patch: Partial<State>) => { state = { ...state, ...patch }; listeners.forEach((fn) => fn()) }
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn) } }
export const getAccount = () => state
export const useAccount = () => useSyncExternalStore(subscribe, getAccount)

let generation = 0
let revision = 0
let pending: SaveData | null = null
let writing = false

// Latency belongs to the physical device, not the account.
const cloudJson = (save: SaveData) => JSON.stringify({ ...save, latencyMs: null, clapLatencyMs: null })
function fromCloud(json: string): SaveData {
  const value: unknown = JSON.parse(json)
  if (!value || typeof value !== 'object' || Array.isArray(value) || (value as { version?: unknown }).version !== 1) {
    throw new Error('Invalid account data')
  }
  const device = readGuestData()
  return { ...parseSave(json), latencyMs: device.latencyMs, clapLatencyMs: device.clapLatencyMs }
}

async function load(user: User, token: number) {
  publish({ phase: 'loading', user, message: undefined, sync: 'saved' })
  try {
    const { getDocFromServer, reference } = await import('./database')
    if (token !== generation) return
    const snap = await getDocFromServer(reference(user.uid))
    if (token !== generation) return
    if (!snap.exists()) return publish({ phase: 'choose' })
    const value = snap.data()
    if (!Number.isSafeInteger(value.revision) || value.revision < 1 || typeof value.save !== 'string') throw new Error('Invalid account data')
    revision = value.revision
    useAccountData(fromCloud(value.save))
    publish({ phase: 'ready', sync: 'saved' })
  } catch {
    if (token === generation) publish({ phase: 'error', message: 'Could not load your account progress. Check your connection and try again.' })
  }
}

export async function chooseStartingProgress(importGuest: boolean) {
  const user = state.user
  if (!user || state.phase !== 'choose') return
  const token = generation
  const guest = readGuestData()
  const save = importGuest ? guest : { ...defaultSave(), latencyMs: guest.latencyMs, clapLatencyMs: guest.clapLatencyMs }
  publish({ phase: 'loading', message: undefined })
  try {
    const { db, reference, runTransaction } = await import('./database')
    if (token !== generation) return
    if (!db) throw Error('Accounts unavailable')
    await runTransaction(db, async (tx) => {
      const ref = reference(user.uid)
      const current = await tx.get(ref)
      if (current.exists()) throw new Error('already-created')
      tx.set(ref, { revision: 1, save: cloudJson(save) })
    })
    if (token !== generation) return
    revision = 1
    useAccountData(save)
    publish({ phase: 'ready', sync: 'saved' })
  } catch {
    if (token === generation) publish({ phase: 'error', message: 'Could not create your account save. Your guest progress is still on this device.' })
  }
}

async function flush() {
  if (writing || !pending || !state.user || state.phase !== 'ready') return
  const user = state.user
  const token = generation
  const save = pending
  const expected = revision
  writing = true
  publish({ sync: 'saving' })
  try {
    const { db, reference, runTransaction } = await import('./database')
    if (token !== generation) return
    if (!db) throw Error('Accounts unavailable')
    await runTransaction(db, async (tx) => {
      const ref = reference(user.uid)
      const current = await tx.get(ref)
      if (!current.exists() || current.data().revision !== expected) throw new Error('conflict')
      tx.set(ref, { revision: expected + 1, save: cloudJson(save) })
    })
    if (token !== generation) return
    revision = expected + 1
    if (pending === save) pending = null
    publish({ sync: pending ? 'saving' : 'saved' })
  } catch (error) {
    if (token === generation) publish({ sync: error instanceof Error && error.message === 'conflict' ? 'conflict' : 'error' })
  } finally {
    writing = false
    if (pending && state.phase === 'ready' && state.sync === 'saving') void flush()
  }
}

onAccountChange((save) => {
  if (state.phase !== 'ready') return
  pending = save
  if (state.sync !== 'conflict') void flush()
})

/** A failed write keeps the latest edits in memory; never silently replace newer cloud data. */
export const retrySync = () => { if (state.sync === 'error') void flush() }
export const retryLoad = () => { if (state.user && state.phase === 'error') void load(state.user, generation) }
export const canSignOut = () => pending === null && !writing
export function downloadUnsynced() {
  if (!pending) return
  downloadProgress(pending, 'toneling-unsynced-progress.json')
}
/** Called only after an explicit confirmation in the account screen. */
export function discardUnsyncedAndReload() {
  if (!state.user || writing || !pending) return
  pending = null
  void load(state.user, generation)
}
/** Called only after an explicit confirmation; a download is offered first. */
export async function discardUnsyncedAndSignOut() {
  if (writing) return
  pending = null
  if (auth?.currentUser) await signOut(auth)
  else {
    useGuestData()
    publish({ phase: 'guest', user: null, sync: 'saved', message: undefined })
  }
}
export async function leaveAccount() {
  if (!auth || !canSignOut()) throw new Error('Wait for progress to sync before signing out.')
  await signOut(auth)
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', (event) => {
    if (!pending && !writing) return
    event.preventDefault()
    event.returnValue = ''
  })
}

if (auth) {
  const authClient = auth
  void sessionReady.then(() => onAuthStateChanged(authClient, (user) => {
    if (user && state.phase === 'ready' && state.user?.uid === user.uid) return
    generation++
    if (pending && (!user || user.uid !== state.user?.uid)) {
      publish({ phase: 'error', user: null, sync: 'error', message: 'Your sign-in ended while progress was unsaved. Download it before leaving this page.' })
      return
    }
    pending = null
    revision = 0
    if (!user) {
      useGuestData()
      publish({ phase: 'guest', user: null, sync: 'saved', message: undefined })
    } else void load(user, generation)
  })).catch(() => publish({ phase: 'guest', user: null, message: 'Account sign-in is unavailable in this browser.' }))
}
