import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import ts from 'typescript';

const source = await readFile(new URL('../src/api/client.ts', import.meta.url), 'utf8');
const fixture = source
  .replace("import { signOut } from 'firebase/auth';", "const signOut = async () => {};")
  .replace("import { auth } from '../firebase';", "const auth = { currentUser: { uid: 'test', getIdToken: async () => 'token' } };")
  .replaceAll('import.meta.env', '({ VITE_API_TIMEOUT_MS: "2000" })');
const compiled = ts.transpileModule(fixture, {
  compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext },
}).outputText;
Object.defineProperty(navigator, 'onLine', { configurable: true, writable: true, value: true });

test('shares a cold health check and reuses recent readiness', async (t) => {
  t.mock.property(navigator, 'onLine', true);
  let checks = 0;
  let operations = 0;
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    if (url.endsWith('/health')) {
      checks++;
      assert.equal(init.credentials, 'omit');
      assert.equal(init.headers, undefined);
      if (checks === 1) return new Response(null, { status: 503 });
      return Response.json({ ok: true });
    }
    operations++;
    assert.equal(init.headers.get('Authorization'), 'Bearer token');
    return Response.json([]);
  });
  const { request } = await import(`data:text/javascript,${encodeURIComponent(compiled)}#shared`);
  await Promise.all([request('/groups'), request('/notifications')]);
  await request('/groups');
  assert.equal(checks, 2);
  assert.equal(operations, 3);
});

test('reuses the write key after a lost response and surfaces definitive errors', async (t) => {
  t.mock.property(navigator, 'onLine', true);
  const keys = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    if (url.endsWith('/health')) return Response.json({ ok: true });
    if (url.endsWith('/notifications')) return Response.json({ error: 'Sesión inválida' }, { status: 401 });
    keys.push(init.headers.get('Idempotency-Key'));
    if (keys.length === 1) throw new TypeError('Connection lost');
    return Response.json({ id: 'created' }, { status: 201 });
  });
  const { request, ApiError } = await import(`data:text/javascript,${encodeURIComponent(compiled)}#write`);
  assert.deepEqual(await request('/groups', { method: 'POST', body: '{}' }), { id: 'created' });
  assert.equal(keys.length, 2);
  assert.ok(keys[0]);
  assert.equal(keys[0], keys[1]);
  await assert.rejects(request('/notifications'), (error) => error instanceof ApiError && error.status === 401);
});

test('reports offline and cancels a waiting operation', async (t) => {
  const connectivity = t.mock.property(navigator, 'onLine', false);
  const { request } = await import(`data:text/javascript,${encodeURIComponent(compiled)}#offline`);
  await assert.rejects(request('/groups'), /Sin conexión/);
  connectivity.mock.restore();
  t.mock.property(navigator, 'onLine', true);
  t.mock.method(globalThis, 'fetch', async (_url, { signal }) => new Promise((_resolve, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason), { once: true });
  }));
  const controller = new AbortController();
  const operation = request('/groups', { signal: controller.signal });
  controller.abort();
  await assert.rejects(operation, { name: 'AbortError' });
});
