import express from 'express';
import cors from 'cors';
import { createHash, randomUUID } from 'node:crypto';
import { db, adminAuth } from './firebase.js';
import { performance } from 'node:perf_hooks';
import { calendarDays, matchParticipants } from './exchange.js';
import { auditAuthorized, createDrawEvidence, drawAuditReport, drawEvidenceRef } from './draw-audit.js';

const app = express();
const clientOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
app.use(cors({ origin: clientOrigins }));
app.use((_req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  next();
});
app.use(express.json());
app.use((error, _req, res, next) => {
  if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'El cuerpo de la solicitud no es válido.' });
  if (error.type === 'entity.too.large') return res.status(413).json({ error: 'La solicitud es demasiado grande.' });
  return next(error);
});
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
  const started = performance.now();
  try {
    await handler(req, res, next);
  } catch (error) {
    if (error instanceof HttpError) {
      return res.status(error.status).json({ error: error.message, fields: error.fields });
    }
    console.error(JSON.stringify({ event: 'request_failed', route: req.route?.path ?? null, status: 500, durationMs: Math.round(performance.now() - started) }));
    res.status(500).json({ error: 'No se pudo completar la operación.' });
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

async function member(group, uid, transaction) {
  const data = await readGroup(group, transaction);
  const ref = participantRef(group, uid);
  const entry = await (transaction ? transaction.get(ref) : ref.get());
  if (!entry.exists) throw new HttpError(404, 'El grupo no existe.');
  return data;
}

async function organizer(group, uid, transaction, message) {
  const data = await member(group, uid, transaction);
  if (data.ownerId !== uid) throw new HttpError(403, message);
  return data;
}

const showChatMessageTime = (data) => data.showChatMessageTime !== false;

function summary(id, data) {
  return {
    id, name: data.name, budget: data.budget ?? null, budgetType: data.budgetType ?? null,
    exchangeDate: data.exchangeDate ?? null, timeZone: data.timeZone ?? null,
    description: data.description ?? '', isDrawDone: drawn(data),
    showChatMessageTime: showChatMessageTime(data),
  };
}

app.get('/invitations/:code', route(async (req, res) => {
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

app.get('/ops/groups/:groupId/draw-audit', route(async (req, res) => {
  if (!auditAuthorized(req.get('Authorization'), process.env.DRAW_AUDIT_TOKEN_SHA256)) {
    throw new HttpError(401, 'Acceso operativo no autorizado.');
  }
  const group = groupRef(req.params.groupId);
  const report = await db.runTransaction(async (tx) => {
    const data = await readGroup(group, tx);
    const roster = await tx.get(group.collection('participants'));
    const results = await tx.get(assignments(group));
    const confirmed = await tx.get(drawEvidenceRef(group));
    return drawAuditReport(group.id, data, drawn(data),
      new Map(roster.docs.map((doc) => [doc.id, participant(doc).name])),
      results.docs.map((doc) => ({ ...doc.data(), id: doc.id })),
      confirmed.data());
  }, { readOnly: true });
  res.json(report);
}));

app.use(route(async (req, res, next) => {
  await authenticate(req);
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
    const routes = new Map([
      [opaque(group.id, req.user.uid, 'incoming'), 'Mi amigo invisible'],
      [opaque(group.id, req.user.uid, 'outgoing'), 'Tu destinatario te escribió'],
    ]);
    return pending.docs.filter((doc) => routes.has(doc.id)).map((doc) => ({
      groupId: group.id,
      groupName: group.get('name'),
      chatId: doc.id,
      chatName: routes.get(doc.id),
      timestamp: doc.get('timestamp').toDate().toISOString(),
    }));
  }));
  res.json(entries.flat().sort((a, b) => b.timestamp.localeCompare(a.timestamp)));
}));

async function runWriteTransaction(write) {
  try {
    return await db.runTransaction(write);
  } catch (error) {
    // The emulator can invalidate a transaction while two roster writes contend.
    if (!process.env.FIRESTORE_EMULATOR_HOST || error.code !== 3 ||
        !error.message?.includes('Transaction is invalid or closed.')) throw error;
    return db.runTransaction(write);
  }
}

// A receipt and its effect commit together. Unkeyed requests retain the legacy contract.
async function writeOnce(req, scope, input, write, authorizeReplay) {
  const key = req.get('Idempotency-Key');
  if (key && !/^[a-zA-Z0-9_-]{16,128}$/.test(key)) throw new HttpError(400, 'Identificador de operación inválido.');
  const digest = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
  const receipt = key && db.collection('operationReceipts').doc(digest([req.user.uid, scope, key]));
  const fingerprint = digest(input);
  return runWriteTransaction(async (tx) => {
    if (receipt) {
      const saved = await tx.get(receipt);
      if (saved.exists) {
        if (authorizeReplay) await authorizeReplay(tx);
        if (saved.get('fingerprint') !== fingerprint) throw new HttpError(409, 'La operación ya se usó con otros datos.');
        return saved.get('result');
      }
    }
    const result = await write(tx);
    if (receipt) tx.create(receipt, {
      fingerprint, result, expiresAt: new Date(Date.now() + 7 * 86_400_000),
    });
    return result;
  });
}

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
  const result = await writeOnce(req, 'create', [name, ownerName, budget, budgetType, exchangeDate, timeZone, description], (tx) => {
    tx.create(group, {
      name, budget, budgetType, exchangeDate, timeZone, description,
      ownerId: req.user.uid, status: 'created', createdAt: new Date(),
    });
    tx.create(participantRef(group, req.user.uid), { name: ownerName, uid: req.user.uid, createdAt: new Date() });
    return { id: group.id };
  });
  res.status(201).json(result);
}));

app.patch('/groups/:groupId', route(async (req, res) => {
  const group = groupRef(req.params.groupId);
  const input = req.body;
  const allowed = ['name', 'description', 'budget', 'budgetType', 'exchangeDate', 'timeZone', 'showChatMessageTime'];
  if (!input || typeof input !== 'object' || Array.isArray(input) || !Object.keys(input).length || Object.keys(input).some((key) => !allowed.includes(key))) throw new HttpError(400, 'Revisá los campos del grupo.');
  const result = await db.runTransaction(async (tx) => {
    const data = await organizer(group, req.user.uid, tx, 'Solo quien organiza puede editar el grupo.');
    const fields = {};
    const updates = {};
    if ('showChatMessageTime' in input) {
      if (typeof input.showChatMessageTime !== 'boolean') fields.showChatMessageTime = 'Elegí si querés mostrar la hora de los mensajes.';
      else updates.showChatMessageTime = input.showChatMessageTime;
    }
    if ('name' in input) {
      updates.name = clean(input.name);
      if (!updates.name || updates.name.length > 100) fields.name = 'Ingresá un nombre de hasta 100 caracteres.';
    }
    if ('description' in input) {
      updates.description = clean(input.description);
      if (typeof input.description !== 'string' || updates.description.length > 2000) fields.description = 'Usá hasta 2000 caracteres.';
    }
    if ('budget' in input) {
      updates.budget = input.budget;
      if (typeof input.budget !== 'number' || !Number.isFinite(input.budget) || input.budget <= 0) fields.budget = 'Ingresá un monto positivo.';
    }
    if ('budgetType' in input) {
      updates.budgetType = input.budgetType;
      if (!['maximum', 'approximate'].includes(input.budgetType)) fields.budgetType = 'Elegí una modalidad.';
    }
    if ('timeZone' in input && (data.timeZone || !('exchangeDate' in input))) fields.timeZone = 'No se puede modificar la zona horaria.';
    if ('exchangeDate' in input) {
      const zone = data.timeZone || input.timeZone;
      const days = zone ? calendarDays(input.exchangeDate, zone) : null;
      if (days === null || days < 0) fields.exchangeDate = 'Elegí hoy o una fecha futura válida.';
      else {
        updates.exchangeDate = input.exchangeDate;
        if (!data.timeZone) updates.timeZone = zone;
      }
    }
    if (Object.keys(fields).length) throw new HttpError(400, 'Revisá los campos del grupo.', fields);
    if (Object.keys(updates).length) tx.update(group, updates);
    return summary(group.id, { ...data, ...updates });
  });
  res.json(result);
}));

app.get('/groups/:groupId', route(async (req, res) => {
  const group = groupRef(req.params.groupId);
  const data = await member(group, req.user.uid);
  const roster = await group.collection('participants').get();
  if (req.query.view === 'private') {
    const rosterId = (uid) => opaque(group.id, 'roster', uid);
    return res.json({
      ...summary(group.id, data),
      ownerId: rosterId(data.ownerId),
      viewerId: rosterId(req.user.uid),
      participants: roster.docs.map((doc) => ({ uid: rosterId(doc.id), name: participant(doc).name })),
    });
  }
  res.json({ ...summary(group.id, data), ownerId: data.ownerId, participants: roster.docs.map(participant) });
}));

app.get('/groups/:groupId/status', route(async (req, res) => {
  const data = await member(groupRef(req.params.groupId), req.user.uid);
  res.json({ status: data.status });
}));

app.post('/groups/:groupId/participants', route(async (req, res) => {
  const group = groupRef(req.params.groupId);
  const entry = participantRef(group, req.user.uid);
  const joined = await runWriteTransaction(async (tx) => {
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
  const result = await writeOnce(req, ['draw', group.id], req.body?.exclusions ?? [], async (tx) => {
    const data = await organizer(group, req.user.uid, tx, 'Solo quien organiza puede realizar el sorteo.');
    if (drawn(data) || expired(data)) throw new HttpError(409, 'El sorteo ya está cerrado.');
    const ids = (await tx.get(group.collection('participants'))).docs.map((doc) => doc.id);
    if (ids.length < 2) throw new HttpError(400, 'Necesitás al menos dos integrantes.');
    const exclusions = req.body?.exclusions ?? [];
    const references = new Map(ids.flatMap((id) => [[id, id], [opaque(group.id, 'roster', id), id]]));
    if (!Array.isArray(exclusions) || exclusions.some((pair) =>
      !Array.isArray(pair) || pair.length !== 2 || !pair.every((id) => references.has(id)) ||
      references.get(pair[0]) === references.get(pair[1]))) {
      throw new HttpError(400, 'Revisá los participantes de las exclusiones.');
    }
    const resolvedExclusions = exclusions.map((pair) => pair.map((id) => references.get(id)));
    const matches = matchParticipants(ids, resolvedExclusions);
    if (!matches) throw new HttpError(422, 'No hay un sorteo posible. Quitá alguna exclusión e intentá de nuevo.');
    for (const [giverId, receiverId] of matches) {
      tx.create(assignments(group).doc(giverId), { giverId, receiverId, chatId: randomUUID(), createdAt: new Date() });
    }
    const drawDate = new Date();
    tx.create(drawEvidenceRef(group), createDrawEvidence(ids, resolvedExclusions, matches, drawDate));
    tx.update(group, { status: 'active', drawDate });
    return { ok: true, count: matches.size };
  }, (tx) => organizer(group, req.user.uid, tx, 'Solo quien organiza puede realizar el sorteo.'));
  res.json(result);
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
  const data = await member(group, uid);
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
    showMessageTime: showChatMessageTime(data),
    outgoing: { ...thread(outgoing, 'outgoing'), name: participant(await participantRef(group, outgoing.receiverId).get()).name, role: 'recipient' },
    incoming: { ...thread(incoming, 'incoming'), name: 'Mi amigo invisible', role: 'secret' },
    archive: reciprocal && !incoming.chatId && !outgoing.chatId
      ? { id: opaque(group.id, uid, 'archive'), ref: group.collection('chats').doc(legacy(incoming)), name: 'Historial compartido', role: 'archive' }
      : null,
  };
}

app.get('/groups/:groupId/chats', route(async (req, res) => {
  const { incoming, outgoing, archive, showMessageTime } = await conversation(groupRef(req.params.groupId), req.user.uid);
  res.json([incoming, outgoing, archive].filter(Boolean).map(({ id, name, role }) => ({ id, name, role, showChatMessageTime: showMessageTime })));
}));

function projectMessage(doc, uid) {
  const { text, timestamp, senderId } = doc.data();
  return { id: doc.id, text, timestamp: timestamp?.toDate().toISOString(), mine: senderId === uid };
}

app.put('/groups/:groupId/chats/:chatId/read', route(async (req, res) => {
  const group = groupRef(req.params.groupId);
  const chat = await authorizedChat(group, req.user.uid, req.params.chatId);
  if (chat.role === 'archive') throw new HttpError(405, 'Este historial es de solo lectura.');
  const notification = notices(group, req.user.uid).doc(chat.id);
  const cleared = await db.runTransaction(async (tx) => {
    await member(group, req.user.uid, tx);
    const current = await tx.get(notification);
    if (!current.exists || current.get('messageId') !== req.body?.messageId) return false;
    tx.delete(notification);
    return true;
  });
  res.json({ cleared });
}));

async function authorizedChat(group, uid, chatId) {
  const { incoming, outgoing, archive } = await conversation(group, uid);
  const chat = [incoming, outgoing, archive].find((entry) => entry?.id === chatId);
  if (!chat) throw new HttpError(404, 'No se encontró el chat.');
  return chat;
}

app.all('/groups/:groupId/chats/:chatId/messages', route(async (req, res) => {
  const group = groupRef(req.params.groupId);
  const chat = await authorizedChat(group, req.user.uid, req.params.chatId);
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
  const result = await writeOnce(req, ['message', group.id, chat.id], message, async (tx) => {
    await member(group, req.user.uid, tx);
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
    return { id: entry.id, mine: true, timestamp: timestamp.toISOString() };
  }, (tx) => member(group, req.user.uid, tx));
  res.status(201).json({ ...result, text: message });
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
  await writeOnce(req, ['wish', group.id], text, async (tx) => {
    await member(group, req.user.uid, tx);
    if (text) tx.set(wish, { text });
    else tx.delete(wish);
    return { saved: true };
  }, (tx) => member(group, req.user.uid, tx));
  res.json({ text });
}));

app.delete('/groups/:groupId/participants/:participantId', route(async (req, res) => {
  const group = groupRef(req.params.groupId);
  await db.runTransaction(async (tx) => {
    const data = await organizer(group, req.user.uid, tx, 'Solo quien organiza puede quitar integrantes.');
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
    if (doc.get('ownerId') !== req.user.uid) {
      await member(group, req.user.uid, tx);
      throw new HttpError(403, 'Solo quien organiza puede eliminar el grupo.');
    }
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
