import { expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  authListener: null as null | ((user: { uid: string } | null) => void),
  saveListener: null as null | ((save: unknown) => void),
  server: null as null | { revision: number; save: string },
  failWrites: false,
  activated: vi.fn(),
  guest: vi.fn(),
}))
vi.mock('./firebase', () => ({ auth: {}, app: {}, sessionReady: Promise.resolve() }))
vi.mock('firebase/auth', () => ({
  onAuthStateChanged: (_auth: unknown, listener: typeof mocks.authListener) => { mocks.authListener = listener },
  signOut: vi.fn(async () => {}),
}))
vi.mock('firebase/firestore', () => ({
  getFirestore: () => ({}),
  doc: () => ({}),
  getDocFromServer: async () => ({ exists: () => mocks.server !== null, data: () => mocks.server }),
  runTransaction: async (_db: unknown, fn: (tx: unknown) => Promise<void>) => {
    if (mocks.failWrites) throw new Error('network unavailable')
    return fn({
      get: async () => ({ exists: () => mocks.server !== null, data: () => mocks.server }),
      set: (_ref: unknown, value: typeof mocks.server) => { mocks.server = value },
    })
  },
}))
vi.mock('../state/store', async () => {
  const { defaultSave } = await import('../state/save')
  return {
    onAccountChange: (fn: typeof mocks.saveListener) => { mocks.saveListener = fn },
    readGuestData: () => ({ ...defaultSave(), path: { shape: 1 } }),
    useAccountData: mocks.activated,
    useGuestData: mocks.guest,
  }
})

it('imports progress, retries a failed save, and refuses to overwrite a newer revision', async () => {
  const { defaultSave } = await import('../state/save')
  const account = await import('./account')
  await vi.waitFor(() => expect(mocks.authListener).not.toBeNull())
  mocks.authListener!({ uid: 'student' })
  await vi.waitFor(() => expect(account.getAccount().phase).toBe('choose'))
  await account.chooseStartingProgress(true)
  expect(account.getAccount().phase).toBe('ready')
  expect(JSON.parse(mocks.server!.save).path).toEqual({ shape: 1 })
  const edited = { ...defaultSave(), path: { shape: 2 } }
  mocks.saveListener!(edited)
  await vi.waitFor(() => expect(account.getAccount().sync).toBe('saved'))
  expect(mocks.server!.revision).toBe(2)
  expect(JSON.parse(mocks.server!.save).path).toEqual({ shape: 2 })
  mocks.failWrites = true
  mocks.saveListener!({ ...edited, path: { shape: 3 }, latencyMs: 123 })
  await vi.waitFor(() => expect(account.getAccount().sync).toBe('error'))
  expect(account.canSignOut()).toBe(false)
  expect(mocks.server!.revision).toBe(2)
  mocks.failWrites = false
  account.retrySync()
  await vi.waitFor(() => expect(account.getAccount().sync).toBe('saved'))
  expect(mocks.server!.revision).toBe(3)
  expect(JSON.parse(mocks.server!.save)).toMatchObject({ path: { shape: 3 }, latencyMs: null })
  mocks.server = { revision: 4, save: 'newer-cloud-save' }
  mocks.saveListener!({ ...edited, path: { shape: 1 } })
  await vi.waitFor(() => expect(account.getAccount().sync).toBe('conflict'))
  expect(mocks.server).toEqual({ revision: 4, save: 'newer-cloud-save' })
  expect(account.canSignOut()).toBe(false)
})
