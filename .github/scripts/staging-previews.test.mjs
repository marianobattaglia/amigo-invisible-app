import assert from 'node:assert/strict';
import test from 'node:test';
import { deploymentMatches, previewOrigin, vercelReady } from './staging-previews.mjs';

const sha = 'a'.repeat(40);
const branch = 'ci/staging-preview-check';
const deployment = { sha, ref: branch, environment: branch + ' - amigo-invisible-staging-api PR #5', production_environment: false };
const renderUrl = 'https://amigo-invisible-staging-api-pr-5.onrender.com';
const vercel = { state: 'success', context: 'Vercel – amigo-invisible-staging-web', creator: { id: 35613825 },
  target_url: 'https://vercel.com/marianobattaglias-projects/amigo-invisible-staging-web/previewId' };

test('matches the exact Render commit, branch and PR preview', () => {
  assert.equal(deploymentMatches(deployment, sha, branch, 5), true);
  for (const change of [{ sha: 'b'.repeat(40) }, { ref: 'another-branch' }, { environment: 'production' }, { production_environment: true }]) {
    assert.equal(deploymentMatches({ ...deployment, ...change }, sha, branch, 5), false);
  }
  assert.equal(deploymentMatches(deployment, sha, branch, 6), false);
});

test('accepts only a successful Render app status on the exact preview origin', () => {
  const status = { performed_via_github_app: { slug: 'render' }, state: 'success', environment_url: renderUrl };
  assert.equal(previewOrigin(status, 5), renderUrl);
  for (const change of [
    { state: 'pending' },
    { performed_via_github_app: null },
    { environment_url: 'https://amigo-invisible-staging-api-pr-6.onrender.com' },
    { environment_url: renderUrl + '.example.test' },
    { environment_url: renderUrl.replace('https:', 'http:') },
    { environment_url: renderUrl.replace('https://', 'https://name@') },
  ]) {
    assert.equal(previewOrigin({ ...status, ...change }, 5), null);
  }
});

test('accepts only the latest status from the official Vercel bot for the staging project', () => {
  assert.equal(vercelReady([vercel]), true);
  assert.equal(vercelReady([{ ...vercel, state: 'pending' }, vercel]), false);
  assert.equal(vercelReady([{ ...vercel, creator: { id: 42 } }]), false);
  assert.equal(vercelReady([{ ...vercel, target_url: vercel.target_url.replace('staging-web', 'app-mb') }]), false);
  assert.equal(vercelReady([{ ...vercel, context: 'Vercel – amigo-invisible-app-mb' }]), false);
});
