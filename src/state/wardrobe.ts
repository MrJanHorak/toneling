import { LESSONS, LESSON_GOAL } from '../game/path'
import type { SaveData } from './save'

// Weekly credit is keyed by the Monday that started the challenge.
const seasons = ['frost', 'bloom', 'sun', 'leaf'] as const
export function seasonalLook(monday: string) {
  return seasons[Math.floor((Number(monday.slice(5, 7)) % 12) / 3)]!
}

function seasonal(name: string, months: string, season: typeof seasons[number]) {
  return {
    name, goal: 'Finish a weekly challenge starting in ' + months, target: 1,
    count: (save: SaveData) => Number(save.weeks.some(day => seasonalLook(day) === season)),
  }
}

export const looks = {
  classic: { name: 'Classic', goal: 'Your original Toneling', target: 0, count: () => 0 },
  headphones: { name: 'Studio headphones', goal: 'Score your first skill', target: 1, count: skillsPlayed },
  scarf: { name: 'Tour scarf', goal: 'Finish a Community or shared challenge', target: 1,
    count: (save: SaveData) => Number(save.finishedChallenge) },
  beret: { name: 'Jazz beret', goal: 'Complete a learning path lesson', target: 1, count: lessonsDone },
  cap: { name: 'Road crew cap', goal: 'Try five scored skills', target: 5, count: skillsPlayed },
  beanie: { name: 'Beat beanie', goal: 'Play ten scored rhythm rounds', target: 10,
    count: (save: SaveData) => save.skills.rhythm.rounds },
  crown: { name: 'Encore crown', goal: 'Reach a three-day Toneling Daily streak', target: 3,
    count: (save: SaveData) => save.streak.best },
  glasses: { name: 'Round wire glasses', goal: 'Play three scored rounds', target: 3, count: totalRounds },
  hearts: { name: 'Heart shades', goal: 'Try three scored skills', target: 3, count: skillsPlayed },
  studio: { name: 'Retro studio frames', goal: 'Play five Tune Atlas rounds', target: 5,
    count: (save: SaveData) => save.skills.origin.rounds },
  monocle: { name: 'Monocle', goal: 'Reach a seven-day Toneling Daily streak', target: 7,
    count: (save: SaveData) => save.streak.best },
  explorer: { name: 'World explorer pin', goal: 'Play ten Tune Atlas rounds', target: 10,
    count: (save: SaveData) => save.skills.origin.rounds },
  baton: { name: 'Conductor’s baton', goal: 'Complete all learning path lessons', target: LESSONS.length,
    count: lessonsDone },
  frost: seasonal('Snowfall earmuffs', 'December to February', 'frost'),
  bloom: seasonal('Blossom clip', 'March to May', 'bloom'),
  sun: seasonal('Sunset shades', 'June to August', 'sun'),
  leaf: seasonal('Maple bow tie', 'September to November', 'leaf'),
}

function skillsPlayed(save: SaveData) {
  return Object.values(save.skills).filter(skill => skill.rounds > 0).length
}

function totalRounds(save: SaveData) {
  return Object.values(save.skills).reduce((sum, skill) => sum + skill.rounds, 0)
}

function lessonsDone(save: SaveData) {
  return Object.values(save.path).filter(n => n >= LESSON_GOAL).length
}

export type Look = keyof typeof looks
export const lookIds = Object.keys(looks) as Look[]

export function canWear(save: SaveData, id: unknown): id is Look {
  if (typeof id !== 'string' || !Object.hasOwn(looks, id)) return false
  const look = looks[id as Look]
  return look.count(save) >= look.target
}

export const layers = { ears: 'Earwear', head: 'Hats & crowns', eyes: 'Eyewear', neck: 'Neckwear', clip: 'Clips' }
export type Layer = keyof typeof layers
export const layerIds = Object.keys(layers) as Layer[]
type Item = Exclude<Look, 'classic'>
export const slot: Record<Item, Layer> = {
  headphones: 'ears', frost: 'ears', beret: 'head', cap: 'head', beanie: 'head', crown: 'head',
  sun: 'eyes', glasses: 'eyes', hearts: 'eyes', studio: 'eyes', monocle: 'eyes',
  scarf: 'neck', leaf: 'neck', bloom: 'clip', explorer: 'clip', baton: 'clip',
}
export const itemsFor = (layer: Layer) => lookIds.filter((id): id is Item => id !== 'classic' && slot[id] === layer)

// Preserve the original wire format for Classic and single items.
type Pieces = Partial<Record<Layer, Item>>
export type OutfitLook = Look | Pieces
export function pieces(look: OutfitLook): Pieces {
  if (typeof look !== 'string') return look
  return look === 'classic' ? {} : { [slot[look]]: look }
}

export function selected(look: OutfitLook) {
  const worn = pieces(look)
  return layerIds.flatMap(layer => worn[layer] ?? [])
}

export function outfitName(look: OutfitLook) {
  return selected(look).map(id => looks[id].name).join(', ') || looks.classic.name
}

export function validLook(value: unknown): value is OutfitLook {
  if (typeof value === 'string') return Object.hasOwn(looks, value)
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const entries = Object.entries(value)
  return entries.length >= 2 && entries.every(([key, id]) =>
    typeof id === 'string' && Object.hasOwn(slot, id) && slot[id as Item] === key)
}

export function compact(worn: Pieces): OutfitLook {
  const items = selected(worn)
  if (items.length < 2) return items[0] ?? 'classic'
  return Object.fromEntries(items.map(id => [slot[id], id]))
}

export function restoreLook(save: SaveData, value: unknown): OutfitLook {
  if (!validLook(value)) return 'classic'
  const worn: Pieces = {}
  for (const id of selected(value)) if (canWear(save, id)) worn[slot[id]] = id
  return compact(worn)
}

export function withItem(look: OutfitLook, id: Item) {
  return compact({ ...pieces(look), [slot[id]]: id })
}

export function removeLayer(save: SaveData, layer: Layer): SaveData {
  const worn = { ...pieces(save.look) }
  delete worn[layer]
  return { ...save, look: compact(worn) }
}

export function wear(save: SaveData, id: Look): SaveData {
  if (!canWear(save, id)) return save
  return { ...save, look: id === 'classic' ? id : withItem(save.look, id) }
}
