// Run only against the local Firestore emulator; mock tokens are rejected by production.
import assert from 'node:assert/strict'
import { initializeApp, deleteApp } from 'firebase/app'
import { increment, documentId, startAfter, where, writeBatch, limit, collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs, getFirestore, orderBy, query, runTransaction, serverTimestamp, setDoc, terminate } from 'firebase/firestore'

const host = process.env.FIRESTORE_EMULATOR_HOST
if (!host) throw new Error('Start the Firestore emulator before running this test')
const [hostname, port] = host.split(':')
if (!['127.0.0.1', 'localhost'].includes(hostname)) throw new Error('Use a loopback emulator only')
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
  const carol = client('carol-test', 'carol')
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
  const id = challenge.id
  const sub = doc(alice, 'submissions', id)
  const listing = doc(alice, 'community', id)
  async function reserve(client, uid, handle) {
    const batch = writeBatch(client)
    batch.set(doc(client, 'users', uid, 'private', 'creator'), { handle })
    batch.set(doc(client, 'handles', handle), { uid })
    await batch.commit()
  }
  const publicData = { code, daily: true, handle: 'echo_1', createdAt: serverTimestamp() }
  await denied(setDoc(sub, { ...publicData, uid: 'alice' }))
  await reserve(alice, 'alice', 'echo_1')
  const portrait = doc(alice, 'portraits', 'echo_1')
  const publicLook = { portrait: 'mint', look: 'frost', frame: 'stars', title: 'rhythm', badge: 6 }
  await denied(setDoc(doc(guest, 'portraits', 'echo_1'), publicLook))
  await denied(setDoc(doc(bob, 'portraits', 'echo_1'), publicLook))
  await denied(setDoc(doc(alice, 'portraits', 'other'), publicLook))
  await setDoc(portrait, publicLook)
  assert.deepEqual((await getDoc(doc(guest, 'portraits', 'echo_1'))).data(), publicLook)
  const layered = { ...publicLook, look: { ears: 'frost', head: 'cap', eyes: 'sun', neck: 'scarf', clip: 'bloom' } }
  await setDoc(portrait, layered)
  assert.deepEqual((await getDoc(doc(guest, 'portraits', 'echo_1'))).data(), layered)
  await denied(setDoc(doc(bob, 'portraits', 'echo_1'), layered))
  for (const look of [{ head: 'cap', ears: 'crown' }, { head: 'cap', uid: 'alice' }, { neck: 'scarf' }, ['sun', 'leaf']]) {
    await denied(setDoc(portrait, { ...publicLook, look }))
  }
  await denied(getDocs(collection(guest, 'portraits')))
  for (const change of [{ uid: 'alice' }, { title: 'free text' }, { frame: 'bad' }, { look: 'bad' }, { badge: 12 }, { badge: 2.5 }]) {
    await denied(setDoc(portrait, { ...publicLook, ...change }))
  }
  await setDoc(portrait, { ...publicLook, badge: -1 })
  await denied(deleteDoc(doc(bob, 'portraits', 'echo_1')))
  await deleteDoc(portrait)
  assert.equal((await getDoc(doc(guest, 'portraits', 'echo_1'))).exists(), false)
  await denied(setDoc(sub, { ...publicData, uid: 'alice', handle: '' }))
  await denied(setDoc(sub, { code, daily: true, uid: 'alice', createdAt: serverTimestamp() }))
  const blank = doc(alice, ...library, 'blank')
  const emptyCode = '1.x7f3q2.k2x3.'
  await setDoc(blank, { ...challengeData, code: emptyCode })
  await denied(setDoc(doc(alice, 'submissions', 'blank'), { ...publicData, code: emptyCode, uid: 'alice' }))
  await deleteDoc(blank)
  await denied(setDoc(sub, { ...publicData, uid: 'alice', code: 'wrong' }))
  await setDoc(sub, { ...publicData, uid: 'alice' })
  await denied(getDoc(doc(bob, 'submissions', id)))
  await denied(getDoc(doc(guest, 'submissions', id)))
  await denied(setDoc(listing, publicData))
  await denied(deleteDoc(challenge))
  await denied(setDoc(doc(bob, 'moderators', 'bob'), {}))
  const role = await fetch('http://' + host + '/v1/projects/demo-toneling/databases/(default)/documents/moderators/reviewer', {
    method: 'PATCH', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }, body: '{"fields":{}}'
  })
  assert.ok(role.ok)
  const reviewer = client('reviewer', 'reviewer')
  const ownDraft = doc(collection(reviewer, 'users', 'reviewer', 'challenges'))
  const ownSubmission = doc(reviewer, 'submissions', ownDraft.id)
  const ownListing = doc(reviewer, 'community', ownDraft.id)
  await setDoc(ownDraft, challengeData)
  await reserve(reviewer, 'reviewer', 'staff_one')
  await setDoc(ownSubmission, { ...publicData, uid: 'reviewer', handle: 'staff_one' })
  await denied(setDoc(ownListing, { ...publicData, handle: 'staff_one' }))
  await deleteDoc(ownSubmission)
  await deleteDoc(ownDraft)
  const publication = doc(reviewer, 'community', id)
  await denied(setDoc(publication, { ...publicData, daily: false }))
  await denied(setDoc(publication, { ...publicData, uid: 'alice' }))
  await denied(setDoc(publication, { ...publicData, code: 'different' }))
  await setDoc(publication, publicData)
  assert.equal((await getDoc(doc(guest, 'community', id))).data().code, code)
  await denied(getDocs(collection(guest, 'community')))
  await denied(getDocs(query(collection(guest, 'community'), limit(41))))
  const drafts = Array.from({ length: 19 }, (_, i) => 'draft' + i)
  const saves = writeBatch(alice)
  for (const draft of drafts) saves.set(doc(alice, ...library, draft), challengeData)
  await saves.commit()
  const ids = [id, ...drafts]
  for (let i = 0; i < ids.length; i += 8) {
    const lookup = query(collection(alice, 'submissions'), where('uid', '==', 'alice'),
      where(documentId(), 'in', ids.slice(i, i + 8)), limit(20))
    assert.equal((await getDocs(lookup)).size, i === 0 ? 1 : 0)
  }
  const mine = query(collection(alice, 'submissions'), where('uid', '==', 'alice'),
    where(documentId(), 'in', [id, drafts[0]]), limit(20))
  assert.equal((await getDocs(mine)).size, 1)
  await denied(getDocs(query(collection(bob, 'submissions'), where('uid', '==', 'alice'),
    where(documentId(), 'in', [id]), limit(20))))
  const visible = query(collection(alice, 'community'), where(documentId(), 'in', [id]), limit(20))
  assert.equal((await getDocs(visible)).size, 1)
  const newest = query(collection(guest, 'community'), orderBy('createdAt', 'desc'), limit(40))
  const page = await getDocs(newest)
  assert.equal(page.docs[0].id, id)
  assert.equal((await getDocs(query(newest, startAfter(page.docs[0])))).size, 0)
  const createdAt = page.docs[0].get('createdAt')
  assert.equal((await getDocs(query(newest, where('createdAt', '<', createdAt)))).size, 0)
  assert.equal((await getDocs(query(newest, where('createdAt', '<', new Date(createdAt.toMillis() + 1000))))).size, 1)
  await denied(deleteDoc(doc(bob, 'community', id)))
  await denied(deleteDoc(sub))
  const report = doc(bob, 'reports', id)
  await setDoc(report, { createdAt: serverTimestamp() })
  await denied(getDoc(doc(alice, 'reports', id)))
  await denied(setDoc(report, { createdAt: serverTimestamp() }))
  await getDocs(collection(reviewer, 'reports'))
  await deleteDoc(doc(reviewer, 'reports', id))
  await getDocs(query(collection(alice, 'submissions'), where('uid', '==', 'alice')))
  // Reactions are account-private. Only a creator can read the totals.
  const totals = doc(alice, 'feedback', id)
  const vote = doc(bob, 'users', 'bob', 'reactions', id)
  const react = (client, uid, choice, love, think, practice, publishedAt = createdAt) => {
    const change = writeBatch(client)
    const ref = doc(client, 'users', uid, 'reactions', id)
    if (choice) change.set(ref, { choice, publishedAt })
    else change.delete(ref)
    change.set(doc(client, 'feedback', id), {
      love: increment(love), think: increment(think), practice: increment(practice),
    }, { merge: true })
    return change.commit()
  }
  await denied(react(guest, 'bob', 'love', 1, 0, 0))
  await denied(react(alice, 'alice', 'love', 1, 0, 0))
  await denied(react(bob, 'alice', 'love', 1, 0, 0))
  await denied(react(bob, 'bob', 'invalid', 0, 0, 0))
  await denied(react(bob, 'bob', 'love', 2, 0, 0))
  await denied(setDoc(vote, { choice: 'love', publishedAt: createdAt }))
  await denied(setDoc(doc(bob, 'feedback', id), { love: 1, think: 0, practice: 0 }))
  await react(bob, 'bob', 'love', 1, 0, 0)
  assert.equal((await getDoc(vote)).get('choice'), 'love')
  await denied(getDoc(doc(alice, 'users', 'bob', 'reactions', id)))
  await denied(getDoc(doc(bob, 'feedback', id)))
  await denied(getDoc(doc(guest, 'feedback', id)))
  await denied(getDocs(collection(alice, 'feedback')))
  await denied(react(bob, 'bob', 'love', 1, 0, 0))
  await denied(react(bob, 'bob', 'think', 0, 1, 0))
  await react(bob, 'bob', 'think', -1, 1, 0)
  assert.deepEqual((await getDoc(totals)).data(), { love: 0, think: 1, practice: 0 })
  // Another player can react concurrently without reading creator totals.
  const carolVote = doc(carol, 'users', 'carol', 'reactions', id)
  await Promise.all([
    runTransaction(carol, async tx => {
      assert.equal((await tx.get(carolVote)).exists(), false)
      tx.set(carolVote, { choice: 'love', publishedAt: createdAt })
      tx.set(doc(carol, 'feedback', id), {
        love: increment(1), think: increment(0), practice: increment(0),
      }, { merge: true })
    }),
    react(bob, 'bob', 'practice', 0, -1, 1),
  ])
  assert.deepEqual((await getDoc(totals)).data(), { love: 1, think: 0, practice: 1 })
  await react(carol, 'carol', '', -1, 0, 0)
  await react(bob, 'bob', 'think', 0, 1, -1)
  await denied(deleteDoc(vote))
  await react(bob, 'bob', '', 0, -1, 0)
  assert.equal((await getDoc(vote)).exists(), false)
  await react(bob, 'bob', 'practice', 0, 0, 1)
  await denied(deleteDoc(totals))
  await denied(deleteDoc(listing))
  const batch = writeBatch(alice)
  batch.delete(totals)
  batch.delete(listing)
  batch.delete(sub)
  await batch.commit()
  assert.equal((await getDoc(listing)).exists(), false)
  await denied(react(bob, 'bob', 'think', 0, 1, 0))
  await setDoc(sub, { ...publicData, uid: 'alice' })
  assert.equal((await getDocs(mine)).size, 1)
  assert.equal((await getDocs(visible)).size, 0)
  const pending = writeBatch(alice)
  pending.delete(doc(alice, 'feedback', id))
  pending.delete(listing)
  pending.delete(sub)
  await pending.commit()
  assert.equal((await getDoc(challenge)).exists(), true)
  await runTransaction(alice, async (tx) => { tx.delete(challenge) })
  assert.equal((await getDoc(challenge)).exists(), false)
  // Exercise the real page boundary on both queues, including stale reports.
  const extra = ['older-a', 'older-b']
  for (const draft of extra) await setDoc(doc(alice, ...library, draft), challengeData)
  for (const key of [...drafts, ...extra]) {
    await setDoc(doc(alice, 'submissions', key), { ...publicData, uid: 'alice' })
    await setDoc(doc(reviewer, 'community', key), publicData)
    await setDoc(doc(bob, 'reports', key), { createdAt: serverTimestamp() })
  }
  for (const name of ['submissions', 'reports']) {
    const queue = query(collection(reviewer, name), orderBy('createdAt', 'desc'), limit(20))
    const first = await getDocs(queue)
    const second = await getDocs(query(queue, startAfter(first.docs.at(-1))))
    assert.equal(first.size, 20)
    assert.equal(second.size, 1)
    assert.equal(new Set([...first.docs, ...second.docs].map(d => d.id)).size, 21)
  }
  const stale = writeBatch(alice)
  stale.delete(doc(alice, 'community', extra[0]))
  stale.delete(doc(alice, 'submissions', extra[0]))
  await stale.commit()
  const matches = await getDocs(query(collection(reviewer, 'submissions'), where(documentId(), 'in', extra), limit(20)))
  assert.equal(matches.size, 1)
  const removal = writeBatch(reviewer)
  for (const name of ['community', 'submissions', 'reports']) removal.delete(doc(reviewer, name, extra[1]))
  await removal.commit()
  assert.ok((await getDoc(doc(alice, ...library, extra[1]))).exists())
  const credit = { ...publicData, handle: 'echo_1', remix: true }
  const identity = doc(alice, 'users', 'alice', 'private', 'creator')
  await setDoc(challenge, challengeData)
  await setDoc(sub, { ...credit, uid: 'alice' })
  await denied(getDoc(doc(guest, 'handles', credit.handle)))
  await denied(getDoc(doc(bob, 'users', 'alice', 'private', 'creator')))
  await denied(setDoc(identity, { handle: 'new_name' }))
  const duplicate = writeBatch(bob)
  duplicate.set(doc(bob, 'handles', credit.handle), { uid: 'bob' })
  duplicate.set(doc(bob, 'users', 'bob', 'private', 'creator'), { handle: credit.handle })
  await denied(duplicate.commit())
  assert.equal((await getDoc(doc(bob, 'users', 'bob', 'private', 'creator'))).exists(), false)
  await denied(setDoc(publication, { ...credit, remix: false }))
  await denied(setDoc(publication, { ...credit, handle: 'fake' }))
  await setDoc(publication, credit)
  assert.equal((await getDoc(totals)).exists(), false)
  await denied(react(bob, 'bob', 'love', 1, 0, 0))
  const newVersion = (await getDoc(listing)).get('createdAt')
  await react(bob, 'bob', 'love', 1, 0, 0, newVersion)
  assert.deepEqual((await getDoc(totals)).data(), { love: 1, think: 0, practice: 0 })
  const owned = await getDocs(query(collection(alice, 'submissions'), where('uid', '==', 'alice'), limit(20)))
  assert.ok(owned.docs.some(d => d.id === id))
  await denied(getDocs(query(collection(bob, 'submissions'), where('uid', '==', 'alice'), limit(20))))
  const approved = await getDocs(query(collection(alice, 'community'),
    where(documentId(), 'in', owned.docs.map(d => d.id)), limit(20)))
  assert.ok(approved.docs.some(d => d.id === id))
  const profile = await getDocs(query(collection(guest, 'community'), where('handle', '==', credit.handle), limit(40)))
  assert.ok(profile.docs.some(d => d.id === id))
  const followed = await getDocs(query(collection(guest, 'community'), where('handle', 'in', [credit.handle, 'another']), limit(40)))
  assert.deepEqual(followed.docs.map(d => d.id), profile.docs.map(d => d.id))
  assert.equal(profile.docs[0].get('uid'), undefined)
  const draft = doc(bob, 'users', 'bob', 'challenges', 'remixed')
  const adapted = { ...challengeData, code: '1.copy.s1x1.Variation', source: id }
  await denied(setDoc(draft, { ...adapted, source: drafts[1] }))
  await denied(setDoc(draft, { ...adapted, code }))
  await setDoc(draft, adapted)
  const remixSub = doc(bob, 'submissions', 'remixed')
  await reserve(bob, 'bob', 'second_creator')
  const remixData = { ...adapted, daily: false, handle: 'second_creator' }
  await denied(setDoc(remixSub, { ...remixData, uid: 'bob', handle: credit.handle }))
  await denied(setDoc(remixSub, { ...remixData, uid: 'bob', source: '' }))
  await setDoc(remixSub, { ...remixData, uid: 'bob' })
  const remixListing = doc(reviewer, 'community', 'remixed')
  await denied(setDoc(remixListing, { ...remixData, source: '' }))
  await setDoc(remixListing, remixData)
  await deleteDoc(remixListing)
  const removeLive = writeBatch(reviewer)
  removeLive.delete(doc(reviewer, 'feedback', id))
  removeLive.delete(publication)
  await removeLive.commit()
  await deleteDoc(vote)
  await denied(setDoc(remixListing, remixData))
  await denied(setDoc(doc(bob, 'users', 'bob', 'challenges', 'late'), adapted))
  console.log('Firestore rules: progress, library, moderation, daily consent, page limits, withdrawals, creator reservations, reactions and remix attribution passed')
} finally {
  await Promise.all(apps.map(async ({ app, db }) => { await terminate(db); await deleteApp(app) }))
}
