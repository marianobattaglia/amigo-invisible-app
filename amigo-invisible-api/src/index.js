/**
 * Backend API para Amigo Invisible
 *
 * - Stack: Node.js + Express + Firebase Admin (Firestore)
 * - Responsabilidades:
 *   - /health: verificación rápida del estado del servicio
 *   - /groups: creación de grupos
 *   - /groups/:groupId/participants: alta de participantes
 *   - /groups/:groupId/draw: ejecución del sorteo
 * - CORS: restringido a `CLIENT_ORIGIN`
 * - Body parser: JSON
 */
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { db } from './firebase.js';
import { generateGroupId } from './utils.js';

dotenv.config();

const app = express();
app.use(express.json());
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));

/**
 * Define the base route
 */
app.get("/", (req, res) => res.send("Express on base route"));

/**
 * GET /health
 * - Liveness/readiness probe para infraestructura y front-end.
 * Respuesta: { ok: boolean, time: string(ISO) }
 */
app.get('/health', (_req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

/**
 * GET /chats
 * Devuelve los chats de un usuario en todos los grupos.
 * Query string:
 * ?userId: string
 * Respuestas:
 * - 200: [{ id: string, groupId: string, participants: [...] }]
 * - 400 | 500: { error: string }
 */
app.get('/chats', async (req, res) => {
  try {
    const { userId } = req.query;
    if (!userId) return res.status(400).json({ error: 'userId es requerido' });

    const chatsSnap = await db.collectionGroup('chats').where('participants', 'array-contains', userId).get();
    
    const userChats = chatsSnap.docs.map(doc => {
      const groupRef = doc.ref.parent.parent; // messages -> chats -> group
      return {
        id: doc.id,
        groupId: groupRef.id,
        ...doc.data(),
      };
    });

    res.json(userChats);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error obteniendo chats' });
  }
});


/**
 * GET /groups
 * Devuelve los grupos de un usuario.
 * Query string:
 * ?userId: string
 * Respuestas:
 * - 200: [{ id: string, name: string, ... }]
 * - 400 | 500: { error: string }
 */
app.get('/groups', async (req, res) => {
  try {
    const { userId } = req.query;
    if (!userId) return res.status(400).json({ error: 'userId es requerido' });

    const allGroupsSnap = await db.collection('groups').get();
    const userGroups = [];

    for (const groupDoc of allGroupsSnap.docs) {
      const participantDoc = await groupDoc.ref.collection('participants').doc(userId).get();
      if (participantDoc.exists) {
        userGroups.push({ id: groupDoc.id, ...groupDoc.data() });
      }
    }

    res.json(userGroups);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error obteniendo grupos' });
  }
});

/**
 * GET /groups/:groupId
 * Devuelve los detalles de un grupo, incluyendo sus participantes.
 * Respuestas:
 * - 200: { id: string, name: string, code: string, participants: [...] }
 * - 404: { error: string }
 * - 500: { error: string }
 */
app.get('/groups/:groupId', async (req, res) => {
  try {
    const { groupId } = req.params;
    const groupRef = db.collection('groups').doc(groupId);
    const groupSnap = await groupRef.get();

    if (!groupSnap.exists) {
      return res.status(404).json({ error: 'El grupo no existe' });
    }

    const participantsSnap = await groupRef.collection('participants').get();
    const participants = participantsSnap.docs.map(doc => doc.data());

    const assignmentsSnap = await groupRef.collection('assignments').limit(1).get();
    const isDrawDone = !assignmentsSnap.empty;

    res.json({
      id: groupSnap.id,
      ...groupSnap.data(),
      code: groupSnap.id, // El código del grupo es su propio ID
      participants,
      isDrawDone,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error obteniendo detalles del grupo' });
  }
});

/**
 * POST /groups
 * Crea un grupo de Amigo Invisible.
 * Body JSON:
 * {
 *   name: string,
 *   budget?: number,
 *   drawDate?: string(ISO),
 *   ownerId?: string
 * }
 * Respuestas:
 * - 201: { id: string }
 * - 400: { error: string }
 * - 500: { error: string }
 * Firestore:
 * - collection("groups"): { name, budget|null, drawDate|null, ownerId|null, createdAt: Date }
 */
app.post('/groups', async (req, res) => {
  try {
    const { name, budget, drawDate, ownerId, ownerName, ownerEmail } = req.body;
    if (!name) return res.status(400).json({ error: 'name es requerido' });
    if (!ownerId) return res.status(400).json({ error: 'ownerId es requerido' });

    let groupId;
    let groupRef;
    let groupSnap;

    do {
      groupId = generateGroupId();
      groupRef = db.collection('groups').doc(groupId);
      groupSnap = await groupRef.get();
    } while (groupSnap.exists);

    const participantRef = groupRef.collection('participants').doc(ownerId);

    const batch = db.batch();
    batch.set(groupRef, {
      name,
      budget: budget ?? null,
      drawDate: drawDate ?? null,
      ownerId: ownerId,
      createdAt: new Date(),
      status: 'created',
    });
    batch.set(participantRef, {
      uid: ownerId,
      name: ownerName ?? 'Owner',
      email: ownerEmail ?? null,
      createdAt: new Date(),
    });

    await batch.commit();

    res.status(201).json({ id: groupRef.id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error creando grupo' });
  }
});

/**
 * POST /groups/:groupId/participants
 * Agrega un participante a un grupo existente.
 * Body JSON:
 * {
 *   name: string,
 *   email?: string
 * }
 * Respuestas:
 * - 201: { id: string }
 * - 400 | 500: { error: string }
 * Firestore:
 * - collection("groups").doc(groupId).collection("participants").doc(participantId)
 */
app.post('/groups/:groupId/participants', async (req, res) => {
  try {
    const { groupId } = req.params;
    const { name, email, uid } = req.body;
    if (!name) return res.status(400).json({ error: 'name es requerido' });
    if (!uid) return res.status(400).json({ error: 'uid es requerido' });

    const groupRef = db.collection('groups').doc(groupId);
    const groupSnap = await groupRef.get();

    if (!groupSnap.exists) {
      return res.status(404).json({ error: 'El grupo no existe' });
    }

    const partRef = groupRef.collection('participants').doc(uid);

    await partRef.set({ uid, name, email: email ?? null, createdAt: new Date() });
    res.status(201).json({ id: partRef.id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error agregando participante' });
  }
});

/**
 * POST /groups/:groupId/draw
 * Ejecuta un sorteo simple (sin restricciones avanzadas).
 * Precondiciones: al menos 2 participantes en el grupo.
 * Algoritmo:
 * - Se barajan los IDs de los participantes (shuffle)
 * - Se rota el arreglo una posición (rotate) para evitar auto-asignaciones
 * - Se escribe en la subcolección "assignments" un doc por participante:
 *   { giverId, receiverId, createdAt }
 * Respuestas:
 * - 200: { ok: true, count: number }
 * - 400 | 500: { error: string }
 */
app.post('/groups/:groupId/draw', async (req, res) => {
  try {
    const { groupId } = req.params;
    const groupRef = db.collection('groups').doc(groupId);

    const assignmentsSnap = await groupRef.collection('assignments').limit(1).get();
    if (!assignmentsSnap.empty) {
      return res.status(400).json({ error: 'El sorteo ya se ha realizado' });
    }

    const partsSnap = await groupRef.collection('participants').get();
    const participants = partsSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    if (participants.length < 2) return res.status(400).json({ error: 'Mínimo 2 participantes' });

    // Algoritmo de sorteo que evita auto-asignaciones
    const givers = participants.map(p => p.id);
    let receivers;
    let hasSelfAssignment;

    do {
      // Barajamos la lista de receivers
      receivers = [...givers].sort(() => Math.random() - 0.5);
      // Comprobamos si hay alguna auto-asignación
      hasSelfAssignment = givers.some((giver, i) => giver === receivers[i]);
    } while (hasSelfAssignment);

    const batch = db.batch();
    givers.forEach((giverId, i) => {
      const receiverId = receivers[i];
      // Crear la asignación
      batch.set(
        db
          .collection('groups')
          .doc(groupId)
          .collection('assignments')
          .doc(giverId),
        { giverId, receiverId, createdAt: new Date() }
      );

      // Crear el chat para la asignación
      const participantsIds = [giverId, receiverId].sort();
      const chatId = participantsIds.join('_');
      const chatRef = db
        .collection('groups')
        .doc(groupId)
        .collection('chats')
        .doc(chatId);
      
      batch.set(chatRef, {
        participants: participantsIds,
        createdAt: new Date(),
      });
    });

    batch.update(groupRef, { status: 'active' });

    await batch.commit();
    res.json({ ok: true, count: participants.length });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error ejecutando sorteo' });
  }
});

/**
 * GET /groups/:groupId/chats/:chatId/messages
 * Devuelve los mensajes de un chat.
 * Respuestas:
 * - 200: [{ id, senderId, text, timestamp }]
 * - 500: { error: string }
 */
app.get('/groups/:groupId/chats/:chatId/messages', async (req, res) => {
  try {
    const { groupId, chatId } = req.params;
    const messagesSnap = await db
      .collection('groups')
      .doc(groupId)
      .collection('chats')
      .doc(chatId)
      .collection('messages')
      .orderBy('timestamp', 'asc')
      .get();

    const messages = messagesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json(messages);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error obteniendo mensajes' });
  }
});

/**
 * POST /groups/:groupId/chats/:chatId/messages
 * Envía un mensaje a un chat.
 * Body JSON: { senderId: string, text: string }
 * Respuestas:
 * - 201: { id, senderId, text, timestamp }
 * - 400 | 500: { error: string }
 */
app.post('/groups/:groupId/chats/:chatId/messages', async (req, res) => {
  try {
    const { groupId, chatId } = req.params;
    const { senderId, text } = req.body;

    if (!senderId || !text) {
      return res.status(400).json({ error: 'senderId y text son requeridos' });
    }

    const message = {
      senderId,
      text,
      timestamp: new Date(),
    };

    const messageRef = await db
      .collection('groups')
      .doc(groupId)
      .collection('chats')
      .doc(chatId)
      .collection('messages')
      .add(message);

    res.status(201).json({ id: messageRef.id, ...message });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error enviando mensaje' });
  }
});

/**
 * GET /groups/:groupId/assignments
 * Devuelve la asignación de un usuario en un grupo.
 * Query string:
 * ?userId: string
 * Respuestas:
 * - 200: { receiver: { uid, name, email }, giver: { uid, name, email } }
 * - 404: { error: string }
 * - 500: { error: string }
 */
app.get('/groups/:groupId/assignments', async (req, res) => {
  try {
    const { groupId } = req.params;
    const { userId } = req.query;
    if (!userId) return res.status(400).json({ error: 'userId es requerido' });

    const groupRef = db.collection('groups').doc(groupId);
    const assignmentSnap = await groupRef.collection('assignments').doc(userId).get();

    if (!assignmentSnap.exists) {
      return res.status(404).json({ error: 'Asignación no encontrada' });
    }

    const assignment = assignmentSnap.data();
    const receiverId = assignment.receiverId;

    const receiverSnap = await groupRef.collection('participants').doc(receiverId).get();
    const receiver = receiverSnap.data();

    const giverSnap = await groupRef.collection('assignments').where('receiverId', '==', userId).limit(1).get();
    const giverId = giverSnap.docs[0].id;
    const giverParticipantSnap = await groupRef.collection('participants').doc(giverId).get();
    const giver = giverParticipantSnap.data();

    res.json({ receiver, giver });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error obteniendo asignación' });
  }
});

/**
 * DELETE /groups/:groupId
 * Elimina un grupo y sus subcolecciones conocidas (participants, assignments).
 * Notas:
 * - Firestore no hace cascade delete automático; se borran manualmente los documentos.
 * - Si hay más de 500 documentos por subcolección, se procesan en lotes.
 * Respuestas:
 * - 200: { ok: true, deleted: { participants: number, assignments: number } }
 * - 500: { error: string }
 */
app.delete('/groups/:groupId', async (req, res) => {
  const { groupId } = req.params;
  try {
    const participantsSnap = await db
      .collection('groups')
      .doc(groupId)
      .collection('participants')
      .get();

    const assignmentsSnap = await db
      .collection('groups')
      .doc(groupId)
      .collection('assignments')
      .get();

    // Borrado en lotes de hasta 500 operaciones
    const deleteDocsInChunks = async (snap) => {
      const docs = snap.docs;
      let deletedCount = 0;
      for (let i = 0; i < docs.length; i += 450) {
        const chunk = docs.slice(i, i + 450);
        const batch = db.batch();
        chunk.forEach((doc) => batch.delete(doc.ref));
        await batch.commit();
        deletedCount += chunk.length;
      }
      return deletedCount;
    };

    const [participantsDeleted, assignmentsDeleted] = await Promise.all([
      deleteDocsInChunks(participantsSnap),
      deleteDocsInChunks(assignmentsSnap),
    ]);

    // Finalmente, borrar el doc del grupo
    await db.collection('groups').doc(groupId).delete();

    res.json({ ok: true, deleted: { participants: participantsDeleted, assignments: assignmentsDeleted } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error eliminando grupo' });
  }
});

/**
 * DELETE /groups/:groupId/participants/:participantId
 * Elimina un participante de un grupo y su asignación (si existe).
 * Notas:
 * - El doc de "assignments" usa el mismo ID del participante como giver.
 * Respuestas:
 * - 204 No Content
 * - 404 { error }
 * - 500 { error }
 */
app.delete('/groups/:groupId/participants/:participantId', async (req, res) => {
  const { groupId, participantId } = req.params;
  try {
    const participantRef = db
      .collection('groups')
      .doc(groupId)
      .collection('participants')
      .doc(participantId);

    const participantDoc = await participantRef.get();
    if (!participantDoc.exists) {
      return res.status(404).json({ error: 'Participante no encontrado' });
    }

    const batch = db.batch();
    batch.delete(participantRef);
    // Borra asignación si existe (mismo id)
    const assignmentRef = db
      .collection('groups')
      .doc(groupId)
      .collection('assignments')
      .doc(participantId);
    batch.delete(assignmentRef);
    await batch.commit();

    return res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error eliminando participante' });
  }
});

/**
 * GET /groups/:groupId/status
 * Devuelve el estado de un grupo.
 * Respuestas:
 * - 200: { status: string }
 * - 404: { error: string }
 * - 500: { error: string }
 */
app.get('/groups/:groupId/status', async (req, res) => {
  try {
    const { groupId } = req.params;
    const groupRef = db.collection('groups').doc(groupId);
    const groupSnap = await groupRef.get();

    if (!groupSnap.exists) {
      return res.status(404).json({ error: 'El grupo no existe' });
    }

    const groupData = groupSnap.data();
    res.json({ status: groupData.status });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error obteniendo el estado del grupo' });
  }
});

// Si corre en local levantamos el server, si es en Vercel exportamos app
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 4000;
  app.listen(PORT, () => console.log(`API escuchando en http://localhost:${PORT}`));
} else {
  app.listen(3000, () => console.log("Server ready on port 3000."));
}

export default app;
