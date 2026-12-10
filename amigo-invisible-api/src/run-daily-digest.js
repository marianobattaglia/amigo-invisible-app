import { db, adminAuth } from './firebase.js';
import { collectDigests, digestWindow, fixedDigestWindow, DIGEST_ZONE } from './daily-digest.js';
import { deliverDigests } from './digest-delivery.js';
import { gmailTransport, validEmail } from './digest-email.js';

async function main() {
  const env = process.env;
  if (env.DIGEST_ENABLED !== 'true') {
    console.log(JSON.stringify({ event: 'daily_digest_disabled' }));
    return;
  }
  const environment = env.DIGEST_ENVIRONMENT;
  if (!['staging', 'production'].includes(environment)) throw new Error('invalid_environment');
  const usingEmulator = Boolean(env.FIRESTORE_EMULATOR_HOST || env.FIREBASE_AUTH_EMULATOR_HOST);
  if (usingEmulator) throw new Error('live_job_requires_deployed_firebase');
  if (env.DIGEST_TIME_ZONE && env.DIGEST_TIME_ZONE !== DIGEST_ZONE) throw new Error('invalid_time_zone');
  const allowedEmails = environment === 'staging'
    ? new Set((env.DIGEST_TEST_EMAILS ?? '').split(',').map((email) => email.trim().toLowerCase()).filter(Boolean))
    : null;
  if (allowedEmails && (!allowedEmails.size || ![...allowedEmails].every(validEmail))) throw new Error('invalid_test_emails');
  const [from, clientId, clientSecret, refreshToken] = [env.DIGEST_FROM, env.GMAIL_CLIENT_ID, env.GMAIL_CLIENT_SECRET, env.GMAIL_REFRESH_TOKEN];
  if (!validEmail(from) || !clientId || !clientSecret || !refreshToken) throw new Error('invalid_gmail_configuration');
  const appUrl = new URL(env.DIGEST_APP_URL);
  if (appUrl.protocol !== 'https:' || appUrl.username || appUrl.password || appUrl.search || appUrl.hash) throw new Error('invalid_app_url');
  const proposedWindow = digestWindow(new Date(), env.DIGEST_CUTOFF_UTC, process.argv[2]);
  const window = await fixedDigestWindow(db, environment, proposedWindow);
  const digests = await collectDigests(db, window);
  if (!digests.size) {
    console.log(JSON.stringify({ event: 'daily_digest_empty', day: window.day }));
    return;
  }
  const send = await gmailTransport({ from, clientId, clientSecret, refreshToken });
  const counts = await deliverDigests({ db, auth: adminAuth, run: window.ref, digests, send, appUrl: appUrl.href, allowedEmails });
  console.log(JSON.stringify({ event: 'daily_digest_complete', day: window.day, ...counts }));
  if (counts.failed || counts.uncertain) process.exitCode = 1;
}

main().catch(() => {
  console.error(JSON.stringify({ event: 'daily_digest_failed' }));
  process.exitCode = 1;
});
