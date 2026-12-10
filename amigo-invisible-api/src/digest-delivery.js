import { FieldValue } from 'firebase-admin/firestore';
import { opaque } from './chat-threads.js';
import { renderDigest, validEmail } from './digest-email.js';

export async function deliverDigests({ db, auth, run, digests, send, appUrl, allowedEmails }) {
  const counts = { sent: 0, failed: 0, uncertain: 0, skipped: 0 };
  for (const [uid, candidates] of digests) {
    const ref = run.collection('deliveries').doc(opaque(uid));
    try {
      let user;
      try {
        user = await auth.getUser(uid);
      } catch (error) {
        if (error.code !== 'auth/user-not-found') throw error;
      }
      if (!user?.emailVerified || user.disabled || !validEmail(user.email)
        || (allowedEmails && !allowedEmails.has(user.email.toLowerCase()))) {
        counts.skipped++;
        continue;
      }
      const messages = await db.runTransaction(async (tx) => {
        const delivery = await tx.get(ref);
        if (delivery.exists && delivery.get('state') !== 'failed') return [];
        const pending = delivery.get('messages') ?? candidates;
        const validGroups = new Set();
        const groupRefs = [...new Set(pending.map(({ groupId }) => groupId))]
          .map((id) => db.collection('groups').doc(id));
        for (const group of groupRefs) {
          const [settings, member] = await tx.getAll(group, group.collection('participants').doc(uid));
          if (settings.get('dailyDigestEnabled') === true && settings.get('status') === 'active' && member.exists) {
            validGroups.add(group.id);
          }
        }
        const selected = pending.filter(({ groupId }) => validGroups.has(groupId));
        if (!selected.length) return [];
        tx.set(ref, { state: 'sending', messages: selected, updatedAt: new Date() });
        return selected;
      });
      if (!messages.length) {
        counts.skipped++;
        continue;
      }
      // A stranded 'sending' reservation is treated as uncertain, even after a job restart.
      const state = await send(user.email, renderDigest(messages, appUrl));
      await ref.update({
        state, updatedAt: new Date(),
        ...(state === 'failed' ? {} : { messages: FieldValue.delete() }),
      });
      counts[state]++;
    } catch {
      counts.failed++;
    }
  }
  return counts;
}
