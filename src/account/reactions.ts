import { doc, getDocFromServer, increment, runTransaction, type Timestamp } from 'firebase/firestore'
import { db } from './firebase'

export const labels = { love: 'Loved it', think: 'Made me think', practice: 'Great practice' }
export type Reaction = keyof typeof labels
export type Totals = Record<Reaction, number>
export const reactions = Object.keys(labels) as Reaction[]

export function changes(before: Reaction | null, after: Reaction | null): Totals {
  const delta = (key: Reaction) => Number(after === key) - Number(before === key)
  return { love: delta('love'), think: delta('think'), practice: delta('practice') }
}

function selection(data: { publishedAt?: Timestamp; choice?: Reaction } | undefined, publishedAt: Timestamp) {
  return data?.publishedAt?.isEqual(publishedAt) && data.choice && reactions.includes(data.choice) ? data.choice : null
}

export async function loadReaction(uid: string, id: string, publishedAt: Timestamp) {
  if (!db) throw Error('Accounts unavailable')
  const [draft, vote] = await Promise.all([
    getDocFromServer(doc(db, 'users', uid, 'challenges', id)),
    getDocFromServer(doc(db, 'users', uid, 'reactions', id)),
  ])
  return { own: draft.exists(), choice: selection(vote.data(), publishedAt) }
}

// Only the player selection is read. Atomic increments keep creator totals private.
export async function setReaction(uid: string, id: string, publishedAt: Timestamp, choice: Reaction | null) {
  if (!db) throw Error('Accounts unavailable')
  const vote = doc(db, 'users', uid, 'reactions', id)
  const totals = doc(db, 'feedback', id)
  await runTransaction(db, async tx => {
    const before = selection((await tx.get(vote)).data(), publishedAt)
    if (choice === before) return
    const delta = changes(before, choice)
    if (choice) tx.set(vote, { publishedAt, choice })
    else tx.delete(vote)
    tx.set(totals, {
      love: increment(delta.love), think: increment(delta.think), practice: increment(delta.practice),
    }, { merge: true })
  })
}

export async function loadTotals(id: string): Promise<Totals> {
  if (!db) throw Error('Accounts unavailable')
  const data = (await getDocFromServer(doc(db, 'feedback', id))).data()
  return { love: data?.love ?? 0, think: data?.think ?? 0, practice: data?.practice ?? 0 }
}
