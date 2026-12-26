import type { Skill } from '../game/prompts'
import type { ScoredSkill } from '../game/result'

/** `score` is the sub-skill whose accuracy stands for the mode. */
export const SKILLS: Record<Skill, { name: string; pitch: string; score: ScoredSkill }> = {
  key: { name: 'Key Wheel', pitch: 'Hear a tune, find its home on the circle of fifths.', score: 'key' },
  rhythm: { name: 'Rhythm Tap-Back', pitch: 'Hear a groove, tap it back, see every millisecond.', score: 'rhythm' },
  sequence: { name: 'Sequence & Contour', pitch: 'Follow a melody by shape, then by scale degree.', score: 'sequence' },
  unmask: { name: 'Stem Unmask', pitch: 'Start with only the drums. Name the beat, then the key, as the band joins in.', score: 'meter' },
  atlas: { name: 'Tune Atlas', pitch: 'Hear a tune, then pin the country it comes from on the world map.', score: 'origin' },
  tuner: { name: 'Pitch-Shift Tuner', pitch: 'The melody got knocked out of tune. Slide it back by ear.', score: 'tuning' },
  odd: { name: 'Odd-Sound-Out', pitch: 'Five clips, and one doesn’t belong. Find it.', score: 'oddity' },
}
export const SKILL_IDS = Object.keys(SKILLS) as Skill[]
