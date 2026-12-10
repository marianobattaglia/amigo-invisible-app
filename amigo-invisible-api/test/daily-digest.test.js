import assert from 'node:assert/strict';
import { test } from 'node:test';
import { digestWindow, latestMessages } from '../src/daily-digest.js';
import { gmailRawMessage, gmailTransport, renderDigest } from '../src/digest-email.js';

const now = new Date('2026-12-10T04:00:00.000Z');
const cutoff = '2026-12-10T00:00:00.000Z';
const appUrl = 'https://app.example.test/';
const messages = [
  { path: 'internal-secret-path', groupId: 'internal-group-id', groupName: 'Grupo <familiar>', role: 'secret', text: '<img src=x>\nMensaje', timestamp: '2026-12-09T22:50:00.000Z' },
  { path: 'internal-recipient-path', groupId: 'internal-group-id', groupName: 'Grupo <familiar>', role: 'recipient', text: 'a'.repeat(4000), timestamp: '2026-12-09T21:30:00.000Z' },
];

test('a UTC midnight schedule uses the previous Buenos Aires calendar day', () => {
  const window = digestWindow(now, '00:00');
  assert.equal(window.day, '2026-12-09');
  assert.equal(window.start.toISOString(), '2026-12-09T03:00:00.000Z');
  assert.equal(window.cutoff.toISOString(), cutoff);
  assert.equal(digestWindow(new Date('2026-12-12'), '00:00', cutoff).day, window.day);
  assert.throws(() => digestWindow(now, '25:00'));
  assert.throws(() => digestWindow(now, '00:00', '2026-12-11T00:00:00.000Z'));
});

test('latest messages are deduplicated and limited across groups and roles', () => {
  const sample = Array.from({ length: 11 }, (_, i) => ({
    ...messages[i % 2], groupId: String(i % 3), path: String(i),
    timestamp: new Date(Date.UTC(2026, 11, 9, 20, i)).toISOString(),
  }));
  assert.deepEqual(latestMessages([...sample, sample[10]]).map(({ path }) => Number(path)), [10, 9, 8, 7, 6, 5, 4, 3]);
});

test('email escapes message and group text, omits internal identifiers, and uses a fluid layout', () => {
  const content = renderDigest(messages, appUrl);
  assert.match(content.html, /&lt;img src=x&gt;<br>Mensaje/);
  assert.match(content.html, /Grupo &lt;familiar&gt;/);
  assert.match(content.html, /width:100%;max-width:620px/);
  assert.match(content.html, /overflow-wrap:anywhere;word-break:break-word/);
  for (const type of ['html', 'text']) {
    assert.match(content[type], /Amigo Invisible/);
    assert.match(content[type], /Destinatario/);
    assert.doesNotMatch(content[type], /internal-/);
  }
  const raw = Buffer.from(gmailRawMessage('from@example.test', 'to@example.test', content), 'base64url').toString();
  assert.match(raw, /To: to@example.test\r\n/);
  assert.match(raw, /multipart\/alternative/);
  assert.match(raw, /Content-Type: text\/plain/);
  assert.match(raw, /Content-Type: text\/html/);
  assert.throws(() => gmailRawMessage('from@example.test', 'to@example.test\r\nBcc: x@example.test', content));
});

test('Gmail transport uses a refreshed token and distinguishes rejected and uncertain submissions', async () => {
  const config = { clientId: 'id', clientSecret: 'secret', refreshToken: 'refresh', from: 'from@example.test' };
  const statuses = [200, 429, 503, 'disconnect'];
  const send = await gmailTransport(config, async (url, options) => {
    if (url.startsWith('https://oauth2.googleapis.com/')) {
      assert.equal(options.body.get('grant_type'), 'refresh_token');
      return Response.json({ access_token: 'test-access' });
    }
    assert.equal(options.headers.Authorization, 'Bearer test-access');
    assert.ok(JSON.parse(options.body).raw);
    const status = statuses.shift();
    if (status === 'disconnect') throw new Error('connection lost');
    return new Response(null, { status });
  });
  for (const expected of ['sent', 'failed', 'uncertain', 'uncertain']) {
    assert.equal(await send('to@example.test', renderDigest(messages, appUrl)), expected);
  }
});
