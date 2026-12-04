import { randomUUID } from 'node:crypto';
import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const projectId = 'amigo-invisible-staging';
const serviceAccountId = `staging-smoke@${projectId}.iam.gserviceaccount.com`;
const apiOrigin = 'https://amigo-invisible-staging-api.onrender.com';
const webOrigin = 'https://amigo-invisible-staging-web.vercel.app';
const apiKey = process.env.STAGING_FIREBASE_WEB_API_KEY;
const authUrl = 'https://identitytoolkit.googleapis.com/v1/accounts:';
const accounts = [];

async function firebaseRequest(action, body) {
  const response = await fetch(`${authUrl}${action}?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`Firebase account operation failed (HTTP ${response.status}).`);
  return response.json();
}

async function waitForApi() {
  const deadline = Date.now() + 120_000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${apiOrigin}/health`, { signal: AbortSignal.timeout(10_000) });
      if (response.ok && (await response.json()).ok === true) return;
    } catch {
      // Render may be starting up.
    }
    await new Promise((resolve) => setTimeout(resolve, 3000));
  }
  throw new Error('The staging API did not become ready.');
}

try {
  if (!apiKey || process.env.FIREBASE_AUTH_EMULATOR_HOST) throw new Error('Invalid staging Auth configuration.');
  await waitForApi();
  const auth = getAuth(initializeApp({ projectId, serviceAccountId, credential: applicationDefault() }));
  for (const role of ['OWNER', 'MEMBER', 'OUTSIDER']) {
    const uid = `staging-smoke-${randomUUID()}`;
    const token = await auth.createCustomToken(uid);
    const result = await firebaseRequest('signInWithCustomToken', { token, returnSecureToken: true });
    if (typeof result.idToken !== 'string') throw new Error('Firebase did not return a test account token.');
    accounts.push(result.idToken);
    if (result.localId !== uid) throw new Error('Firebase returned an unexpected test account.');
    // Confirm the token was issued by staging before sending it to the API.
    const claims = JSON.parse(Buffer.from(result.idToken.split('.')[1], 'base64url').toString('utf8'));
    if (claims.aud !== projectId || claims.iss !== `https://securetoken.google.com/${projectId}`) {
      throw new Error('Firebase returned a token for a different project.');
    }
    process.env[`SMOKE_${role}_TOKEN`] = result.idToken;
  }
  process.env.SMOKE_API_ORIGIN = apiOrigin;
  process.env.SMOKE_WEB_ORIGIN = webOrigin;
  await import('./deployed-smoke.mjs');
} catch {
  console.error('Staging smoke setup or execution failed.');
  process.exitCode = 1;
} finally {
  const cleanup = await Promise.allSettled(accounts.map((idToken) => firebaseRequest('delete', { idToken })));
  if (cleanup.some(({ status }) => status === 'rejected')) {
    console.error('A temporary Firebase account could not be removed.');
    process.exitCode = 1;
  }
}
