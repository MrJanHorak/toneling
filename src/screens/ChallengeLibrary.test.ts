import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import { SharingLabel } from './ChallengeLibrary'

vi.mock('../account/firebase', () => ({ db: null }))

it('distinguishes a private draft from an unavailable status and a listed challenge', () => {
  const label = (status: Parameters<typeof SharingLabel>[0]['status']) =>
    renderToStaticMarkup(createElement(SharingLabel, { status }))
  expect(label(null)).toContain('Status unavailable')
  expect(label(undefined)).toContain('Private')
  expect(label({ published: false, daily: false })).toContain('Pending review')
  expect(label({ published: true, daily: false })).not.toContain('Daily bonus allowed')
  expect(label({ published: true, daily: true })).toContain('Published · Daily bonus allowed')
})
