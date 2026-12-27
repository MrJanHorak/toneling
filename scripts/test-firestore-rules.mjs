// Run only against the local Firestore emulator; mock tokens are rejected by production.
import assert from 'node:assert/strict'
import { initializeApp, deleteApp } from 'firebase/app'
import { collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs, getFirestore, orderBy, query, runTransaction, serverTimestamp, setDoc, terminate } from 'firebase/firestore'

const host = process.env.FIRESTORE_EMULATOR_HOST
if (!host) throw new Error('Start the Firestore emulator before running this test')
const [hostname, port] = host.split(':')
const projectId = 'demo-toneling'
const apps = []
function client(name, uid) {
  const app = initializeApp({ projectId, apiKey: 'emulator-test' }, name)
  const db = getFirestore(app)
  connectFirestoreEmulator(db, hostname, Number(port), uid ? { mockUserToken: { sub: uid, user_id: uid } } : {})
  apps.push({ app, db })
  return db
}
const denied = async (promise) => assert.rejects(promise, (error) => error.code === 'permission-denied')

try {
  const alice = client('alice-test', 'alice')
  const bob = client('bob-test', 'bob')
  const guest = client('guest-test')
  const path = ['users', 'alice', 'private', 'progress']
  const own = doc(alice, ...path)
  await denied(getDoc(doc(guest, ...path)))
  await denied(setDoc(doc(bob, ...path), { revision: 1, save: '{}' }))
  await denied(setDoc(own, { revision: 3, save: '{}' }))
  await setDoc(own, { revision: 1, save: '{"version":1}' })
  assert.equal((await getDoc(own)).data().revision, 1)
  await denied(getDoc(doc(bob, ...path)))
  await denied(setDoc(own, { revision: 1, save: '{}' }))
  await denied(setDoc(own, { revision: 2, save: '{}', extra: true }))
  await setDoc(own, { revision: 2, save: '{"version":1}' })

  const library = ['users', 'alice', 'challenges']
  const challenge = doc(collection(alice, ...library))
  const code = '1.x7f3q2.k2x3-r1simplex2.Week%203'
  const challengeData = { code, createdAt: serverTimestamp() }
  await denied(setDoc(doc(guest, ...library, 'guest-write'), challengeData))
  await denied(setDoc(doc(bob, ...library, 'other-write'), challengeData))
  await denied(setDoc(doc(alice, ...library, 'invalid-size'), { ...challengeData, code: 'x'.repeat(1101) }))
  await denied(setDoc(doc(alice, ...library, 'invalid-extra'), { ...challengeData, students: [] }))
  await denied(setDoc(doc(alice, ...library, 'invalid-time'), { ...challengeData, createdAt: new Date(0) }))
  await runTransaction(alice, async (tx) => { tx.set(challenge, challengeData) })
  const saved = await getDocs(query(collection(alice, ...library), orderBy('createdAt', 'desc')))
  assert.equal(saved.size, 1)
  assert.equal(saved.docs[0].data().code, code)
  await denied(getDocs(collection(bob, ...library)))
  await denied(getDoc(doc(guest, ...library, challenge.id)))
  await denied(deleteDoc(doc(bob, ...library, challenge.id)))
  await denied(setDoc(challenge, { ...challengeData, code: `${code}2` }))
  await runTransaction(alice, async (tx) => { tx.delete(challenge) })
  assert.equal((await getDoc(challenge)).exists(), false)
  console.log('Firestore rules: progress and challenge ownership, schema, revisions, and library lifecycle passed')
} finally {
  await Promise.all(apps.map(async ({ app, db }) => { await terminate(db); await deleteApp(app) }))
}
