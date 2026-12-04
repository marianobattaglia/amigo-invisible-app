import assert from 'node:assert/strict';
import test from 'node:test';
import { deploymentMatches, previewOrigin } from './staging-previews.mjs';

const provider = { actorId: '42', environment: 'render-preview', prefix: 'amigo-invisible-staging-api-', suffix: '.onrender.com' };
const sha = 'a'.repeat(40);
const deployment = { sha, environment: provider.environment, production_environment: false, creator: { id: 42 } };
const url = 'https://amigo-invisible-staging-api-pr-1.onrender.com';

test('matches only the requested commit, preview environment and deployment publisher', () => {
  assert.equal(deploymentMatches(deployment, sha, provider), true);
  for (const change of [{ sha: 'b'.repeat(40) }, { environment: 'production' }, { production_environment: true }, { creator: { id: 43 } }]) {
    assert.equal(deploymentMatches({ ...deployment, ...change }, sha, provider), false);
  }
});

test('requires a successful provider status on an allowed HTTPS preview origin', () => {
  const status = { creator: { id: 42 }, state: 'success', environment_url: url };
  assert.equal(previewOrigin(status, provider), url);
  for (const change of [
    { state: 'pending' },
    { creator: { id: 43 } },
    { environment_url: 'https://amigo-invisible-staging-api.onrender.com' },
    { environment_url: url + '.example.test' },
    { environment_url: url.replace('https:', 'http:') },
    { environment_url: url.replace('https://', 'https://name@') },
    { environment_url: url + ':444' },
  ]) {
    assert.equal(previewOrigin({ ...status, ...change }, provider), null);
  }
});
