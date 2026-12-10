import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { chatThreads, opaque } from '../src/chat-threads.js';
import { collectDigests, digestWindow, fixedDigestWindow } from '../src/daily-digest.js';
import { deliverDigests } from '../src/digest-delivery.js';

assert.match(process.env.FIRESTORE_EMULATOR_HOST ?? '', /^(127\.0\.0\.1|localhost):\d+$/);
const db = getFirestore(initializeApp({ projectId: 'demo-amigo-invisible' }));
const id = randomUUID();
const alice = `${id}-alice`;
const bob = `${id}-bob`;
const refs = [];
const now = new Date('2032-01-12T00:01:00.000Z');
const window = digestWindow(now, '00:00');

async function seedGroup(suffix, enabled, legacy = false) {
  const group = db.collection('groups').doc(`${id}-${suffix}`);
  refs.push(group);
  const batch = db.batch();
  batch.set(group, { dailyDigestEnabled: enabled, status: 'active', name: suffix });
  const outgoing = { giverId: alice, receiverId: bob, ...(!legacy && { chatId: 'out' }) };
  const incoming = { giverId: bob, receiverId: alice, ...(!legacy && { chatId: 'in' }) };
  for (const assignment of [outgoing, incoming]) {
    batch.set(group.collection('participants').doc(assignment.giverId), {});
    batch.set(group.collection('assignments').doc(assignment.giverId), assignment);
  }
  await batch.commit();
  return { group, ...chatThreads(group, alice, incoming, outgoing) };
}

const put = (ref, name, time, senderId = bob, isRead = false) => ref.collection('messages').doc(name).set({
  text: name, timestamp: new Date(time), senderId, isRead,
});

try {
  const first = await seedGroup('first', true);
  const second = await seedGroup('second', true, true);
  const disabled = await seedGroup('disabled', false);
  const original = await fixedDigestWindow(db, id, window);
  refs.push(original.ref);
  const altered = await fixedDigestWindow(db, id, { ...window, cutoff: new Date(+window.cutoff - 60_000) });
  assert.equal(+altered.cutoff, +window.cutoff);
  await Promise.all([
    put(first.incoming.ref, 'start', window.start, bob, true),
    put(first.incoming.ref, 'previous-day', +window.start - 1),
    put(first.incoming.ref, 'at-cutoff', window.cutoff),
    put(first.incoming.ref, 'after-cutoff', +window.cutoff + 1),
    put(first.outgoing.ref, 'own', +window.cutoff - 1, alice),
    put(disabled.incoming.ref, 'disabled', +window.cutoff - 1),
    put(second.archive.ref, 'ambiguous', +window.cutoff - 1),
    put(second.outgoing.ref, 'other-role', +window.cutoff - 10, bob, true),
  ]);
  const beforeLimit = (await collectDigests(db, original)).get(alice);
  assert.deepEqual(beforeLimit.map(({ text }) => text), ['other-role', 'start']);
  assert.deepEqual(beforeLimit.map(({ role }) => role), ['recipient', 'secret']);
  await Promise.all(Array.from({ length: 9 }, (_, i) =>
    put(i % 2 ? first.incoming.ref : second.outgoing.ref, `recent-${i}`, +window.cutoff - 20 - i)));
  const all = await collectDigests(db, original);
  const digests = new Map([[alice, all.get(alice)], [bob, all.get(bob)]]);
  assert.deepEqual(digests.get(alice).map(({ text }) => text), ['other-role', ...Array.from({ length: 7 }, (_, i) => `recent-${i}`)]);
  const sent = [];
  const auth = { getUser: async (uid) => ({ email: `${uid}@example.test`, emailVerified: uid === alice }) };
  const options = { db, auth, run: original.ref, digests, appUrl: 'https://app.example.test/', allowedEmails: new Set([`${alice}@example.test`]) };
  assert.equal((await deliverDigests({ ...options, send: async () => 'failed' })).failed, 1);
  const send = async (to, email) => {
    sent.push(to);
    assert.match(email.text, /other-role/);
    assert.doesNotMatch(email.text, /previous-day|ambiguous|disabled/);
    return 'sent';
  };
  await Promise.all([deliverDigests({ ...options, send }), deliverDigests({ ...options, send })]);
  assert.deepEqual(sent, [`${alice}@example.test`]);
  const persisted = await original.ref.collection('deliveries').doc(opaque(alice)).get();
  assert.equal(persisted.get('state'), 'sent');
  assert.equal(persisted.get('messages'), undefined);

  const unverifiedRun = await fixedDigestWindow(db, `${id}-unverified`, window);
  refs.push(unverifiedRun.ref);
  assert.equal((await deliverDigests({
    ...options, run: unverifiedRun.ref, digests: new Map([[bob, digests.get(bob)]]),
    allowedEmails: new Set([`${bob}@example.test`]), send,
  })).skipped, 1);

  const secondRun = await fixedDigestWindow(db, `${id}-uncertain`, window);
  refs.push(secondRun.ref);
  const uncertain = { ...options, run: secondRun.ref, send: async () => 'uncertain' };
  assert.equal((await deliverDigests(uncertain)).uncertain, 1);
  assert.equal((await deliverDigests(uncertain)).uncertain, 0);

  await Promise.all([first.group.update({ dailyDigestEnabled: false }), second.group.update({ dailyDigestEnabled: false })]);
  assert.equal((await collectDigests(db, original)).has(alice), false);
  const optedOut = await fixedDigestWindow(db, `${id}-opted-out`, window);
  refs.push(optedOut.ref);
  assert.equal((await deliverDigests({ ...options, run: optedOut.ref, send })).sent, 0);
  assert.deepEqual(sent, [`${alice}@example.test`]);
  console.log('Passed digest window, roles, opt-out, selection, and duplicate prevention.');
} finally {
  for (const ref of refs) await db.recursiveDelete(ref);
  await db.terminate();
}
