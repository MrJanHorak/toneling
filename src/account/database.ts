import { doc, getFirestore } from 'firebase/firestore'
import { app } from './firebase'

export { getDocFromServer, runTransaction } from 'firebase/firestore'
export const db = app ? getFirestore(app) : null
export const reference = (uid: string) => doc(db!, 'users', uid, 'private', 'progress')
