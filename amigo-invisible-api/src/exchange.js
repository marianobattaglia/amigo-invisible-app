import { randomInt } from 'node:crypto';

const DAY = 86_400_000;

export function calendarDays(date, timeZone, now = new Date()) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const target = new Date(date);
  if (!Number.isFinite(+target) || target.toISOString().slice(0, 10) !== date) return null;
  try {
    const dayParts = new Intl.DateTimeFormat('en', {
      timeZone: timeZone || 'UTC', year: 'numeric', month: '2-digit', day: '2-digit',
    }).formatToParts(now);
    const values = Object.fromEntries(dayParts.map(({ type, value }) => [type, value]));
    const today = Date.parse(`${values.year}-${values.month}-${values.day}`);
    return (+target - today) / DAY;
  } catch {
    return null;
  }
}

function shuffle(values) {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index--) {
    const swap = randomInt(index + 1);
    [result[index], result[swap]] = [result[swap], result[index]];
  }
  return result;
}

export function matchParticipants(ids, exclusions) {
  const blocked = new Map(ids.map((id) => [id, new Set([id])]));
  for (const [first, second] of exclusions) {
    blocked.get(first).add(second);
    blocked.get(second).add(first);
  }
  const candidates = new Map(ids.map((giver) => [giver, shuffle(ids.filter((id) => !blocked.get(giver).has(id)))]));
  const giversByReceiver = new Map();
  function assign(giver, visited) {
    for (const receiver of candidates.get(giver)) {
      if (visited.has(receiver)) continue;
      visited.add(receiver);
      const previous = giversByReceiver.get(receiver);
      if (previous === undefined || assign(previous, visited)) {
        giversByReceiver.set(receiver, giver);
        return true;
      }
    }
    return false;
  }
  for (const giver of shuffle(ids)) {
    if (!assign(giver, new Set())) return null;
  }
  return new Map([...giversByReceiver].map(([receiver, giver]) => [giver, receiver]));
}
