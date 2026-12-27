import { afterEach, describe, expect, it, vi } from 'vitest'
import { openMicrophone } from './microphone'

afterEach(() => vi.unstubAllGlobals())

function setup() {
  const track = { stop: vi.fn(), getSettings: () => ({}), addEventListener: vi.fn(), removeEventListener: vi.fn() }
  const source = { connect: vi.fn(), disconnect: vi.fn() }
  const stream = { getTracks: () => [track], getAudioTracks: () => [track] }
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: vi.fn(async () => stream) } })
  class Worklet {
    port = { onmessage: null }
  }
  vi.stubGlobal('AudioWorkletNode', Worklet)
  const context = {
    audioWorklet: { addModule: vi.fn(async () => {}) },
    createMediaStreamSource: vi.fn(() => source),
    createAnalyser: vi.fn(() => ({ fftSize: 0 })),
    sampleRate: 48000,
  }
  return { track, source, context, asContext: () => context as unknown as AudioContext }
}

describe('microphone resource cleanup', () => {
  it('stops the stream if worklet loading fails', async () => {
    const { context, asContext, track } = setup()
    context.audioWorklet.addModule.mockRejectedValueOnce(new Error('worklet failed'))
    await expect(openMicrophone(asContext(), vi.fn())).rejects.toThrow('worklet failed')
    expect(track.stop).toHaveBeenCalledOnce()
  })

  it('disconnects and stops the stream if later audio setup fails', async () => {
    const { context, asContext, track, source } = setup()
    context.createAnalyser.mockImplementationOnce(() => { throw new Error('analyser failed') })
    await expect(openMicrophone(asContext(), vi.fn())).rejects.toThrow('analyser failed')
    expect(source.disconnect).toHaveBeenCalledOnce()
    expect(track.stop).toHaveBeenCalledOnce()
  })

  it('releases a successfully opened input when closed', async () => {
    const { asContext, track, source } = setup()
    const mic = await openMicrophone(asContext(), vi.fn())
    mic.close()
    expect(source.disconnect).toHaveBeenCalledOnce()
    expect(track.stop).toHaveBeenCalledOnce()
    expect(track.removeEventListener).toHaveBeenCalledOnce()
  })
})
