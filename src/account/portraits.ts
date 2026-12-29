import { deleteDoc, doc, getDocFromServer, setDoc } from 'firebase/firestore'
import { validHandle } from '../state/discovery'
import { readPortrait, type Portrait } from '../state/profile'
import { db } from './database'

function reference(handle: string) {
  if (!db || !validHandle(handle)) throw Error('Unavailable creator')
  return doc(db, 'portraits', handle)
}

export async function fetchPortrait(handle: string) {
  const snapshot = await getDocFromServer(reference(handle))
  if (!snapshot.exists()) return null
  const portrait = readPortrait(snapshot.data())
  if (!portrait) throw Error('Unknown portrait style')
  return portrait
}

export async function sharePortrait(handle: string, value: Portrait | null) {
  const ref = reference(handle)
  if (value === null) return deleteDoc(ref)
  const { portrait, look, frame, title, badge } = value
  await setDoc(ref, { portrait, look, frame, title, badge })
}
