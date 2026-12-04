import { signOut } from 'firebase/auth';
import { auth } from '../firebase';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:4000';
function duration(value: string | undefined, fallback: number) {
  const milliseconds = Number(value);
  return Number.isSafeInteger(milliseconds) && milliseconds > 0 ? milliseconds : fallback;
}

const READY_MS = duration(import.meta.env.VITE_API_READY_MS, 15_000);
const DEADLINE_MS = duration(import.meta.env.VITE_API_TIMEOUT_MS, 45_000);
let readyUntil = 0;
let probe: Promise<void> | undefined;
let probeController: AbortController | undefined;
let waiters = 0;
const writes = new Map<string, { key: string; until: number }>();

export class ApiError extends Error {
  readonly fields: Record<string, string>;
  readonly status: number;

  constructor(message: string, fields: Record<string, string> = {}, status = 0) {
    super(message);
    this.fields = fields;
    this.status = status;
  }
}

function cancellable<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    const abort = () => reject(signal.reason);
    signal.addEventListener('abort', abort, { once: true });
    if (signal.aborted) abort();
    void promise.then(resolve, reject).finally(() => signal.removeEventListener('abort', abort));
  });
}

async function checkHealth(signal: AbortSignal) {
  let delay = 300;
  while (!signal.aborted) {
    try {
      const response = await fetch(`${API_BASE}/health`, {
        credentials: 'omit', cache: 'no-store',
        signal: AbortSignal.any([signal, AbortSignal.timeout(5_000)]),
      });
      if (response.ok) {
        readyUntil = Date.now() + READY_MS;
        return;
      }
    } catch {
      signal.throwIfAborted();
    }
    await cancellable(new Promise((resolve) => setTimeout(resolve, delay + Math.random() * 150)), signal);
    delay = Math.min(delay * 2, 3000);
  }
  signal.throwIfAborted();
}

async function available(signal: AbortSignal) {
  signal.throwIfAborted();
  if (Date.now() < readyUntil) return;
  if (!probe || probeController?.signal.aborted) {
    const controller = new AbortController();
    probeController = controller;
    probe = checkHealth(controller.signal).finally(() => {
      if (probeController === controller) {
        probe = undefined;
        probeController = undefined;
      }
    });
  }
  waiters++;
  try {
    await cancellable(probe, signal);
  } finally {
    if (--waiters === 0) probeController?.abort();
  }
}

function operationKey(account: string, path: string, method: string, body: RequestInit['body']) {
  const now = Date.now();
  for (const [key, entry] of writes) if (entry.until <= now) writes.delete(key);
  const fingerprint = JSON.stringify([account, method, path, body]);
  const key = writes.get(fingerprint)?.key ?? crypto.randomUUID();
  writes.set(fingerprint, { key, until: now + 24 * 60 * 60 * 1000 });
  return { fingerprint, key };
}

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const account = auth?.currentUser;
  const cancellation = init?.signal;
  const signal = AbortSignal.any([AbortSignal.timeout(DEADLINE_MS), ...(cancellation ? [cancellation] : [])]);
  const method = init?.method ?? 'GET';
  const keyed = (method === 'POST' && (path === '/groups' || /\/(draw|messages)$/.test(path))) ||
    (method === 'PUT' && path.endsWith('/wishes'));
  const operation = keyed && account ? operationKey(account.uid, path, method, init?.body) : undefined;
  const headers = new Headers(init?.headers);
  if (init?.body) headers.set('Content-Type', 'application/json');
  if (operation) headers.set('Idempotency-Key', operation.key);

  try {
    while (!signal.aborted) {
      if (!navigator.onLine) throw new ApiError('Sin conexión. Volvé a intentar cuando se restablezca.');
      await available(signal);
      const token = account && await cancellable(account.getIdToken(), signal);
      if (account !== auth?.currentUser) throw new ApiError('La sesión cambió. Volvé a iniciar la operación.', {}, 401);
      if (token) headers.set('Authorization', `Bearer ${token}`);
      let response: Response;
      let data: { error?: string; fields?: Record<string, string> };
      try {
        response = await fetch(`${API_BASE}${path}`, { ...init, headers, signal, cache: 'no-store' });
        const transient = [502, 503, 504].includes(response.status);
        data = response.status === 204 || transient ? {} : await response.json().catch((error: unknown) => {
          if (response.ok) throw error;
          return {};
        });
        signal.throwIfAborted();
      } catch (error) {
        signal.throwIfAborted();
        readyUntil = 0;
        if (method === 'GET' || operation) {
          await cancellable(new Promise((resolve) => setTimeout(resolve, 500)), signal);
          continue;
        }
        throw error;
      }
      if ([502, 503, 504].includes(response.status)) {
        readyUntil = 0;
        if (method === 'GET' || operation) {
          await cancellable(new Promise((resolve) => setTimeout(resolve, 500)), signal);
          continue;
        }
        throw new ApiError('No pudimos confirmar el resultado. Revisalo antes de volver a intentar.');
      }
      if (account !== auth?.currentUser) throw new ApiError('La sesión cambió.', {}, 401);
      if (operation && response.status < 500) writes.delete(operation.fingerprint);
      if (response.status === 401 && auth && account) {
        void signOut(auth).catch(() => { /* The request still reports the session error. */ });
      }
      if (!response.ok) throw new ApiError(data.error || 'No se pudo completar la operación.', data.fields, response.status);
      return data as T;
    }
  } catch (error) {
    cancellation?.throwIfAborted();
    if (error instanceof ApiError) throw error;
  }
  throw new ApiError('Se agotó el tiempo de espera. Volvé a intentar.');
}
