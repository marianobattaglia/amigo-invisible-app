import { createHash } from 'node:crypto';

// Scope public chat identifiers to the viewer and role.
export const opaque = (...parts) => createHash('sha256').update(JSON.stringify(parts)).digest('hex');

export function chatThreads(group, uid, incoming, outgoing) {
  const reciprocal = incoming.giverId === outgoing.receiverId;
  const chats = group.collection('chats');
  const legacy = (assignment) => chats.doc([assignment.giverId, assignment.receiverId].sort().join('_'));
  const thread = (assignment, role) => ({
    id: opaque(group.id, uid, role),
    otherId: role === 'incoming' ? assignment.giverId : assignment.receiverId,
    otherRole: role === 'incoming' ? 'outgoing' : 'incoming',
    ref: chats.doc(assignment.chatId || `directed-${opaque(assignment.giverId, assignment.receiverId)}`),
    history: !assignment.chatId && !reciprocal ? legacy(assignment) : null,
  });
  return {
    incoming: thread(incoming, 'incoming'),
    outgoing: thread(outgoing, 'outgoing'),
    archive: reciprocal && !incoming.chatId && !outgoing.chatId
      ? { id: opaque(group.id, uid, 'archive'), ref: legacy(incoming), name: 'Historial compartido', role: 'archive' }
      : null,
  };
}
