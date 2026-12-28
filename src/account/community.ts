import { bonusCutoff, selectBonus } from '../game/community'
import { documentId, type QueryDocumentSnapshot, startAfter, deleteDoc, collection, doc, getDocFromServer, getDocsFromServer, limit, orderBy, query, serverTimestamp, setDoc, where, writeBatch } from 'firebase/firestore'
import { db } from './firebase'
import { decodeAssignment } from '../game/assignment'

export interface Listing { id: string; code: string; daily: boolean }

function database() {
  if (!db) throw new Error('Accounts unavailable')
  return db
}

export interface ListingPage {
  rows: Listing[]
  cursor?: QueryDocumentSnapshot
  pick?: Listing
}

const PAGE_SIZE = 40

function decodeListings(docs: QueryDocumentSnapshot[]): Listing[] {
  return docs.flatMap(d => {
    const { code, daily } = d.data()
    return typeof code === 'string' && decodeAssignment(code) ? [{ id: d.id, code, daily: daily === true }] : []
  })
}

export async function listings(day: string, after?: QueryDocumentSnapshot): Promise<ListingPage> {
  if (!db) return { rows: [] }
  const source = collection(db, 'community')
  const newest = query(source, orderBy('createdAt', 'desc'), limit(PAGE_SIZE))
  const { docs } = await getDocsFromServer(after ? query(newest, startAfter(after)) : newest)
  const rows = decodeListings(docs)
  const cursor = docs.length === PAGE_SIZE ? docs.at(-1) : undefined
  if (after) return { rows, cursor }

  const cutoff = bonusCutoff(day)
  let pool = rows
  if (docs.length && docs[0]!.get('createdAt').toMillis() >= cutoff.getTime()) {
    const frozen = await getDocsFromServer(query(newest, where('createdAt', '<', cutoff)))
    pool = decodeListings(frozen.docs)
  }
  return { rows, cursor, pick: selectBonus(day, pool) }
}

// Keep ID lookups bounded, including when refreshing a library with several loaded pages.
export const LIBRARY_PAGE = 20
// Each missing submission can cost one rules lookup for its private draft.
const STATUS_BATCH = 8
export interface SubmissionStatus { published: boolean; daily: boolean }

async function matching(collectionName: string, ids: string[], uid?: string) {
  if (!ids.length) return []
  const source = collection(database(), collectionName)
  const base = uid ? query(source, where('uid', '==', uid)) : source
  return (await getDocsFromServer(query(base, where(documentId(), 'in', ids), limit(LIBRARY_PAGE)))).docs
}

export async function submissions(uid: string, ids: string[]) {
  const result = new Map<string, SubmissionStatus>()
  for (let i = 0; i < ids.length; i += STATUS_BATCH) {
    const owned = await matching('submissions', ids.slice(i, i + STATUS_BATCH), uid)
    const publicIds = new Set((await matching('community', owned.map(d => d.id))).map(d => d.id))
    for (const d of owned) result.set(d.id, { published: publicIds.has(d.id), daily: d.get('daily') === true })
  }
  return result
}

export function submit(uid: string, item: Listing) {
  const { id, code, daily } = item
  return setDoc(doc(database(), 'submissions', id), { uid, code, daily, createdAt: serverTimestamp() })
}

export async function withdraw(id: string, removeReport = false) {
  const store = database()
  const batch = writeBatch(store)
  batch.delete(doc(store, 'community', id))
  batch.delete(doc(store, 'submissions', id))
  if (removeReport) batch.delete(doc(store, 'reports', id))
  await batch.commit()
}

export async function isModerator(uid: string) {
  return (await getDocFromServer(doc(database(), 'moderators', uid))).exists()
}

export type Queue = 'submissions' | 'reports'
export interface ReviewItem extends Listing { published: boolean; own: boolean; missing: boolean }

export async function reviewQueue(uid: string, queue: Queue, cursor?: QueryDocumentSnapshot) {
  const store = database()
  const newest = query(collection(store, queue), orderBy('createdAt', 'desc'), limit(LIBRARY_PAGE))
  const page = await getDocsFromServer(cursor ? query(newest, startAfter(cursor)) : newest)
  const ids = page.docs.map(d => d.id)
  const [drafts, live] = await Promise.all([
    queue === 'reports' ? matching('submissions', ids) : page.docs,
    matching('community', ids),
  ])
  const byId = new Map(drafts.map(d => [d.id, d]))
  const published = new Set(live.map(d => d.id))
  const rows: ReviewItem[] = ids.map(id => {
    const draft = byId.get(id)
    const { code, daily, uid: author } = draft?.data() ?? {}
    return { id, code: String(code ?? ''), daily: daily === true, published: published.has(id),
      own: uid === author, missing: !draft }
  })
  return { rows, cursor: page.size === LIBRARY_PAGE ? page.docs.at(-1) : undefined }
}

export function publish({ id, code, daily }: Listing) {
  if (!decodeAssignment(code)) throw new Error('Invalid challenge')
  return setDoc(doc(database(), 'community', id), { code, daily, createdAt: serverTimestamp() })
}

export function dismiss(id: string) {
  return deleteDoc(doc(database(), 'reports', id))
}

export function report(id: string) {
  return setDoc(doc(database(), 'reports', id), { createdAt: serverTimestamp() })
}
