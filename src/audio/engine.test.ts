import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AudioAdapter } from './types'
import type { Microphone } from './microphone'

const mocks = vi.hoisted(() => ({ open: vi.fn() }))
vi.mock('./microphone', () => ({ openMicrophone: mocks.open }))
import { AudioEngine } from './engine'

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no })
  return { promise, resolve, reject }
}

function microphone() {
  return { close: vi.fn(), pitch: () => null, latency: 0, onClap: null } satisfies Microphone
}

async function setup() {
  class Context {
    state = 'running'
    destination = {}
    resume = vi.fn(async () => {})
    close = vi.fn(async () => {})
    addEventListener = vi.fn()
    removeEventListener = vi.fn()
    createDynamicsCompressor() { return { threshold: { value: 0 }, ratio: { value: 0 }, connect: vi.fn() } }
  }
  vi.stubGlobal('AudioContext', Context)
  vi.stubGlobal('navigator', { audioSession: { type: 'playback' } })
  vi.stubGlobal('document', { addEventListener: vi.fn(), removeEventListener: vi.fn() })
  const adapter = { stop: vi.fn(), dispose: vi.fn() } as unknown as AudioAdapter
  const engine = new AudioEngine(async () => adapter)
  await engine.unlock()
  return engine
}

afterEach(() => { vi.unstubAllGlobals(); mocks.open.mockReset() })

describe('microphone request lifecycle', () => {
  it('recovers after permission is denied and the player retries', async () => {
    const engine = await setup()
    mocks.open.mockRejectedValueOnce(new DOMException('Denied', 'NotAllowedError'))
    await engine.openMic()
    expect(engine.getMicStatus()).toBe('denied')
    expect((navigator as unknown as { audioSession: { type: string } }).audioSession.type).toBe('playback')
    const active = microphone()
    mocks.open.mockResolvedValueOnce(active)
    await engine.openMic()
    expect(engine.getMicStatus()).toBe('on')
    engine.closeMic()
    expect(active.close).toHaveBeenCalledOnce()
  })

  it('closes a stale request without replacing a newer microphone', async () => {
    const engine = await setup()
    const old = deferred<Microphone>()
    const current = deferred<Microphone>()
    mocks.open.mockReturnValueOnce(old.promise).mockReturnValueOnce(current.promise)
    const first = engine.openMic()
    await vi.waitFor(() => expect(mocks.open).toHaveBeenCalledTimes(1))
    engine.closeMic()
    const second = engine.openMic()
    await vi.waitFor(() => expect(mocks.open).toHaveBeenCalledTimes(2))
    const active = microphone()
    current.resolve(active)
    await second
    const stale = microphone()
    old.resolve(stale)
    await first
    expect(stale.close).toHaveBeenCalledOnce()
    expect(active.close).not.toHaveBeenCalled()
    expect(engine.getMicStatus()).toBe('on')
    // An old track's ended event must not close the new microphone either.
    mocks.open.mock.calls[0]![1]()
    expect(engine.getMicStatus()).toBe('on')
    engine.closeMic()
    expect(active.close).toHaveBeenCalledOnce()
  })

  it('ignores a stale rejection while a newer request is pending', async () => {
    const engine = await setup()
    const old = deferred<Microphone>()
    const current = deferred<Microphone>()
    mocks.open.mockReturnValueOnce(old.promise).mockReturnValueOnce(current.promise)
    const first = engine.openMic()
    await vi.waitFor(() => expect(mocks.open).toHaveBeenCalledTimes(1))
    engine.closeMic()
    const second = engine.openMic()
    await vi.waitFor(() => expect(mocks.open).toHaveBeenCalledTimes(2))
    old.reject(new DOMException('Denied', 'NotAllowedError'))
    await first
    expect(engine.getMicStatus()).toBe('asking')
    expect((navigator as unknown as { audioSession: { type: string } }).audioSession.type).toBe('play-and-record')
    current.resolve(microphone())
    await second
    expect(engine.getMicStatus()).toBe('on')
    engine.closeMic()
  })
})
