// Run only against the local Firestore emulator; mock tokens are rejected by production.
import assert from 'node:assert/strict'
import { initializeApp, deleteApp } from 'firebase/app'
import { connectFirestoreEmulator, doc, getDoc, getFirestore, setDoc, terminate } from 'firebase/firestore'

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
  console.log('Firestore rules: owner access, cross-user denial, guest denial, schema and revisions passed')
} finally {
  await Promise.all(apps.map(async ({ app, db }) => { await terminate(db); await deleteApp(app) }))
}
