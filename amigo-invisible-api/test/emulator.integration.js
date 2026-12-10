import assert from 'node:assert/strict';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const project = 'demo-amigo-invisible';
const testRun = Date.now().toString(36);
const db = getFirestore(initializeApp({ projectId: project }));
const authHost = process.env.FIREBASE_AUTH_EMULATOR_HOST;
const firestoreHost = process.env.FIRESTORE_EMULATOR_HOST;
const host = process.env.TEST_API_ORIGIN ?? 'http://localhost:4310';
assert.match(authHost ?? '', /^(127\.0\.0\.1|localhost):\d+$/);
assert.match(firestoreHost ?? '', /^(127\.0\.0\.1|localhost):\d+$/);
assert.match(host, /^http:\/\/(127\.0\.0\.1|localhost):\d+$/);
async function account(name) {
  const response = await fetch(`http://${authHost}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: `${name}-${Date.now()}@example.test`, password: 'demo-password', returnSecureToken: true }),
  });
  assert.equal(response.status, 200);
  const user = await response.json();
  return { ...user, name };
}
async function api(path, user, method = 'GET', body, key) {
  const response = await fetch(host + path, {
    method, headers: { 'Content-Type': 'application/json', ...(key ? { 'Idempotency-Key': key } : {}), ...(user ? { Authorization: `Bearer ${user.idToken}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { cache: response.headers.get('cache-control'), status: response.status, data: await response.json().catch(() => null) };
}
const health = await api('/health');
assert.equal(health.data.ok, true);
const [owner, guest, outsider] = await Promise.all(['Luz', 'Sol', 'Mar'].map(account));
assert.equal((await api('/groups')).status, 401);
assert.equal((await api('/groups', owner, 'POST', {})).status, 400);
const input = { name: 'Intercambio', ownerName: owner.name, budget: 25, budgetType: 'approximate', exchangeDate: '2099-12-24', description: 'Regalos', timeZone: 'America/Argentina/Buenos_Aires' };
const createKey = crypto.randomUUID();
const creations = await Promise.all(Array.from({ length: 2 }, () => api('/groups', owner, 'POST', input, createKey)));
assert.deepEqual(creations[0], creations[1]);
const [created] = creations;
assert.equal((await api('/groups', owner, 'POST', { ...input, budget: 26 }, createKey)).status, 409);
assert.equal(created.status, 201, JSON.stringify(created));
const id = created.data.id;
const group = `/groups/${id}`;
const preview = await api(`/invitations/${id}`);
assert.deepEqual(preview.data, { name: input.name, names: [owner.name], alreadyMember: false, closed: null });
assert.equal(preview.cache, 'private, no-store');
assert.equal((await api(group, { idToken: 'invalid' })).status, 401);
assert.equal((await api(group, outsider)).status, 404);
assert.equal((await api(group + '/participants', guest, 'POST', { name: guest.name, uid: outsider.localId })).data.id, guest.localId);
assert.equal((await api(group + '/participants', guest, 'POST', { name: 'Ignored' })).status, 200);
assert.equal((await api(group, guest, 'PATCH', { name: 'No autorizado' })).status, 403);
assert.equal((await api(group, outsider, 'PATCH', { name: 'No autorizado' })).status, 404);
assert.equal((await api('/groups/inexistente', owner, 'PATCH', { name: 'No existe' })).status, 404);
assert.equal((await api(group, owner, 'PATCH', { ownerId: guest.localId })).status, 400);
assert.equal((await api(group, owner, 'PATCH', { exchangeDate: '2000-01-01' })).status, 400);
assert.equal((await api(group, owner, 'PATCH', { budget: 0 })).status, 400);
assert.equal((await api(group, owner, 'PATCH', { name: '' })).status, 400);
assert.equal((await api(group, owner, 'PATCH', { budgetType: 'invalido' })).status, 400);
assert.equal((await api(group, owner, 'PATCH', { description: 'x'.repeat(2001) })).status, 400);
assert.equal((await api(group, owner, 'PATCH', { exchangeDate: '2024-02-30' })).status, 400);
const todayInGroup = new Intl.DateTimeFormat('en-CA', { timeZone: input.timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
assert.equal((await api(group, owner, 'PATCH', { exchangeDate: todayInGroup })).status, 200);
assert.equal((await api(group, owner, 'PATCH', { exchangeDate: input.exchangeDate })).status, 200);
const edits = await Promise.all([
  api(group, owner, 'PATCH', { name: 'Nuevo nombre', budgetType: 'maximum' }),
  api(group, owner, 'PATCH', { description: 'Nueva descripción', budget: 50 }),
]);
assert.ok(edits.every(({ status }) => status === 200));
const edited = (await api(group, owner)).data;
assert.equal(edited.name, 'Nuevo nombre');
assert.equal(edited.description, 'Nueva descripción');
assert.equal(edited.budget, 50);
assert.equal(edited.budgetType, 'maximum');
assert.equal((await api(group, owner, 'PATCH', { name: input.name, budget: input.budget, budgetType: input.budgetType, description: input.description })).status, 200);
assert.equal((await api(group, owner)).data.participants.length, 2);
assert.equal((await api(group + '/participants/' + owner.localId, guest, 'DELETE')).status, 403);
assert.equal((await api(group, outsider, 'DELETE')).status, 404);
assert.equal((await api(group, guest, 'DELETE')).status, 403);
assert.equal((await api(group, owner)).data.participants.length, 2);
assert.equal((await api(group + '/draw', guest, 'POST', {})).status, 403);
assert.equal((await api(group + '/draw', owner, 'POST', { exclusions: [[owner.localId, guest.localId]] })).status, 422);
assert.equal((await api(group, owner)).data.isDrawDone, false);
assert.equal((await db.collection('groups').doc(id).collection('drawAudit').get()).size, 0);
const projected = (await api(group + '?view=private', owner)).data;
assert.equal(projected.viewerId, projected.ownerId);
assert.ok(!JSON.stringify(projected).includes(guest.localId));
assert.equal((await api(group + '/draw', owner, 'POST', {
  exclusions: [projected.participants.map(({ uid }) => uid)],
})).status, 422);
const drawKey = crypto.randomUUID();
const draws = await Promise.all(Array.from({ length: 2 }, () => api(group + '/draw', owner, 'POST', {}, drawKey)));
assert.equal(draws[0].status, 200);
assert.deepEqual(draws[0], draws[1]);
assert.equal((await api(group + '/draw', owner, 'POST', {})).status, 409);
assert.equal((await api(group + '/participants', outsider, 'POST', {})).status, 409);
assert.equal((await api(`/invitations/${id}`, guest)).data.alreadyMember, true);
assert.equal((await api(group + '/wishes', guest, 'PUT', { text: 'Un rompecabezas' })).status, 200);
assert.equal((await api(group + '/wishes', owner)).data.recipient, 'Un rompecabezas');
assert.equal((await api(group + '/wishes', outsider)).status, 404);
const wishKey = crypto.randomUUID();
assert.equal((await api(group + '/wishes', guest, 'PUT', { text: 'Edición anterior' }, wishKey)).status, 200);
await api(group + '/wishes', guest, 'PUT', { text: '' });
assert.equal((await api(group + '/wishes', guest, 'PUT', { text: 'Edición anterior' }, wishKey)).status, 200);
assert.equal((await api(group + '/wishes', guest)).data.own, '');
const guestChats = (await api(group + '/chats', guest)).data;
const ownerChats = (await api(group + '/chats', owner)).data;
assert.equal(guestChats.length, 2);
const role = (chats, name) => chats.find((chat) => chat.role === name);
const senderThread = `${group}/chats/${role(ownerChats, 'recipient').id}/messages`;
const receiverThread = `${group}/chats/${role(guestChats, 'secret').id}/messages`;
const messageKey = crypto.randomUUID();
const message = await api(senderThread, owner, 'POST', { text: 'Hola', senderId: guest.localId }, messageKey);
assert.deepEqual(await api(senderThread, owner, 'POST', { text: 'Hola' }, messageKey), message);
assert.equal((await api(receiverThread, guest)).data.length, 1);
assert.equal((await api(receiverThread.replace('/messages', '/read'), owner, 'PUT', { messageId: message.data.id })).status, 404);
assert.equal((await api(receiverThread.replace('/messages', '/read'), guest, 'PUT', { messageId: message.data.id })).data.cleared, true);
assert.equal(message.status, 201);
assert.equal((await api(receiverThread, guest)).data[0].mine, false);
assert.ok(!(await api(receiverThread, guest)).data[0].senderId);
assert.equal((await api(receiverThread, outsider)).status, 404);
assert.equal((await api(`${group}/chats/${role(guestChats, 'recipient').id}/messages`, guest)).data.length, 0);
assert.deepEqual((await api(group + '/assignments', guest)).data, { receiver: { name: owner.name } });
assert.equal((await api(group + '?view=private', owner)).data.showChatMessageTime, true);
assert.ok([...ownerChats, ...guestChats].every((chat) => chat.showChatMessageTime === true));
assert.equal((await api(group, guest, 'PATCH', { showChatMessageTime: false })).status, 403);
const invalidPreference = await api(group, owner, 'PATCH', { showChatMessageTime: 'false' });
assert.equal(invalidPreference.status, 400);
assert.ok(invalidPreference.data.fields.showChatMessageTime);
const originalMessages = (await api(receiverThread, guest)).data;
assert.equal((await api(group, owner, 'PATCH', { showChatMessageTime: false })).data.showChatMessageTime, false);
for (const participant of [owner, guest]) {
  const view = await api(group + '/chats', participant);
  assert.equal(view.data.length, 2);
  assert.ok(view.data.every((chat) => chat.showChatMessageTime === false));
}
assert.equal((await api(group + '?view=private', owner)).data.showChatMessageTime, false);
assert.deepEqual((await api(receiverThread, guest)).data, originalMessages);
const hiddenMessage = await api(senderThread, owner, 'POST', { text: 'Hora oculta' });
assert.equal(hiddenMessage.status, 201);
assert.ok(Number.isFinite(Date.parse(hiddenMessage.data.timestamp)));
assert.equal((await api(group, owner, 'PATCH', { showChatMessageTime: true })).data.showChatMessageTime, true);
assert.equal((await api(group + '?view=private', owner)).data.showChatMessageTime, true);
assert.ok((await api(group + '/chats', guest)).data.every((chat) => chat.showChatMessageTime === true));
assert.equal((await api(receiverThread, guest)).data.find(({ id }) => id === hiddenMessage.data.id).timestamp, hiddenMessage.data.timestamp);

const base = `http://${firestoreHost}/v1/projects/${project}/databases/(default)/documents`;
const direct = await fetch(`${base}/groups/${id}/assignments/${owner.localId}`, { headers: { Authorization: `Bearer ${guest.idToken}` } });
assert.equal(direct.status, 403);

const evidenceOf = (ref) => ref.collection('drawAudit').doc('confirmed');
assert.deepEqual((await evidenceOf(db.collection('groups').doc(id)).get()).get('exclusions'), []);

const legacy = db.collection('groups').doc(`ABC123-${testRun}`);
await legacy.set({ name: 'Histórico', budget: 42, drawDate: new Date('2020-12-24'), ownerId: owner.localId, status: 'active' });
const members = [[owner, guest], [guest, owner]];
for (const [giver, receiver] of members) {
  await legacy.collection('participants').doc(giver.localId).set({ name: giver.name });
  await legacy.collection('assignments').doc(giver.localId).set({ giverId: giver.localId, receiverId: receiver.localId });
}
const oldPair = [owner.localId, guest.localId].sort().join('_');
await legacy.collection('chats').doc(oldPair).collection('messages').add({ text: 'Mensaje anterior', senderId: owner.localId, timestamp: new Date() });
assert.equal((await api(`/groups/ABC123-${testRun}`, owner)).data.exchangeDate, null);
assert.equal((await api(`/groups/${legacy.id}`, owner, 'PATCH', { exchangeDate: '2099-12-24', timeZone: 'zona-invalida' })).status, 400);
const legacyChats = (await api(`/groups/ABC123-${testRun}/chats`, guest)).data;
assert.equal(legacyChats.length, 3);
const history = `/groups/ABC123-${testRun}/chats/${role(legacyChats, 'archive').id}/messages`;
assert.equal((await api(history, guest)).data[0].text, 'Mensaje anterior');
assert.equal((await api(history, guest, 'POST', { text: 'Bloqueado' })).status, 405);
assert.equal(role(legacyChats, 'archive').showChatMessageTime, true);
assert.equal((await api(`/groups/${legacy.id}`, owner, 'PATCH', { showChatMessageTime: false })).status, 200);
assert.equal(role((await api(`/groups/${legacy.id}/chats`, guest)).data, 'archive').showChatMessageTime, false);

assert.equal((await api(`/groups/${legacy.id}`, owner, 'PATCH', { exchangeDate: '2099-12-24', timeZone: 'America/Argentina/Buenos_Aires' })).status, 200);
assert.equal((await api(`/groups/${legacy.id}`, owner)).data.timeZone, 'America/Argentina/Buenos_Aires');
assert.equal((await api(history, guest)).data[0].text, 'Mensaje anterior');
assert.equal((await api(`/invitations/${legacy.id}`)).data.closed, 'El grupo ya fue sorteado.');

const legacyPending = db.collection('groups').doc(`PEND01-${testRun}`);
await legacyPending.set({ name: 'Pendiente anterior', status: 'created', ownerId: owner.localId });
await legacyPending.collection('participants').doc(owner.localId).set({ name: owner.name });
assert.equal((await api(`/invitations/PEND01-${testRun}`)).status, 200);
assert.equal((await api(`/groups/PEND01-${testRun}/participants`, guest, 'POST', { name: guest.name })).status, 201);
const racing = await Promise.all([
  api(`/groups/PEND01-${testRun}/participants`, outsider, 'POST', { name: outsider.name }),
  api(`/groups/PEND01-${testRun}/draw`, owner, 'POST', {}),
]);
assert.equal(racing[1].status, 200);
assert.ok([201, 409].includes(racing[0].status));
assert.equal(racing[1].data.count, racing[0].status === 201 ? 3 : 2);
assert.equal((await legacyPending.collection('assignments').get()).size, racing[1].data.count);

const expired = db.collection('groups').doc(`EXPIRED-${testRun}`);
await expired.set({ ...input, exchangeDate: '2020-01-01', status: 'created', ownerId: owner.localId });
await expired.collection('participants').doc(owner.localId).set({ name: owner.name });
assert.equal((await api(`/invitations/EXPIRED-${testRun}`)).data.closed, 'El intercambio ya finalizó.');
assert.equal((await api(`/groups/EXPIRED-${testRun}/participants`, guest, 'POST', {})).status, 409);
assert.equal((await api(`/groups/${expired.id}`, owner, 'PATCH', { exchangeDate: '2099-12-24' })).status, 200);
assert.equal((await api(`/invitations/${expired.id}`)).data.closed, null);
assert.equal((await api(`/groups/${expired.id}/participants`, guest, 'POST', { name: guest.name })).status, 201);
await db.collection('groups').doc(id).update({ exchangeDate: '2020-01-01' });
assert.equal((await api(`/invitations/${id}`)).data.closed, 'El grupo ya fue sorteado.');
assert.equal((await api(group, owner, 'PATCH', { exchangeDate: '2099-12-24' })).status, 200);
assert.equal((await api(group, owner)).data.isDrawDone, true);
assert.equal((await api(`/invitations/${id}`)).data.closed, 'El grupo ya fue sorteado.');
assert.equal((await api(group + '/participants', outsider, 'POST', {})).status, 409);
assert.equal((await api(receiverThread, guest)).data[0].text, 'Hola');
assert.equal((await evidenceOf(legacyPending).get()).get('roster').length, racing[1].data.count);

const auditToken = process.env.TEST_DRAW_AUDIT_TOKEN;
if (auditToken) {
  assert.match(auditToken, /^[a-f0-9]{64}$/);
  const audit = (groupId, token) => api(`/ops/groups/${groupId}/draw-audit`, token && { idToken: token });
  const report = async (groupId) => {
    const response = await audit(groupId, auditToken);
    assert.equal(response.status, 200);
    assert.match(response.cache, /no-store/);
    return response.data;
  };
  const missing = `AUDIT-MISSING-${testRun}`;
  for (const token of [undefined, owner.idToken, 'f'.repeat(64)]) {
    const denied = await audit(id, token);
    assert.equal(denied.status, 401);
    assert.match(denied.cache, /no-store/);
    assert.deepEqual(denied, await audit(missing, token));
  }
  assert.equal((await audit(missing, auditToken)).status, 404);
  const historical = await report(legacy.id);
  assert.equal(historical.isDrawDone, true);
  assert.equal(historical.exclusions, null);
  assert.deepEqual(historical.checks, {
    coverage: 'pass', uniqueness: 'pass', validParticipants: 'pass', noSelfAssignment: 'pass',
    exclusions: 'unknown', confirmedResult: 'unknown',
  });
  assert.equal((await report(expired.id)).isDrawDone, false);
  await expired.update({ exchangeDate: '2020-01-01' });
  assert.equal((await report(expired.id)).checks.confirmedResult, 'not_applicable');

  const audited = db.collection('groups').doc(`AUDIT-${testRun}`);
  await audited.set({ ...input, status: 'created', ownerId: owner.localId });
  const fourth = await account('Nico');
  const people = [owner, guest, outsider, fourth];
  for (const person of people) {
    await audited.collection('participants').doc(person.localId).set({ name: person.name });
  }
  const drawPath = `/groups/${audited.id}/draw`;
  const rosterView = (await api(`/groups/${audited.id}?view=private`, owner)).data;
  const rosterIdOf = (person) => rosterView.participants.find(({ name }) => name === person.name).uid;
  const inputs = [[owner, guest], [outsider, fourth]];
  const concurrent = await Promise.all(inputs.map((pair) =>
    api(drawPath, owner, 'POST', { exclusions: [pair.map(rosterIdOf)] }, crypto.randomUUID())));
  assert.deepEqual(concurrent.map(({ status }) => status).sort(), [200, 409]);
  const winningPair = inputs[concurrent.findIndex(({ status }) => status === 200)];
  assert.equal((await audited.collection('drawAudit').get()).size, 1);
  await audited.update({ exchangeDate: '2020-01-01' });
  const confirmed = await report(audited.id);
  assert.equal(confirmed.isDrawDone, true);
  assert.equal(confirmed.evidence, 'recorded');
  assert.equal(confirmed.assignmentCount, 4);
  assert.deepEqual(Object.values(confirmed.checks), Array(6).fill('pass'));
  assert.deepEqual(confirmed.exclusions[0].map(({ name }) => name).sort(), winningPair.map(({ name }) => name).sort());
  for (const person of people) assert.ok(!JSON.stringify(confirmed).includes(person.localId));
  for (const field of ['giverId', 'receiverId', 'assignmentDigest', 'chatId']) assert.ok(!(field in confirmed));
  const [first, second] = winningPair;
  const assignment = audited.collection('assignments').doc(first.localId);
  const original = (await assignment.get()).data();
  for (const [receiverId, failing] of [
    [second.localId, ['coverage', 'uniqueness', 'exclusions', 'confirmedResult']],
    [first.localId, ['noSelfAssignment', 'confirmedResult']],
    ['unregistered', ['validParticipants', 'confirmedResult']],
  ]) {
    assert.notEqual(original.receiverId, receiverId);
    await assignment.update({ receiverId });
    const broken = await report(audited.id);
    for (const check of failing) assert.equal(broken.checks[check], 'fail', check);
  }
  await assignment.set(original);
  await evidenceOf(audited).update({ version: 99 });
  assert.equal((await report(audited.id)).evidence, 'invalid');
  assert.equal((await report(audited.id)).checks.confirmedResult, 'fail');
  assert.equal((await api(`/groups/${audited.id}`, owner, 'DELETE')).status, 200);
  assert.equal((await evidenceOf(audited).get()).exists, false);

  const rollback = db.collection('groups').doc(`ROLLBACK-${testRun}`);
  await rollback.set({ ...input, status: 'created', ownerId: owner.localId });
  for (const person of [owner, guest]) {
    await rollback.collection('participants').doc(person.localId).set({ name: person.name });
  }
  await rollback.collection('assignments').doc(owner.localId).set({ giverId: owner.localId, receiverId: guest.localId });
  const rollbackResult = await api(`/groups/${rollback.id}/draw`, owner, 'POST', {});
  assert.equal(rollbackResult.status, 500);
  assert.equal((await rollback.get()).get('status'), 'created');
  assert.equal((await rollback.collection('assignments').get()).size, 1);
  assert.equal((await evidenceOf(rollback).get()).exists, false);
  assert.equal((await report(rollback.id)).checks.confirmedResult, 'fail');

  await legacy.update({ status: 'deleting' });
  assert.equal((await audit(legacy.id, auditToken)).status, 404);
  console.log('Passed draw audit, concurrent exclusions, atomic rollback and evidence deletion.');
} else {
  await legacy.update({ status: 'deleting' });
}
assert.equal((await api('/groups/' + legacy.id, guest, 'DELETE')).status, 404);
assert.equal((await api('/groups/' + legacy.id, owner, 'DELETE')).status, 200);
assert.equal((await legacy.get()).exists, false);
assert.equal((await legacy.collection('participants').get()).size, 0);
console.log('Passed health, validation, invitations, authorization, transactional draw/join, wishes, reciprocal chats, legacy history, Firestore rules, and expiry.');
