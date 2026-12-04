import express from 'express';
import cors from 'cors';
import { createHash, randomUUID } from 'node:crypto';
import { db, adminAuth } from './firebase.js';
import { calendarDays, matchParticipants } from './exchange.js';

const app = express();
const clientOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
app.use(cors({ origin: clientOrigins }));
app.use(express.json());
app.get('/', (_req, res) => res.send('Express on base route'));
app.get('/health', (_req, res) => res.json({ ok: true, time: new Date().toISOString() }));

class HttpError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

const route = (handler) => async (req, res, next) => {
  try {
    await handler(req, res, next);
  } catch (error) {
    if (!(error instanceof HttpError)) console.error(error);
    res.status(error.status || 500).json({
      error: error instanceof HttpError ? error.message : 'No se pudo completar la operación.',
      fields: error.fields,
    });
  }
};

async function authenticate(req, required = true) {
  const token = req.get('Authorization')?.match(/^Bearer (.+)$/i)?.[1];
  if (!token && !required) return;
  try {
    req.user = await adminAuth.verifyIdToken(token);
  } catch {
    throw new HttpError(401, 'Iniciá sesión para continuar.');
  }
}

function groupRef(id) {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id)) throw new HttpError(404, 'El grupo no existe.');
  return db.collection('groups').doc(id);
}
const participantRef = (group, uid) => group.collection('participants').doc(uid);
const assignments = (group) => group.collection('assignments');
const clean = (input) => typeof input === 'string' ? input.trim() : '';
const drawn = (data) => data.status === 'active';
const expired = (data) => calendarDays(data.exchangeDate, data.timeZone) < 0;
const participant = (doc) => ({ uid: doc.id, name: doc.get('name') || 'Participante' });

async function readGroup(group, transaction) {
  const doc = await (transaction ? transaction.get(group) : group.get());
  if (!doc.exists || doc.get('status') === 'deleting') throw new HttpError(404, 'El grupo no existe.');
  return doc.data();
}

async function member(group, uid) {
  const data = await readGroup(group);
  if (!(await participantRef(group, uid).get()).exists) {
    throw new HttpError(403, 'No pertenecés a este grupo.');
  }
  return data;
}

function summary(id, data) {
  return {
    id, name: data.name, budget: data.budget ?? null, budgetType: data.budgetType ?? null,
    exchangeDate: data.exchangeDate ?? null, timeZone: data.timeZone ?? null,
    description: data.description ?? '', isDrawDone: drawn(data),
  };
}

app.get('/invitations/:code', route(async (req, res) => {
  res.set('Cache-Control', 'private, no-store');
  await authenticate(req, false);
  const group = groupRef(req.params.code);
  const data = await readGroup(group);
  const roster = await group.collection('participants').get();
  res.json({
    name: data.name,
    names: roster.docs.map((doc) => participant(doc).name),
    alreadyMember: Boolean(req.user && roster.docs.some((doc) => doc.id === req.user.uid)),
    closed: drawn(data) ? 'El grupo ya fue sorteado.' : expired(data) ? 'El intercambio ya finalizó.' : null,
  });
}));

app.use(route(async (req, res, next) => {
  await authenticate(req);
  res.set('Cache-Control', 'private, no-store');
  next();
}));

async function memberGroups(uid) {
  const groups = await db.collection('groups').get();
  const candidates = groups.docs.filter((doc) => doc.get('status') !== 'deleting');
  const memberships = await Promise.all(candidates.map((doc) => participantRef(doc.ref, uid).get()));
  return candidates.filter((_doc, index) => memberships[index].exists);
}

app.get('/groups', route(async (req, res) => {
  const groups = await memberGroups(req.user.uid);
  res.json(groups.map((doc) => summary(doc.id, doc.data())));
}));

const notices = (group, uid) => participantRef(group, uid).collection('notifications');

app.get('/notifications', route(async (req, res) => {
  const groups = (await memberGroups(req.user.uid)).filter((doc) => drawn(doc.data()));
  const entries = await Promise.all(groups.map(async (group) => {
    const pending = await notices(group.ref, req.user.uid).get();
    return pending.docs.map((doc) => ({
      groupId: group.id,
      groupName: group.get('name'),
      chatId: doc.id,
      chatName: doc.get('chatName'),
      timestamp: doc.get('timestamp').toDate().toISOString(),
    }));
  }));
  res.json(entries.flat().sort((a, b) => b.timestamp.localeCompare(a.timestamp)));
}));

app.post('/groups', route(async (req, res) => {
  const { budget, budgetType, exchangeDate, timeZone, ...input } = req.body ?? {};
  const name = clean(input.name);
  const ownerName = clean(input.ownerName);
  const description = clean(input.description);
  const fields = {};
  if (!name || name.length > 100) fields.name = 'Ingresá un nombre de hasta 100 caracteres.';
  if (!ownerName || ownerName.length > 100) fields.ownerName = 'Ingresá tu nombre de hasta 100 caracteres.';
  if (typeof budget !== 'number' || !Number.isFinite(budget) || budget <= 0) fields.budget = 'Ingresá un monto positivo.';
  if (!['maximum', 'approximate'].includes(budgetType)) fields.budgetType = 'Elegí una modalidad.';
  if (description.length > 2000) fields.description = 'Usá hasta 2000 caracteres.';
  const remaining = calendarDays(exchangeDate, timeZone);
  if (!timeZone || remaining === null || remaining < 0) fields.exchangeDate = 'Elegí una fecha de intercambio válida.';
  if (Object.keys(fields).length) throw new HttpError(400, 'Revisá los campos del grupo.', fields);

  const group = db.collection('groups').doc();
  const batch = db.batch();
  batch.create(group, {
    name, budget, budgetType, exchangeDate, timeZone, description,
    ownerId: req.user.uid, status: 'created', createdAt: new Date(),
  });
  batch.create(participantRef(group, req.user.uid), { name: ownerName, uid: req.user.uid, createdAt: new Date() });
  await batch.commit();
  res.status(201).json({ id: group.id });
}));

app.get('/groups/:groupId', route(async (req, res) => {
  const group = groupRef(req.params.groupId);
  const data = await member(group, req.user.uid);
  const roster = await group.collection('participants').get();
  res.json({ ...summary(group.id, data), ownerId: data.ownerId, participants: roster.docs.map(participant) });
}));

app.get('/groups/:groupId/status', route(async (req, res) => {
  const data = await member(groupRef(req.params.groupId), req.user.uid);
  res.json({ status: data.status });
}));

app.post('/groups/:groupId/participants', route(async (req, res) => {
  const group = groupRef(req.params.groupId);
  const entry = participantRef(group, req.user.uid);
  const joined = await db.runTransaction(async (tx) => {
    const data = await readGroup(group, tx);
    if ((await tx.get(entry)).exists) return false;
    if (drawn(data) || expired(data)) throw new HttpError(409, 'La incorporación a este grupo está cerrada.');
    const name = clean(req.body?.name) || clean(req.user.name) || 'Participante';
    if (name.length > 100) throw new HttpError(400, 'Usá un nombre de hasta 100 caracteres.');
    tx.create(entry, { uid: req.user.uid, name, createdAt: new Date() });
    // Make changes to the roster conflict with any concurrent draw.
    tx.update(group, { rosterUpdatedAt: new Date() });
    return true;
  });
  res.status(joined ? 201 : 200).json({ id: entry.id });
}));

app.post('/groups/:groupId/draw', route(async (req, res) => {
  const group = groupRef(req.params.groupId);
  const count = await db.runTransaction(async (tx) => {
    const data = await readGroup(group, tx);
    if (data.ownerId !== req.user.uid) throw new HttpError(403, 'Solo quien organiza puede realizar el sorteo.');
    if (drawn(data) || expired(data)) throw new HttpError(409, 'El sorteo ya está cerrado.');
    const ids = (await tx.get(group.collection('participants'))).docs.map((doc) => doc.id);
    if (ids.length < 2) throw new HttpError(400, 'Necesitás al menos dos integrantes.');
    const exclusions = req.body?.exclusions ?? [];
    const idsSet = new Set(ids);
    if (!Array.isArray(exclusions) || exclusions.some((pair) =>
      !Array.isArray(pair) || pair.length !== 2 || pair[0] === pair[1] || !pair.every((id) => idsSet.has(id)))) {
      throw new HttpError(400, 'Revisá los participantes de las exclusiones.');
    }
    const matches = matchParticipants(ids, exclusions);
    if (!matches) throw new HttpError(422, 'No hay un sorteo posible. Quitá alguna exclusión e intentá de nuevo.');
    for (const [giverId, receiverId] of matches) {
      tx.create(assignments(group).doc(giverId), { giverId, receiverId, chatId: randomUUID(), createdAt: new Date() });
    }
    tx.update(group, { status: 'active', drawDate: new Date() });
    return matches.size;
  });
  res.json({ ok: true, count });
}));

async function directions(group, uid) {
  const [out, incoming] = await Promise.all([
    assignments(group).doc(uid).get(),
    assignments(group).where('receiverId', '==', uid).limit(1).get(),
  ]);
  if (!out.exists || incoming.empty) throw new HttpError(404, 'Todavía no tenés una asignación.');
  return { outgoing: out.data(), incoming: incoming.docs[0].data() };
}

// Scope public chat identifiers to the viewer and role.
const opaque = (...parts) => createHash('sha256').update(JSON.stringify(parts)).digest('hex');

async function conversation(group, uid) {
  await member(group, uid);
  const { incoming, outgoing } = await directions(group, uid);
  const reciprocal = incoming.giverId === outgoing.receiverId;
  const legacy = (assignment) => [assignment.giverId, assignment.receiverId].sort().join('_');
  const thread = (assignment, role) => ({
    id: opaque(group.id, uid, role),
    otherId: role === 'incoming' ? assignment.giverId : assignment.receiverId,
    otherRole: role === 'incoming' ? 'outgoing' : 'incoming',
    ref: group.collection('chats').doc(assignment.chatId || `directed-${opaque(assignment.giverId, assignment.receiverId)}`),
    history: !assignment.chatId && !reciprocal ? group.collection('chats').doc(legacy(assignment)) : null,
  });
  return {
    outgoing: { ...thread(outgoing, 'outgoing'), name: participant(await participantRef(group, outgoing.receiverId).get()).name, role: 'recipient' },
    incoming: { ...thread(incoming, 'incoming'), name: 'Mi amigo invisible', role: 'secret' },
    archive: reciprocal && !incoming.chatId && !outgoing.chatId
      ? { id: opaque(group.id, uid, 'archive'), ref: group.collection('chats').doc(legacy(incoming)), name: 'Historial compartido', role: 'archive' }
      : null,
  };
}

app.get('/groups/:groupId/chats', route(async (req, res) => {
  const { incoming, outgoing, archive } = await conversation(groupRef(req.params.groupId), req.user.uid);
  res.json([incoming, outgoing, archive].filter(Boolean).map(({ id, name, role }) => ({ id, name, role })));
}));

function projectMessage(doc, uid) {
  const { text, timestamp, senderId } = doc.data();
  return { id: doc.id, text, timestamp: timestamp?.toDate().toISOString(), mine: senderId === uid };
}

app.put('/groups/:groupId/chats/:chatId/read', route(async (req, res) => {
  const group = groupRef(req.params.groupId);
  await member(group, req.user.uid);
  const { chatId } = req.params;
  if (!/^[a-f0-9]{64}$/.test(chatId)) throw new HttpError(404, 'No se encontró el chat.');
  const notification = notices(group, req.user.uid).doc(chatId);
  const cleared = await db.runTransaction(async (tx) => {
    const current = await tx.get(notification);
    if (!current.exists || current.get('messageId') !== req.body?.messageId) return false;
    tx.delete(notification);
    return true;
  });
  res.json({ cleared });
}));

app.all('/groups/:groupId/chats/:chatId/messages', route(async (req, res) => {
  const group = groupRef(req.params.groupId);
  const { incoming, outgoing, archive } = await conversation(group, req.user.uid);
  const chat = [incoming, outgoing, archive].find((entry) => entry?.id === req.params.chatId);
  if (!chat) throw new HttpError(404, 'No se encontró el chat.');
  if (req.method === 'GET') {
    const sources = [chat.ref, chat.history].filter(Boolean);
    const snapshots = await Promise.all(sources.map((ref) => ref.collection('messages').orderBy('timestamp', 'asc').get()));
    const messages = snapshots.flatMap((snap) => snap.docs.map((doc) => projectMessage(doc, req.user.uid)));
    return res.json(messages.sort((a, b) => (a.timestamp || '').localeCompare(b.timestamp || '') || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)));
  }
  if (req.method !== 'POST' || chat.role === 'archive') throw new HttpError(405, 'Este historial es de solo lectura.');
  const message = clean(req.body?.text);
  if (!message || message.length > 4000) throw new HttpError(400, 'Escribí un mensaje de hasta 4000 caracteres.');
  const timestamp = new Date();
  const entry = chat.ref.collection('messages').doc();
  await db.runTransaction(async (tx) => {
    await readGroup(group, tx);
    const notifyId = opaque(group.id, chat.otherId, chat.otherRole);
    const notification = notices(group, chat.otherId).doc(notifyId);
    const previous = await tx.get(notification);
    const previousTime = previous.get('timestamp')?.toMillis() ?? 0;
    tx.create(entry, { text: message, senderId: req.user.uid, timestamp });
    if (+timestamp > previousTime || (+timestamp === previousTime && entry.id > previous.get('messageId'))) {
      tx.set(notification, {
        messageId: entry.id,
        timestamp,
        chatName: chat.role === 'recipient' ? 'Mi amigo invisible' : 'Tu destinatario te escribió',
      });
    }
  });
  res.status(201).json({ id: entry.id, text: message, mine: true, timestamp: timestamp.toISOString() });
}));

app.get('/groups/:groupId/assignments', route(async (req, res) => {
  const { outgoing } = await conversation(groupRef(req.params.groupId), req.user.uid);
  res.json({ receiver: { name: outgoing.name } });
}));

app.get('/groups/:groupId/wishes', route(async (req, res) => {
  const group = groupRef(req.params.groupId);
  await member(group, req.user.uid);
  const { outgoing } = await directions(group, req.user.uid);
  const wishes = group.collection('wishes');
  const [own, recipient] = await Promise.all([wishes.doc(req.user.uid).get(), wishes.doc(outgoing.receiverId).get()]);
  res.json({ own: own.get('text') ?? '', recipient: recipient.get('text') ?? '' });
}));

app.put('/groups/:groupId/wishes', route(async (req, res) => {
  const group = groupRef(req.params.groupId);
  await member(group, req.user.uid);
  await directions(group, req.user.uid);
  const text = clean(req.body?.text);
  if (typeof req.body?.text !== 'string' || text.length > 4000) throw new HttpError(400, 'Usá hasta 4000 caracteres.');
  const wish = group.collection('wishes').doc(req.user.uid);
  await db.runTransaction(async (tx) => {
    await readGroup(group, tx);
    if (text) tx.set(wish, { text });
    else tx.delete(wish);
  });
  res.json({ text });
}));

app.delete('/groups/:groupId/participants/:participantId', route(async (req, res) => {
  const group = groupRef(req.params.groupId);
  await db.runTransaction(async (tx) => {
    const data = await readGroup(group, tx);
    if (data.ownerId !== req.user.uid) throw new HttpError(403, 'Solo quien organiza puede quitar integrantes.');
    if (drawn(data) || req.params.participantId === data.ownerId) throw new HttpError(409, 'No podés quitar a este integrante.');
    const entry = participantRef(group, req.params.participantId);
    if (!(await tx.get(entry)).exists) throw new HttpError(404, 'Participante no encontrado.');
    tx.delete(entry);
    tx.update(group, { rosterUpdatedAt: new Date() });
  });
  res.sendStatus(204);
}));

app.delete('/groups/:groupId', route(async (req, res) => {
  const group = groupRef(req.params.groupId);
  await db.runTransaction(async (tx) => {
    const doc = await tx.get(group);
    if (!doc.exists) throw new HttpError(404, 'El grupo no existe.');
    if (doc.get('ownerId') !== req.user.uid) throw new HttpError(403, 'Solo quien organiza puede eliminar el grupo.');
    tx.update(group, { status: 'deleting' });
  });
  // Keep the authorization record until all descendants are removed so deletion can be retried.
  const collections = await group.listCollections();
  for (const collection of collections) await db.recursiveDelete(collection);
  await group.delete();
  res.json({ ok: true });
}));

if (!process.env.VERCEL) {
  const port = process.env.PORT || 4000;
  app.listen(port, () => console.log(`API escuchando en http://localhost:${port}`));
}

export default app;
