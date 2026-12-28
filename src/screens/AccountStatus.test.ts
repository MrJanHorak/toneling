import type { User } from 'firebase/auth'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import { useAccount } from '../account/account'
import { AccountStatus } from './Account'

vi.mock('../account/account', () => ({ useAccount: vi.fn() }))
vi.mock('../account/firebase', () => ({ auth: null, db: null }))

function header(sync: ReturnType<typeof useAccount>['sync']) {
  vi.mocked(useAccount).mockReturnValue({ phase: 'ready', user: { uid: 'player' } as User, sync })
  return renderToStaticMarkup(createElement(AccountStatus, { current: false }))
}

it('keeps the account link stable during routine saves', () => {
  const link = header('saved')
  expect(link).toContain('href="#/account"')
  expect(link).toContain('Account')
  expect(link).not.toMatch(/saved|saving|alert/i)
  expect(header('saving')).toBe(link)
})

it.each(['error', 'conflict'] as const)('flags %s in the account link', (sync) => {
  expect(header(sync)).toContain('Progress needs attention')
})

it('keeps guest navigation separate from signed-in status', () => {
  vi.mocked(useAccount).mockReturnValue({ phase: 'guest', user: null, sync: 'saved' })
  expect(renderToStaticMarkup(createElement(AccountStatus, { current: false }))).toContain('Sign in')
  vi.mocked(useAccount).mockReturnValue({ phase: 'disabled', user: null, sync: 'saved' })
  expect(renderToStaticMarkup(createElement(AccountStatus, { current: false }))).toBe('')
})
