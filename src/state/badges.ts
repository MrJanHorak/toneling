import type { Listing } from '../account/community'
import { LESSON_GOAL } from '../game/path'
import { themes, weekly } from '../game/weekly'
import type { SaveData } from './save'

export function badgeBook(save: SaveData) {
  const titles = new Set(save.weeks.map(date => weekly(date).title))
  const skills = Object.values(save.skills).filter(s => s.rounds > 0).length
  const lessons = Object.values(save.path).filter(n => n >= LESSON_GOAL).length
  return {
    weeklyPins: themes.map(theme => ({ ...theme, earned: titles.has(theme.title) })),
    achievements: [
      { title: 'Opening act', goal: 'Finish a shared or Community challenge', value: Number(save.finishedChallenge), target: 1 },
      { title: 'All-rounder', goal: 'Try all eight scored skills', value: skills, target: 8 },
      { title: 'Trailblazer', goal: 'Complete three lessons', value: lessons, target: 3 },
      { title: 'Seven in a row', goal: 'Build a seven-day Toneling Daily streak', value: save.streak.best, target: 7 },
      { title: 'Regular gig', goal: 'Finish four different weeks', value: save.weeks.length, target: 4 },
      { title: 'Full house', goal: 'Collect every weekly pin', value: titles.size, target: themes.length },
    ],
  }
}

// Separate from portable player achievements. These reflect currently live work.
export function creatorRecognition(rows: Listing[], pick?: Listing) {
  const count = new Set(rows.map(row => row.code)).size
  const featured = pick && rows.find(row => row.daily && row.id === pick.id && row.code === pick.code)
  const awards = [
    { title: 'Debut', goal: 'Publish a challenge', earned: count > 0 },
    { title: 'Set list', goal: 'Publish three different challenges', earned: count >= 3 },
    { title: 'Reimagined', goal: 'Publish a remix', earned: rows.some(row => !!row.source) },
    { title: 'Featured today', goal: 'Have a challenge selected as today’s daily bonus', earned: !!featured },
  ]
  return { count, featured, awards }
}
