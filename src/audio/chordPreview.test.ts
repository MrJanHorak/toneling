import { expect, it, vi } from 'vitest'
import { createChordPreview } from './chordPreview'
import { tonicChordNotes } from './scores'

function setup() {
  const node = () => ({ connect: vi.fn(), disconnect: vi.fn() })
  const oscillator = () => ({ ...node(), frequency: { value: 0 }, start: vi.fn(), stop: vi.fn(), onended: () => {} })
  const gain = () => ({ ...node(), gain: { setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() } })
  const context = { state: 'running', currentTime: 1, createGain: vi.fn(gain), createOscillator: vi.fn(oscillator) }
  const preview = createChordPreview(context as unknown as AudioContext, node() as unknown as AudioNode)
  return { context, preview, voices: () => context.createOscillator.mock.results.map(r => r.value) }
}

it('schedules a hard audio-clock stop for every wheel note before returning', () => {
  const { preview, voices } = setup()
  preview.play(tonicChordNotes({ tonic: 0, mode: 'major' }))
  expect(voices()).toHaveLength(4)
  for (const source of voices()) {
    expect(source.start).toHaveBeenCalledWith(1)
    expect(source.stop).toHaveBeenCalledWith(2.2)
  }
})

it('cuts off rapid replacements without a late end callback cancelling the current chord', () => {
  const { context, preview, voices } = setup()
  for (let i = 0; i < 30; i++) {
    context.currentTime = 1 + i / 100
    preview.play([60, 64, 67])
  }
  const all = voices()
  for (const old of all.slice(0, -3)) {
    expect(old.stop).toHaveBeenCalledTimes(2)
    expect(old.stop.mock.calls[1][0]).toBeCloseTo(old.start.mock.calls[0][0] + 0.025)
    old.onended()
    expect(old.disconnect).toHaveBeenCalledOnce()
  }
  preview.stop()
  preview.stop()
  for (const last of all.slice(-3)) {
    expect(last.stop).toHaveBeenCalledTimes(2)
    last.onended()
  }
  for (const gain of context.createGain.mock.results) expect(gain.value.disconnect).toHaveBeenCalledOnce()
})

it('never extends a nearly finished note or queues audio during an interruption', () => {
  const { context, preview, voices } = setup()
  preview.play([60])
  context.currentTime = 2.199
  context.state = 'suspended'
  preview.play([61])
  expect(voices()).toHaveLength(1)
  expect(voices()[0]!.stop).toHaveBeenLastCalledWith(2.2)
})
