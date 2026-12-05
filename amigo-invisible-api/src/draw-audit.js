import { createHash, timingSafeEqual } from 'node:crypto';

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const digest = (value) => sha256(JSON.stringify(value));
const isDigest = (value) => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const assignmentDigest = (pairs) => digest(pairs.map((pair) => JSON.stringify(pair)).sort());
const result = (condition) => condition ? 'pass' : 'fail';

export const drawEvidenceRef = (group) => group.collection('drawAudit').doc('confirmed');

export function auditAuthorized(header, expectedDigest) {
  const token = header?.match(/^Bearer ([a-f0-9]{64})$/i)?.[1];
  return Boolean(token && isDigest(expectedDigest) && timingSafeEqual(
    Buffer.from(sha256(token), 'hex'), Buffer.from(expectedDigest, 'hex'),
  ));
}

export function createDrawEvidence(ids, exclusions, matches, confirmedAt) {
  const pairs = new Set(exclusions.map((pair) => JSON.stringify([...pair].sort())));
  return {
    version: 1,
    confirmedAt,
    roster: [...ids].sort(),
    exclusions: [...pairs].sort().map((pair) => {
      const [first, second] = JSON.parse(pair);
      return { first, second };
    }),
    assignmentDigest: assignmentDigest([...matches]),
  };
}

function validEvidence(evidence) {
  if (evidence?.version !== 1 || !Number.isFinite(evidence.confirmedAt?.toMillis?.()) ||
      !isDigest(evidence.assignmentDigest) || !Array.isArray(evidence.roster) ||
      !Array.isArray(evidence.exclusions)) return false;
  const roster = new Set(evidence.roster);
  return roster.size >= 2 && roster.size === evidence.roster.length &&
    evidence.roster.every((id) => typeof id === 'string' && id.length > 0) &&
    evidence.exclusions.every((pair) => pair && roster.has(pair.first) && roster.has(pair.second) &&
      pair.first < pair.second);
}

export function drawAuditReport(groupId, data, isDrawDone, participants, assignments, evidence) {
  const valid = validEvidence(evidence);
  const roster = new Set(valid ? evidence.roster : participants.keys());
  const givers = new Set(assignments.map(({ giverId }) => giverId));
  const receivers = new Set(assignments.map(({ receiverId }) => receiverId));
  const referencesValid = assignments.every(({ id, giverId, receiverId }) =>
    id === giverId && roster.has(giverId) && roster.has(receiverId));
  const coverage = roster.size >= 2 && [...roster].every((id) => givers.has(id) && receivers.has(id));
  const pairs = assignments.map(({ giverId, receiverId }) => [giverId, receiverId]);
  const blocked = new Set(valid ? evidence.exclusions.map(({ first, second }) => JSON.stringify([first, second])) : []);
  const date = data.drawDate?.toMillis?.();
  const consistent = valid && referencesValid && roster.size === participants.size &&
    [...roster].every((id) => participants.has(id)) && date === evidence.confirmedAt.toMillis() &&
    assignmentDigest(pairs) === evidence.assignmentDigest;
  const check = (condition) => isDrawDone ? result(condition) : 'not_applicable';
  const identity = (id) => ({
    id: digest([groupId, 'draw-audit', id]),
    name: participants.get(id) ?? null,
  });

  return {
    groupId,
    isDrawDone,
    drawDate: Number.isFinite(date) ? new Date(date).toISOString() : null,
    participantCount: participants.size,
    assignmentCount: assignments.length,
    evidence: evidence ? (valid ? 'recorded' : 'invalid') : 'missing',
    exclusions: isDrawDone && valid
      ? evidence.exclusions.map(({ first, second }) => [identity(first), identity(second)])
      : null,
    checks: {
      coverage: check(coverage),
      uniqueness: check(givers.size === assignments.length && receivers.size === assignments.length),
      validParticipants: check(referencesValid),
      noSelfAssignment: check(pairs.every(([giver, receiver]) => giver !== receiver)),
      exclusions: isDrawDone && !valid ? 'unknown' : check(referencesValid &&
        pairs.every((pair) => !blocked.has(JSON.stringify([...pair].sort())))),
      confirmedResult: isDrawDone
        ? (evidence ? result(consistent) : 'unknown')
        : (evidence || assignments.length ? 'fail' : 'not_applicable'),
    },
  };
}
