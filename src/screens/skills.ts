import type { Skill } from '../game/prompts'

export const SKILLS: Record<Skill, { name: string; pitch: string }> = {
  key: { name: 'Key Wheel', pitch: 'Hear a tune, find its home on the circle of fifths.' },
  rhythm: { name: 'Rhythm Tap-Back', pitch: 'Hear a groove, tap it back, see every millisecond.' },
  sequence: { name: 'Sequence & Contour', pitch: 'Follow a melody by shape, then by scale degree.' },
  unmask: { name: 'Stem Unmask', pitch: 'Start with only the drums. Name the beat, then the key, as the band joins in.' },
  atlas: { name: 'Tune Atlas', pitch: 'Hear a tune, then pin the country it comes from on the world map.' },
}
export const SKILL_IDS = Object.keys(SKILLS) as Skill[]
