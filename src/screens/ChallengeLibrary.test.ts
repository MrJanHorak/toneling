import { validHandle } from '../account/community'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import { SharingLabel } from './ChallengeLibrary'

vi.mock('../account/database', () => ({ db: null }))

it('distinguishes a private draft from an unavailable status and a listed challenge', () => {
  const label = (status: Parameters<typeof SharingLabel>[0]['status']) =>
    renderToStaticMarkup(createElement(SharingLabel, { status }))
  expect(label(null)).toContain('Status unavailable')
  expect(label(undefined)).toContain('Private')
  expect(label({ published: false, daily: false })).toContain('Pending review')
  expect(label({ published: true, daily: false })).not.toContain('Daily bonus allowed')
  expect(label({ published: true, daily: true })).toContain('Published · Daily bonus allowed')
})

it('links approved aliases only and shows independent remix consent', () => {
  const status = { handle: 'echo_1', daily: false, remix: true, published: false }
  const pending = renderToStaticMarkup(createElement(SharingLabel, { status }))
  expect(pending).not.toContain('href=')
  expect(pending).toContain('Remixes allowed')
  const live = renderToStaticMarkup(createElement(SharingLabel, { status: { ...status, published: true } }))
  expect(live).toContain('href="#/creator/echo_1"')
  expect(live).not.toContain('Daily bonus allowed')
})

it('accepts short aliases without email addresses or route characters', () => {
  expect(validHandle('echo_1')).toBe(true)
  for (const value of ['', 'ab', '3cat', 'Aaa', 'a/b', 'a@b.com', 'x'.repeat(21)]) expect(validHandle(value)).toBe(false)
})
