import { LIBRARY_PAGE } from './community'
import { type QueryDocumentSnapshot, limit, startAfter, collection, doc, getDocsFromServer, orderBy, query, runTransaction, serverTimestamp } from 'firebase/firestore'
import { namedChallenge, decodeAssignment, type Assignment } from '../game/assignment'
import { db } from './database'

export interface SavedChallenge {
  source?: string
  id: string
  code: string
  assignment: Assignment
}

function challengeCollection(uid: string) {
  if (!db) throw new Error('Accounts are not configured')
  return collection(db, 'users', uid, 'challenges')
}

export async function listChallenges(uid: string, after?: QueryDocumentSnapshot) {
  const newest = query(challengeCollection(uid), orderBy('createdAt', 'desc'), limit(LIBRARY_PAGE))
  const snapshots = await getDocsFromServer(after ? query(newest, startAfter(after)) : newest)
  const rows = snapshots.docs.flatMap((snapshot) => {
    const code = snapshot.data().code
    if (typeof code !== 'string') return []
    const assignment = decodeAssignment(code)
    return assignment ? [{ id: snapshot.id, code, assignment, source: snapshot.get('source') as string | undefined }] : []
  })
  return { rows, cursor: snapshots.size === LIBRARY_PAGE ? snapshots.docs.at(-1) : undefined }
}

export async function saveChallenge(uid: string, code: string, source = ''): Promise<SavedChallenge> {
  const assignment = decodeAssignment(code)
  if (!db || !assignment || !namedChallenge(assignment.title)) throw new Error('Cannot save this challenge')
  const ref = doc(challengeCollection(uid))
  await runTransaction(db, async (tx) => {
    tx.set(ref, { code, ...(source && { source }), createdAt: serverTimestamp() })
  })
  return { id: ref.id, code, assignment, source }
}

export async function deleteChallenge(uid: string, id: string) {
  if (!db) throw new Error('Accounts are not configured')
  const ref = doc(challengeCollection(uid), id)
  await runTransaction(db, async (tx) => { tx.delete(ref) })
}
