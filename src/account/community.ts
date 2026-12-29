import { validHandle } from '../state/discovery'
import { bonusCutoff, selectBonus } from '../game/community'
import { type Timestamp, documentId, type QueryDocumentSnapshot, startAfter, deleteDoc, collection, doc, getDocFromServer, getDocsFromServer, limit, orderBy, query, serverTimestamp, setDoc, where, writeBatch } from 'firebase/firestore'
import { db } from './database'
import { decodeAssignment, namedChallenge } from '../game/assignment'

export interface Credit { handle?: string; source?: string; remix?: boolean }
export interface Listing extends Credit { publishedAt?: Timestamp; id: string; code: string; daily: boolean }
export { validHandle } from '../state/discovery'
export const validId = (id: string) => /^[a-zA-Z0-9_-]{1,128}$/.test(id)

function credit(data: Credit) {
  return { handle: data.handle ?? '', source: data.source ?? '', remix: data.remix === true }
}

export async function creatorName(uid: string) {
  const record = await getDocFromServer(doc(database(), 'users', uid, 'private', 'creator'))
  return String(record.get('handle') ?? '')
}

export async function followingPage(handles: string[], after?: QueryDocumentSnapshot): Promise<ListingPage> {
  if (!handles.length) return { rows: [] }
  const base = query(collection(database(), 'community'), where('handle', 'in', handles), limit(PAGE_SIZE))
  const { docs } = await getDocsFromServer(after ? query(base, startAfter(after)) : base)
  return { rows: decodeListings(docs), cursor: docs.length === PAGE_SIZE ? docs.at(-1) : undefined }
}

export async function creatorPage(handle: string, after?: QueryDocumentSnapshot): Promise<ListingPage> {
  if (!validHandle(handle)) throw Error('Invalid alias')
  const base = query(collection(database(), 'community'), where('handle', '==', handle), limit(PAGE_SIZE))
  const { docs } = await getDocsFromServer(after ? query(base, startAfter(after)) : base)
  return { rows: decodeListings(docs), cursor: docs.length === PAGE_SIZE ? docs.at(-1) : undefined }
}

export async function original(id: string): Promise<Listing | null> {
  if (!validId(id)) return null
  const snapshot = await getDocFromServer(doc(database(), 'community', id))
  const data = snapshot.data()
  if (!data || typeof data.code !== 'string' || !decodeAssignment(data.code)) return null
  return { id, publishedAt: data.createdAt, code: data.code, daily: data.daily === true, ...credit(data) }
}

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
    return typeof code === 'string' && decodeAssignment(code) ? [{ id: d.id, publishedAt: d.get('createdAt'), code, daily: daily === true, ...credit(d.data()) }] : []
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
    // A short first page already contains the whole gallery. Avoid reading the
    // same documents again just to exclude today's new submissions.
    pool = cursor
      ? decodeListings((await getDocsFromServer(query(newest, where('createdAt', '<', cutoff)))).docs)
      : rows.filter(row => row.publishedAt!.toMillis() < cutoff.getTime())
  }
  return { rows, cursor, pick: selectBonus(day, pool) }
}

// Keep ID lookups bounded, including when refreshing a library with several loaded pages.
export const LIBRARY_PAGE = 20
// Each missing submission can cost one rules lookup for its private draft.
const STATUS_BATCH = 8
export interface SubmissionStatus extends Credit { published: boolean; daily: boolean }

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
    for (const d of owned) result.set(d.id, { ...credit(d.data()), published: publicIds.has(d.id), daily: d.get('daily') === true })
  }
  return result
}

/** Only match public listings to this account's submissions. A title, playable
 * code or public alias by itself never establishes ownership. */
export async function creatorWorks(uid: string, after?: QueryDocumentSnapshot) {
  const base = query(collection(database(), 'submissions'), where('uid', '==', uid), limit(LIBRARY_PAGE))
  const { docs } = await getDocsFromServer(after ? query(base, startAfter(after)) : base)
  const owned = new Map(docs.map(d => [d.id, d.get('code')]))
  const live = await matching('community', [...owned.keys()])
  const rows = decodeListings(live).filter(item => owned.get(item.id) === item.code)
  return { rows, cursor: docs.length === LIBRARY_PAGE ? docs.at(-1) : undefined }
}

export async function reserveUsername(uid: string, handle: string) {
  if (!validHandle(handle)) throw Error('Invalid username')
  const store = database()
  const batch = writeBatch(store)
  batch.set(doc(store, 'users', uid, 'private', 'creator'), { handle })
  batch.set(doc(store, 'handles', handle), { uid })
  await batch.commit()
}

function checkSubmission({ code, handle }: Listing) {
  const challenge = decodeAssignment(code)
  if (!challenge || !namedChallenge(challenge.title) || !handle || !validHandle(handle)) {
    throw Error('A title and creator username are required')
  }
}

export async function submit(uid: string, item: Listing) {
  checkSubmission(item)
  const { id, code, daily } = item
  if (item.handle !== await creatorName(uid)) throw Error('Check your username')
  await setDoc(doc(database(), 'submissions', id), { uid, code, daily, ...credit(item), createdAt: serverTimestamp() })
}

export async function withdraw(id: string, removeReport = false) {
  const store = database()
  const batch = writeBatch(store)
  batch.delete(doc(store, 'feedback', id))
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
    return { ...credit(draft?.data() ?? {}), id, code: String(code ?? ''), daily: daily === true, published: published.has(id),
      own: uid === author, missing: !draft }
  })
  return { rows, cursor: page.size === LIBRARY_PAGE ? page.docs.at(-1) : undefined }
}

export function publish(item: Listing) {
  const { id, code, daily } = item
  checkSubmission(item)
  return setDoc(doc(database(), 'community', id), { code, daily, ...credit(item), createdAt: serverTimestamp() })
}

export function dismiss(id: string) {
  return deleteDoc(doc(database(), 'reports', id))
}

export function report(id: string) {
  return setDoc(doc(database(), 'reports', id), { createdAt: serverTimestamp() })
}
