import { collection, doc, getDocsFromServer, orderBy, query, runTransaction, serverTimestamp } from 'firebase/firestore'
import { decodeAssignment, type Assignment } from '../game/assignment'
import { db } from './firebase'

export interface SavedChallenge {
  id: string
  code: string
  assignment: Assignment
}

function challengeCollection(uid: string) {
  if (!db) throw new Error('Accounts are not configured')
  return collection(db, 'users', uid, 'challenges')
}

export async function listChallenges(uid: string): Promise<SavedChallenge[]> {
  const snapshots = await getDocsFromServer(query(challengeCollection(uid), orderBy('createdAt', 'desc')))
  return snapshots.docs.flatMap((snapshot) => {
    const code = snapshot.data().code
    if (typeof code !== 'string') return []
    const assignment = decodeAssignment(code)
    return assignment ? [{ id: snapshot.id, code, assignment }] : []
  })
}

export async function saveChallenge(uid: string, code: string): Promise<SavedChallenge> {
  const assignment = decodeAssignment(code)
  if (!db || !assignment) throw new Error('Cannot save this challenge')
  const ref = doc(challengeCollection(uid))
  await runTransaction(db, async (tx) => {
    tx.set(ref, { code, createdAt: serverTimestamp() })
  })
  return { id: ref.id, code, assignment }
}

export async function deleteChallenge(uid: string, id: string) {
  if (!db) throw new Error('Accounts are not configured')
  const ref = doc(challengeCollection(uid), id)
  await runTransaction(db, async (tx) => { tx.delete(ref) })
}
