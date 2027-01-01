import { FeedbackTotals } from '../components/Reactions'
import { CreatorBadges, CreatorProgress } from './CreatorBadges'
import { Badges, WeeklyReward } from './Badges'
import { weekly } from '../game/weekly'
import { localDay } from '../game/daily'
import { readBackup } from '../state/backup'
import { Collections, NextSet } from './Collections'
import { collectionPath } from '../state/discovery'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import { defaultSave, replayChallenge, withAssignmentRound } from '../state/save'
import { useSave } from '../state/store'
import { Community } from './Community'
import { Assigned } from './Assigned'
import { starters, weeklyTheme } from '../game/community'

import { useAccount } from '../account/account'

vi.mock('../account/account', () => ({ useAccount: vi.fn(() => ({ user: null })) }))
vi.mock('../account/community', () => ({}))
vi.mock('../state/store', () => ({ useSave: vi.fn() }))
vi.mock('../rounds/Round', () => ({ Round: () => 'Playing again' }))

it('renders guest discovery and rotates the prompt on Monday', () => {
  vi.mocked(useSave).mockReturnValue(defaultSave())
  const html = renderToStaticMarkup(createElement(Community))
  for (const label of ['Missing note', 'Musical memory', 'Keep the beat', 'Find the mistake', 'Chord detective', 'Daily bonus', 'Favorites', 'How Community works', 'Share with Community']) {
    expect(html).toContain(label)
  }
  expect(weeklyTheme('2026-12-26')).toBe(weeklyTheme('2026-12-27'))
  expect(weeklyTheme('2026-12-27')).not.toBe(weeklyTheme('2026-12-28'))
})

it('keeps studio sets and bonus cards off public creator and original pages', () => {
  vi.mocked(useSave).mockReturnValue(defaultSave())
  for (const props of [{ creator: 'echo_1' }, { source: 'test' }]) {
    const html = renderToStaticMarkup(createElement(Community, props))
    expect(html).toContain('Back to Community')
    expect(html).not.toContain('Toneling studio')
    expect(html).not.toContain('Daily bonus')
  }
})

it('opens a replay from a completed challenge and labels the shared score', () => {
  const code = '1.test.odetectx1.Quiz'
  vi.mocked(useSave).mockReturnValue(defaultSave())
  expect(renderToStaticMarkup(createElement(Assigned, { code }))).toContain('Your first result is the one you can share')
  const first = withAssignmentRound(defaultSave(), code, 3000)
  const render = () => renderToStaticMarkup(createElement(Assigned, { code }))
  vi.mocked(useSave).mockReturnValue(first)
  expect(render()).toContain('Play again')
  expect(render()).not.toContain('Sign in to react')
  expect(renderToStaticMarkup(createElement(Assigned, { code, listingId: 'abc' }))).toContain('Sign in to react')
  const practice = replayChallenge(first, code)
  vi.mocked(useSave).mockReturnValue(practice)
  expect(render()).toContain('Playing again')
  vi.mocked(useSave).mockReturnValue(replayChallenge(practice, code, 5000))
  expect(render()).toContain('Share my first result')
})

it('keeps follows private and separates shared copies from editable collections', () => {
  const codes = ['1.test.odetectx1.Quiz', '1.next.odetectx1.Next']
  const list = { name: 'Week one', codes }
  const save = withAssignmentRound(defaultSave(), codes[0]!, 3000)
  vi.mocked(useSave).mockReturnValue({ ...save, collections: [list], following: ['echo'] })
  expect(renderToStaticMarkup(createElement(Community, { following: true }))).toContain('Unfollow')
  const own = renderToStaticMarkup(createElement(Collections, {}))
  expect(own).toContain('1 of 2 completed')
  expect(own).toContain('Move up')
  expect(own).toContain('Share playable copy')
  expect(renderToStaticMarkup(createElement(NextSet, { code: codes[0]! }))).toContain('#/a/' + codes[1])
  const token = collectionPath(list).split('/').at(-1)!
  const shared = renderToStaticMarkup(createElement(Collections, { token }))
  expect(shared).toContain('Save a private copy')
  expect(shared).not.toContain('Delete collection')
  expect(shared).not.toContain('echo')
  expect(renderToStaticMarkup(createElement(Collections, { token: 'bad' }))).toContain('invalid or incomplete')
})

it('shows round progress and keeps the completion stamp during a replay', () => {
  const code = starters[0]!
  const render = (save: ReturnType<typeof defaultSave>) => {
    vi.mocked(useSave).mockReturnValue(save)
    return renderToStaticMarkup(createElement(Community)).split('</article>')[0]!
  }
  const first = withAssignmentRound(defaultSave(), code, 2500)
  expect(render(first)).toContain('1/3')
  expect(render(first)).not.toContain('✓ Complete')
  const done = withAssignmentRound(withAssignmentRound(first, code, 3000), code, 4000)
  expect(render(done)).toContain('✓ Complete')
  const practice = render(replayChallenge(done, code))
  expect(practice).toContain('Replay 0/3')
  expect(practice).toContain('✓ Complete')
  expect(practice).toContain('aria-hidden="true"')
})

it('shows weekly progress, preserves earned badges and identifies practice links', () => {
  const week = weekly(localDay())
  const one = withAssignmentRound(defaultSave(), week.code, 0, localDay())
  vi.mocked(useSave).mockReturnValue(one)
  const gallery = renderToStaticMarkup(createElement(Community))
  expect(gallery).toContain('#/a/' + week.code)
  expect(gallery).toContain('Continue · 1/3')
  const finished = withAssignmentRound(withAssignmentRound(one, week.code, 0, localDay()), week.code, 0, localDay())
  vi.mocked(useSave).mockReturnValue(readBackup(JSON.stringify(finished)))
  vi.mocked(useAccount).mockReturnValue({ user: { uid: 'u1' } } as ReturnType<typeof useAccount>)
  try {
    expect(renderToStaticMarkup(createElement(Badges))).toContain('2 of 12 earned')
    expect(renderToStaticMarkup(createElement(WeeklyReward, { code: week.code }))).toContain('pin earned')
  } finally {
    vi.mocked(useAccount).mockReturnValue({ user: null } as ReturnType<typeof useAccount>)
  }
  const old = weekly(new Date(Date.parse(week.monday) - 604800000).toISOString().slice(0, 10))
  expect(renderToStaticMarkup(createElement(Assigned, { code: old.code }))).toContain('practice only')
})

it('rewards different weeks of the same theme without duplicating pins', () => {
  const save = defaultSave()
  save.weeks = ['2026-12-28', '2026-11-16', '2026-10-05', '2026-08-24']
  vi.mocked(useSave).mockReturnValue(save)
  vi.mocked(useAccount).mockReturnValue({ user: { uid: 'u1' } } as ReturnType<typeof useAccount>)
  try {
    expect(renderToStaticMarkup(createElement(Badges))).toContain('2 of 12 earned · 4 weeks completed')
  } finally {
    vi.mocked(useAccount).mockReturnValue({ user: null } as ReturnType<typeof useAccount>)
  }
})

it('separates private creator recognition from the public gallery and player badges', () => {
  const guest = renderToStaticMarkup(createElement(CreatorBadges))
  expect(guest).toContain('Sign in to check')
  expect(guest).not.toContain('Earned')
  const listing = { id: 'owned', code: starters[0]!, daily: true }
  const render = (checked: boolean, pick?: typeof listing) => renderToStaticMarkup(
    createElement(CreatorProgress, { rows: [listing], pick, checked, cursor: undefined }))
  expect(render(false)).toContain('Bonus unavailable')
  expect(render(true)).not.toContain('Play today')
  expect(render(true, listing)).toContain('#/a/' + listing.code)
  expect(render(true, listing)).toContain('1 of 3')
})

it('shows all three creator totals including categories with no reactions', () => {
  const html = renderToStaticMarkup(createElement(FeedbackTotals, { totals: { love: 7, think: 0, practice: 2 } }))
  for (const label of ['Loved it', 'Made me think', 'Great practice', '>7<', '>0<', '>2<']) expect(html).toContain(label)
})
