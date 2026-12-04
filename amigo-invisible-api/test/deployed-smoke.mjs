import { randomUUID } from 'node:crypto';

function testOrigin(value) {
  const address = new URL(value ?? '');
  const local = ['localhost', '127.0.0.1'].includes(address.hostname);
  if ((!local && address.protocol !== 'https:') || address.username || address.password || address.href !== address.origin + '/') {
    throw new Error('Use a plain HTTPS origin or a local emulator origin.');
  }
  return address;
}

const origin = testOrigin(process.env.SMOKE_API_ORIGIN);
const web = process.env.SMOKE_WEB_ORIGIN && testOrigin(process.env.SMOKE_WEB_ORIGIN);
const { SMOKE_OWNER_TOKEN: owner, SMOKE_MEMBER_TOKEN: member, SMOKE_OUTSIDER_TOKEN: outsider } = process.env;
if (!owner || !member || !outsider || new Set([owner, member, outsider]).size !== 3) {
  throw new Error('Provide Firebase ID tokens for three distinct test accounts.');
}

const marker = 'PRIVACY-CHECK-' + randomUUID();
const startedAt = new Date().toISOString();
let group;
let chatId;

async function call(path, token, method = 'GET', body, key) {
  const response = await fetch(new URL(path, origin), {
    method, redirect: 'error', signal: AbortSignal.timeout(60_000),
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: 'Bearer ' + token }),
      ...(key && { 'Idempotency-Key': key }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, data: await response.json().catch(() => null) };
}

class SmokeFailure extends Error {}

function check(condition, label) {
  if (!condition) throw new SmokeFailure(label);
}

try {
  check((await call('/health')).data?.ok === true, 'Health check failed.');
  const create = await call('/groups', owner, 'POST', {
    name: 'Grupo de verificación', ownerName: 'Organizador de prueba', budget: 1,
    budgetType: 'maximum', exchangeDate: '2099-12-24', timeZone: 'UTC',
  }, randomUUID());
  check(create.status === 201 && typeof create.data?.id === 'string', 'Test group creation failed.');
  group = '/groups/' + encodeURIComponent(create.data.id);
  check((await call(group + '/participants', member, 'POST', { name: 'Integrante de prueba' })).status === 201, 'Test member could not join.');
  check((await call(group, outsider)).status === 404, 'Outsider group access check failed.');
  check((await call(group + '/draw', member, 'POST', {})).status === 403, 'Organizer permission check failed.');
  check((await call(group + '/draw', owner, 'POST', {}, randomUUID())).status === 200, 'Test draw failed.');
  const sender = (await call(group + '/chats', owner)).data?.find((chat) => chat.role === 'recipient');
  const receiver = (await call(group + '/chats', member)).data?.find((chat) => chat.role === 'secret');
  check(sender?.id && receiver?.id && receiver.name === 'Mi amigo invisible', 'Anonymous chat check failed.');
  chatId = receiver.id;
  const thread = group + '/chats/' + encodeURIComponent(chatId) + '/messages';
  const sendPath = group + '/chats/' + encodeURIComponent(sender.id) + '/messages';
  const key = randomUUID();
  const sent = await call(sendPath, owner, 'POST', { text: marker }, key);
  const replay = await call(sendPath, owner, 'POST', { text: marker }, key);
  check(sent.status === 201 && replay.status === 201 && sent.data?.id === replay.data?.id, 'Message replay check failed.');
  const received = await call(thread, member);
  const messages = Array.isArray(received.data) ? received.data.filter((message) => message.text === marker) : [];
  check(received.status === 200 && messages.length === 1 && messages[0].mine === false &&
    Object.keys(messages[0]).sort().join(',') === 'id,mine,text,timestamp', 'Authorized message projection check failed.');
  if (web) {
    const page = await fetch(new URL(group + '/chats/' + encodeURIComponent(chatId), web), {
      redirect: 'error', signal: AbortSignal.timeout(30_000),
    });
    check(page.ok && page.headers.get('content-type')?.includes('text/html'), 'Frontend deep-link fallback check failed.');
    await page.body?.cancel();
  }
  const denied = await call(thread, outsider);
  check(denied.status === 404 && !JSON.stringify(denied.data).includes(marker), 'Outsider chat access check failed.');
} catch (error) {
  console.error(error instanceof SmokeFailure ? error.message : 'Smoke test failed while calling the API.');
  process.exitCode = 1;
} finally {
  if (group) {
    try {
      check((await call(group, owner, 'DELETE')).status === 200, 'Test group cleanup failed.');
    } catch {
      console.error('Test group cleanup failed.');
      process.exitCode = 1;
    }
  }
  console.log(JSON.stringify({ ok: !process.exitCode, startedAt, endedAt: new Date().toISOString(), marker, groupPath: group, chatId, frontendChecked: Boolean(web) }));
}
