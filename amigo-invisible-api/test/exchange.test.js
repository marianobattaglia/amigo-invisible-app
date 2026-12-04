import test from 'node:test';
import assert from 'node:assert/strict';
import { calendarDays, matchParticipants } from '../src/exchange.js';

test('two participants receive reciprocal assignments', () => {
  const result = matchParticipants(['a', 'b'], []);
  assert.equal(result.get('a'), 'b');
  assert.equal(result.get('b'), 'a');
});

test('constraints apply in both directions and the match covers everyone', () => {
  const ids = ['a', 'b', 'c', 'd'];
  const exclusions = [['a', 'b'], ['c', 'd']];
  for (let attempt = 0; attempt < 20; attempt++) {
    const result = matchParticipants(ids, exclusions);
    assert.equal(result.size, ids.length);
    assert.equal(new Set(result.values()).size, ids.length);
    for (const [giver, receiver] of result) {
      assert.notEqual(giver, receiver);
      assert.ok(!exclusions.some(([first, second]) =>
        (giver === first && receiver === second) || (giver === second && receiver === first)));
    }
  }
});

test('unsatisfiable exclusions return no assignment', () => {
  assert.equal(matchParticipants(['a', 'b', 'c'], [['a', 'b']]), null);
});

test('calendar comparison uses the group timezone and validates dates', () => {
  const now = new Date('2026-12-25T01:00:00Z');
  const localZone = 'America/Argentina/Buenos_Aires';
  assert.equal(calendarDays('2026-12-23', localZone, now), -1);
  assert.equal(calendarDays('2026-12-24', localZone, now), 0);
  assert.equal(calendarDays('2026-12-25', localZone, now), 1);
  assert.equal(calendarDays('2026-12-24', 'UTC', now), -1);
  assert.equal(calendarDays('2026-02-30', localZone, now), null);
  assert.equal(calendarDays('2026-12-24', 'invalid', now), null);
  assert.equal(calendarDays(null, localZone, now), null);
});
