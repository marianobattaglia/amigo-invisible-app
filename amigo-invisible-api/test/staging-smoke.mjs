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
let phase = "configuration";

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
  phase = "staging API readiness";
  await waitForApi();
  const auth = getAuth(initializeApp({ projectId, serviceAccountId, credential: applicationDefault() }));
  for (const role of ['OWNER', 'MEMBER', 'OUTSIDER']) {
    const uid = `staging-smoke-${randomUUID()}`;
    phase = "IAM token signing";
    const token = await auth.createCustomToken(uid);
    phase = "Firebase token exchange";
    const result = await firebaseRequest('signInWithCustomToken', { token, returnSecureToken: true });
    if (typeof result.idToken !== 'string') throw new Error('Firebase did not return a test account token.');
    // The custom-token exchange returns an ID token without a separate localId.
    phase = "Firebase ID token validation";
    const claims = JSON.parse(Buffer.from(result.idToken.split('.')[1], 'base64url').toString('utf8'));
    if (claims.sub !== uid || claims.aud !== projectId || claims.iss !== `https://securetoken.google.com/${projectId}`) {
      throw new Error('Firebase returned a token for an unexpected staging account.');
    }
    accounts.push(result.idToken);
    process.env[`SMOKE_${role}_TOKEN`] = result.idToken;
  }
  process.env.SMOKE_API_ORIGIN = apiOrigin;
  process.env.SMOKE_WEB_ORIGIN = webOrigin;
  phase = "deployed smoke test";
  await import('./deployed-smoke.mjs');
} catch {
  console.error(`Staging smoke failed during ${phase}.`);
  process.exitCode = 1;
} finally {
  const cleanup = await Promise.allSettled(accounts.map((idToken) => firebaseRequest('delete', { idToken })));
  if (cleanup.some(({ status }) => status === 'rejected')) {
    console.error('A temporary Firebase account could not be removed.');
    process.exitCode = 1;
  }
}
