import { bonusCutoff, selectBonus } from '../game/community'
import { type QueryDocumentSnapshot, startAfter, deleteDoc, collection, doc, getDocFromServer, getDocsFromServer, limit, orderBy, query, serverTimestamp, setDoc, where, writeBatch } from 'firebase/firestore'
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

export async function submissions(uid: string) {
  const docs = await getDocsFromServer(query(collection(database(), 'submissions'), where('uid', '==', uid)))
  return docs.docs.map(d => d.id)
}

export function submit(uid: string, item: Listing) {
  const { id, code, daily } = item
  return setDoc(doc(database(), 'submissions', id), { uid, code, daily, createdAt: serverTimestamp() })
}

export async function withdraw(id: string) {
  const store = database()
  const batch = writeBatch(store)
  batch.delete(doc(store, 'community', id))
  batch.delete(doc(store, 'submissions', id))
  await batch.commit()
}

export async function reviewQueue(uid: string) {
  const store = database()
  if (!(await getDocFromServer(doc(store, 'moderators', uid))).exists()) return null
  const docs = await getDocsFromServer(query(collection(store, 'submissions'), orderBy('createdAt', 'desc'), limit(40)))
  const flags = await getDocsFromServer(query(collection(store, 'reports'), limit(40)))
  const byId = new Map(docs.docs.map(d => [d.id, d]))
  const reported = new Set(flags.docs.map(d => d.id))
  const ids = new Set([...reported, ...byId.keys()])
  return Promise.all([...ids].map(async id => {
    const d = byId.get(id) ?? await getDocFromServer(doc(store, 'submissions', id))
    const { code, daily, uid: author } = d.data() ?? {}
    const published = (await getDocFromServer(doc(store, 'community', d.id))).exists()
    return { id: d.id, flagged: reported.has(id), code: String(code), daily: !!daily, published, own: uid === author }
  }))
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
