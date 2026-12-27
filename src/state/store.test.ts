import { afterEach, expect, it, vi } from 'vitest'
import { defaultSave } from './save'

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules() })

it('keeps account progress separate from the guest save and preserves device calibration', async () => {
  const values = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  })
  const store = await import('./store')
  store.updateSave((save) => ({ ...save, path: { shape: 1 } }))
  const guest = JSON.parse(values.get('toneling:save')!)
  store.useAccountData({ ...defaultSave(), path: { beat: 2 } })
  const onChange = vi.fn()
  store.onAccountChange(onChange)
  store.updateSave((save) => ({ ...save, path: { beat: 2, shape: 2 } }))
  expect(JSON.parse(values.get('toneling:save')!)).toEqual(guest)
  expect(onChange).toHaveBeenCalledOnce()
  store.updateSave((save) => ({ ...save, latencyMs: 25 }))
  expect(JSON.parse(values.get('toneling:save')!)).toMatchObject({ path: { shape: 1 }, latencyMs: 25 })
  store.useGuestData()
  expect(store.getSave()).toMatchObject({ path: { shape: 1 }, latencyMs: 25 })
})
