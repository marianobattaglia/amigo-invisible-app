import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

export function deploymentMatches(deployment, sha, provider) {
  return deployment.sha === sha &&
    deployment.environment === provider.environment &&
    deployment.production_environment === false &&
    String(deployment.creator?.id) === provider.actorId;
}

export function previewOrigin(status, provider) {
  if (status?.state !== 'success' || String(status.creator?.id) !== provider.actorId) return null;
  try {
    const url = new URL(status.environment_url);
    if (url.protocol === 'https:' && !url.username && !url.password && !url.port &&
        url.hostname.startsWith(provider.prefix) && url.hostname.endsWith(provider.suffix)) {
      return url.origin;
    }
  } catch {
    // A provider status without a valid preview URL is inconclusive.
  }
  return null;
}

async function checkPreviews() {
  const event = JSON.parse(await readFile(process.env.GITHUB_EVENT_PATH, 'utf8'));
  const run = event.workflow_run;
  const repository = event.repository;
  if (repository.full_name !== 'marianobattaglia/amigo-invisible-app' ||
      run.event !== 'pull_request' || run.head_repository.id !== repository.id ||
      !/^[a-f0-9]{40}$/.test(run.head_sha)) return;

  const prefix = `https://api.github.com/repos/${repository.full_name}`;
  const headers = { Accept: 'application/vnd.github+json', Authorization: `Bearer ${process.env.GH_TOKEN}` };
  async function api(path, body) {
    const response = await fetch(prefix + path, {
      headers: { ...headers, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      method: body ? 'POST' : 'GET', body: body && JSON.stringify(body),
      redirect: 'error', signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error(`GitHub API returned HTTP ${response.status}.`);
    return response.json();
  }

  async function currentPull() {
    const query = new URLSearchParams({ state: 'open', base: 'main', head: `${repository.owner.login}:${run.head_branch}` });
    const pulls = await api('/pulls?' + query);
    return pulls.some((pull) => pull.head.sha === run.head_sha && pull.head.repo?.id === repository.id);
  }
  if (!(await currentPull())) return;

  const providers = [
    { actorId: process.env.PR_RENDER_DEPLOYMENT_ACTOR_ID, environment: process.env.PR_RENDER_PREVIEW_ENVIRONMENT,
      prefix: 'amigo-invisible-staging-api-', suffix: '.onrender.com', path: '/health' },
    { actorId: process.env.PR_VERCEL_DEPLOYMENT_ACTOR_ID, environment: process.env.PR_VERCEL_PREVIEW_ENVIRONMENT,
      prefix: 'amigo-invisible-staging-', suffix: '.vercel.app', path: '/groups/new' },
  ];

  async function ready(provider, deployments) {
    const deployment = deployments.find((item) => deploymentMatches(item, run.head_sha, provider));
    if (!deployment || !Number.isSafeInteger(deployment.id)) return false;
    const [status] = await api(`/deployments/${deployment.id}/statuses?per_page=1`);
    const origin = previewOrigin(status, provider);
    if (!origin) return false;

    try {
      const response = await fetch(origin + provider.path, { redirect: 'error', signal: AbortSignal.timeout(8000) });
      if (!response.ok) return false;
      if (provider.path === '/health') return (await response.json()).ok === true;
      await response.body?.cancel();
      return response.headers.get('content-type')?.includes('text/html') ?? false;
    } catch {
      return false;
    }
  }

  let summary;
  if (process.env.PR_STAGING_PREVIEWS_ENABLED !== 'true') {
    summary = 'Omitido. El control opcional está desactivado.';
  } else if (run.conclusion !== 'success') {
    summary = 'Omitido. Las pruebas con emuladores no terminaron correctamente.';
  } else if (providers.some(({ actorId, environment }) => !/^\d+$/.test(actorId ?? '') || !environment)) {
    summary = 'Omitido. Faltan los identificadores de los proveedores o entornos de preview.';
  } else {
    const deadline = Date.now() + 90_000;
    let bothReady = false;
    while (Date.now() < deadline) {
      const deployments = await api(`/deployments?sha=${run.head_sha}&per_page=100`);
      bothReady = (await Promise.all(providers.map((provider) => ready(provider, deployments)))).every(Boolean);
      if (bothReady) break;
      await delay(Math.min(5000, Math.max(0, deadline - Date.now())));
    }
    if (!bothReady) summary = 'Omitido. No se verificaron ambos previews para el commit del PR dentro del plazo.';
  }

  if (!(await currentPull())) return;
  await api('/check-runs', {
    name: 'Staging preview readiness',
    head_sha: run.head_sha,
    status: 'completed',
    conclusion: summary ? 'neutral' : 'success',
    output: {
      title: summary ? 'Preview omitido' : 'Previews verificados',
      summary: summary ?? 'Los previews de la API y el frontend corresponden al commit del PR y respondieron. Este control no ejecuta el smoke test autenticado.',
    },
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await checkPreviews();
}
