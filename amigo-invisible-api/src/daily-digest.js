import { chatThreads, opaque } from './chat-threads.js';

export const DIGEST_ZONE = 'America/Argentina/Buenos_Aires';
const localDay = (date) => new Intl.DateTimeFormat('sv-SE', { timeZone: DIGEST_ZONE, dateStyle: 'short' }).format(date);

export function digestWindow(now, utcTime, requestedCutoff) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(utcTime)) throw new Error('invalid_schedule');
  const cutoff = new Date(now);
  const [hour, minute] = utcTime.split(':').map(Number);
  cutoff.setUTCHours(hour, minute, 0, 0);
  if (cutoff > now) cutoff.setUTCDate(cutoff.getUTCDate() - 1);
  if (requestedCutoff) {
    const explicit = new Date(requestedCutoff);
    if (!Number.isFinite(+explicit) || explicit.toISOString() !== requestedCutoff || explicit > now) throw new Error('invalid_cutoff');
    cutoff.setTime(+explicit);
  }
  const day = localDay(cutoff);
  // Resolve local midnight against the timezone database, including offsets with minutes.
  const nominal = Date.parse(`${day}T00:00:00Z`);
  const tz = new Intl.DateTimeFormat('en', { timeZone: DIGEST_ZONE, timeZoneName: 'longOffset' });
  const offset = tz.formatToParts(new Date(nominal + 12 * 3_600_000)).find(({ type }) => type === 'timeZoneName').value;
  const start = new Date(`${day}T00:00:00${offset.slice(3)}`);
  return { day, start, cutoff };
}

export function latestMessages(messages) {
  const unique = new Map(messages.map((message) => [message.path, message]));
  return [...unique.values()].sort((a, b) => b.timestamp.localeCompare(a.timestamp) || b.path.localeCompare(a.path)).slice(0, 8);
}

export async function collectDigests(db, { start, cutoff }) {
  const groups = await db.collection('groups').where('dailyDigestEnabled', '==', true).get();
  const digests = new Map();
  for (const group of groups.docs) {
    if (group.get('status') !== 'active') continue;
    const [assignments, participants] = await Promise.all([
      group.ref.collection('assignments').get(),
      group.ref.collection('participants').get(),
    ]);
    const members = new Set(participants.docs.map(({ id }) => id));
    const outgoing = new Map();
    const incoming = new Map();
    for (const doc of assignments.docs) {
      const assignment = doc.data();
      if (!members.has(assignment.giverId) || !members.has(assignment.receiverId)) continue;
      outgoing.set(assignment.giverId, assignment);
      incoming.set(assignment.receiverId, assignment);
    }
    const histories = new Map();
    for (const uid of members) {
      if (!incoming.has(uid) || !outgoing.has(uid)) continue;
      const threads = chatThreads(group.ref, uid, incoming.get(uid), outgoing.get(uid));
      for (const [direction, role] of [['incoming', 'secret'], ['outgoing', 'recipient']]) {
        const { ref, history, otherId } = threads[direction];
        for (const source of [ref, history].filter(Boolean)) {
          if (!histories.has(source.path)) {
            histories.set(source.path, await source.collection('messages')
              .where('timestamp', '>=', start).where('timestamp', '<', cutoff).get());
          }
          const messages = histories.get(source.path).docs
            .filter((doc) => doc.get('senderId') === otherId && typeof doc.get('text') === 'string')
            .map((doc) => ({
              path: doc.ref.path, groupId: group.id, groupName: group.get('name') || 'Grupo',
              role, text: doc.get('text'), timestamp: doc.get('timestamp').toDate().toISOString(),
            }));
          if (messages.length) digests.set(uid, latestMessages([...(digests.get(uid) || []), ...messages]));
        }
      }
    }
  }
  return digests;
}

export async function fixedDigestWindow(db, environment, window) {
  const ref = db.collection('dailyDigestRuns').doc(opaque(environment, window.day));
  const cutoff = await db.runTransaction(async (tx) => {
    const existing = await tx.get(ref);
    if (existing.exists) return existing.get('cutoff').toDate();
    tx.create(ref, { day: window.day, cutoff: window.cutoff });
    return window.cutoff;
  });
  return { ...window, cutoff, ref };
}
