import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import { defaultSave } from '../state/save'
import { useSave } from '../state/store'
import { UnlockNotice, Wardrobe } from './Wardrobe'

vi.mock('../account/account', () => ({ useAccount: () => ({ user: null }) }))
vi.mock('../state/store', () => ({ useSave: vi.fn(), onAccountChange: vi.fn() }))

it('shows progress and a way to earn each locked item', () => {
  const save = defaultSave()
  save.skills.rhythm.rounds = 4
  vi.mocked(useSave).mockReturnValue(save)
  const html = renderToStaticMarkup(createElement(Wardrobe))
  expect(html).toContain('3 of 30 accessories unlocked')
  expect(html).toContain('Locked · 4/10')
  expect(html).toContain('#/rhythm')
  expect(html).toContain('Earwear')
  expect(html).toContain('How to unlock more accessories (27 locked)')
  expect(html).toContain('Beat beanie')
  expect(renderToStaticMarkup(createElement(UnlockNotice))).toBe('')
})
