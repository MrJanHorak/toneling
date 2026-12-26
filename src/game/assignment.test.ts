import { describe, expect, it } from 'vitest'
import { assignmentTotals, defaultSave, parseSave, withAssignmentRound } from '../state/save'
import { MAX_ASSIGNED, assignmentPrompts, decodeAssignment, encodeAssignment } from './assignment'
import type { Assignment } from './assignment'
import { LEVEL_CHOICES } from './levels'
import type { Skill } from './prompts'
import { assignmentText } from './share'

const week: Assignment = {
  seed: 'x7f3q2',
  title: 'Week 3: “terços” & 6/8 (part 1.) 100% 🎵',
  parts: [{ skill: 'key', level: '2', count: 3 }, { skill: 'rhythm', level: '1simple', count: 2 }],
}

describe('assignment links', () => {
  it('survive the trip, whatever the title', () => {
    const code = encodeAssignment(week)
    expect(code).toMatch(/^1\.x7f3q2\.k2x3-r1simplex2\.[A-Za-z0-9%]+$/)
    expect(decodeAssignment(code)).toEqual(week)
    expect(decodeAssignment(encodeAssignment({ ...week, title: '' }))).toEqual({ ...week, title: '' })
  })

  // A changed code would silently alter assignments teachers have already sent out.
  it('keeps published codes', () => {
    const codes = Object.fromEntries(Object.entries(LEVEL_CHOICES).map(([skill, c]) => [skill, c.map((x) => x.code).join(' ')]))
    expect(codes).toEqual({
      key: '1 2 3',
      rhythm: '1mixed 1simple 1compound 2mixed 2simple 2compound 3mixed 3simple 3compound',
      sequence: '0 1 2 3',
      unmask: '1 2 3',
      atlas: '',
      tuner: '1 2 3',
      odd: 'sound chord rhythm tune',
    })
    expect(decodeAssignment('1.abc.k1x1-r1mixedx1-s0x1-u1x1-ax1-t1x1-osoundx1.')!.parts.map((p) => p.skill)).toEqual([
      'key', 'rhythm', 'sequence', 'unmask', 'atlas', 'tuner', 'odd',
    ])
  })

  it('refuses damaged or made-up links', () => {
    const good = encodeAssignment(week)
    for (const bad of [
      '', 'a', '1', '1.x', '1.x7.', `2${good.slice(1)}`, '1.x7.k9x1.', '1.x7.z1x1.', '1.x7.k1x0.', '1.x7.k1x99.',
      '1.x7.k1.', '1.x7.k1x2-.', '1.X7.k1x1.', '1.x7.k1x1.%E2%80', '1.x7.k1x1.a.b', `1.x7.k1x${MAX_ASSIGNED}-k1x1.`,
      '1.__proto__.k1x1.', '1.x7.k1x1x1.',
    ]) expect(decodeAssignment(bad), bad).toBeNull()
  })

  it('gives everyone the same rounds at every level', () => {
    for (const [skill, choices] of Object.entries(LEVEL_CHOICES)) for (const { code } of choices) {
      const a: Assignment = { seed: 'abc', title: '', parts: [{ skill: skill as Skill, level: code, count: 3 }] }
      const prompts = assignmentPrompts(a)
      expect(prompts.map((p) => p.skill)).toEqual([skill, skill, skill])
      expect(new Set(prompts.map((p) => p.id)).size).toBe(3)
      expect(assignmentPrompts(decodeAssignment(encodeAssignment(a))!)).toEqual(prompts)
    }
  })

  it('remembers progress per link', () => {
    const code = encodeAssignment(week)
    let d = withAssignmentRound(defaultSave(), code, 4000)
    d = withAssignmentRound(d, '1.other.ax1.', 100)
    d = withAssignmentRound(d, code, 3000)
    expect(assignmentTotals(d, code)).toEqual([4000, 3000])
    expect(assignmentTotals(d, 'unknown')).toEqual([])
    expect(parseSave(JSON.stringify(d))).toEqual(d)
    expect(parseSave('{"assignments":[{"code":"nope","totals":[1]},{"code":7},null]}').assignments).toEqual([])
  })

  it('writes a result a teacher can read', () => {
    const text = assignmentText({ title: 'Week 3', name: ' Ada ', totals: [5000, 2500], skills: ['key', 'rhythm'] })
    expect(text).toBe('Toneling assignment: Week 3\nAda\n7,500 / 10,000\n🎹 🟩🟩🟩🟩🟩 5,000\n🥁 🟩🟩🟩⬛⬛ 2,500')
  })
})
