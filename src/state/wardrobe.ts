import { LESSON_GOAL } from '../game/path'
import type { SaveData } from './save'

export const looks = {
  classic: { name: 'Classic', goal: 'Your original Toneling', target: 0, count: () => 0 },
  headphones: { name: 'Studio headphones', goal: 'Score your first skill', target: 1, count: skillsPlayed },
  scarf: { name: 'Tour scarf', goal: 'Finish a Community or shared challenge', target: 1,
    count: (save: SaveData) => Number(save.finishedChallenge) },
  beret: { name: 'Jazz beret', goal: 'Complete a learning path lesson', target: 1,
    count: (save: SaveData) => Object.values(save.path).filter(n => n >= LESSON_GOAL).length },
  cap: { name: 'Road crew cap', goal: 'Try five scored skills', target: 5, count: skillsPlayed },
  beanie: { name: 'Beat beanie', goal: 'Play ten scored rhythm rounds', target: 10,
    count: (save: SaveData) => save.skills.rhythm.rounds },
  crown: { name: 'Encore crown', goal: 'Reach a three-day Daily Practice streak', target: 3,
    count: (save: SaveData) => save.streak.best },
}

function skillsPlayed(save: SaveData) {
  return Object.values(save.skills).filter(skill => skill.rounds > 0).length
}

export type Look = keyof typeof looks
export const lookIds = Object.keys(looks) as Look[]

export function canWear(save: SaveData, id: unknown): id is Look {
  if (typeof id !== 'string' || !Object.hasOwn(looks, id)) return false
  const look = looks[id as Look]
  return look.count(save) >= look.target
}

export function wear(save: SaveData, id: Look): SaveData {
  return canWear(save, id) ? { ...save, look: id } : save
}
