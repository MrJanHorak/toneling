import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { assignmentPrompts, decodeAssignment } from '../game/assignment'
import { DailyMode } from './DailyMode'
import { RoundHelp } from './RoundHelp'

function help(part: string, daily = false) {
  const prompt = assignmentPrompts(decodeAssignment('1.test.' + part + 'x1.Help')!)[0]!
  return renderToStaticMarkup(createElement(DailyMode, { value: daily }, createElement(RoundHelp, { prompt })))
}

it.each([
  ['sgap', 'Missing Note', 'empty slot'],
  ['smemory', 'Musical Memory', 'three notes'],
  ['rpulse', 'Keep the Beat', 'eight steady beats'],
  ['odetect', 'Chord Detective', 'diminished'],
  ['omistake', 'Find the Mistake', 'Original and Changed'],
])('names the %s variant and explains its actual controls', (level, title, cue) => {
  const html = help(level)
  expect(html).toContain('How to play ' + title)
  expect(html).toContain(cue)
})

it('reserves directional atlas clues for guided practice', () => {
  expect(help('a')).toContain('direction and distance')
  expect(help('a', true)).not.toContain('direction and distance')
  expect(help('a', true)).toContain('four tries')
  expect(help('k2', true)).toContain('after two misses')
})
