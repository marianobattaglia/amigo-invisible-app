import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

export function deploymentMatches(deployment, sha, branch, number) {
  return deployment.sha === sha &&
    deployment.ref === branch &&
    deployment.environment === `${branch} - amigo-invisible-staging-api PR #${number}` &&
    deployment.production_environment === false;
}

export function previewOrigin(status, number) {
  if (status?.state !== 'success' || status.performed_via_github_app?.slug !== 'render') return null;
  const origin = `https://amigo-invisible-staging-api-pr-${number}.onrender.com`;
  return status.environment_url === origin ? origin : null;
}

export function vercelReady(statuses) {
  const latest = statuses.find((status) => status.context === 'Vercel – amigo-invisible-staging-web' &&
    status.creator?.id === 35613825);
  return latest?.state === 'success' &&
    /^https:\/\/vercel\.com\/marianobattaglias-projects\/amigo-invisible-staging-web\/[a-zA-Z0-9]+$/.test(latest.target_url ?? '');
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
    return pulls.find((pull) => pull.head.sha === run.head_sha && pull.head.repo?.id === repository.id);
  }
  const pull = await currentPull();
  if (!pull || !Number.isSafeInteger(pull.number)) return;

  async function renderReady(deployments) {
    const deployment = deployments.find((item) => deploymentMatches(item, run.head_sha, run.head_branch, pull.number));
    if (!deployment || !Number.isSafeInteger(deployment.id)) return false;
    const [status] = await api(`/deployments/${deployment.id}/statuses?per_page=1`);
    const origin = previewOrigin(status, pull.number);
    if (!origin) return false;

    try {
      const response = await fetch(origin + '/health', { redirect: 'error', signal: AbortSignal.timeout(8000) });
      return response.ok && (await response.json()).ok === true;
    } catch {
      return false;
    }
  }

  let summary;
  if (process.env.PR_STAGING_PREVIEWS_ENABLED !== 'true') {
    summary = 'Omitido. El control opcional está desactivado.';
  } else if (run.conclusion !== 'success') {
    summary = 'Omitido. Las pruebas con emuladores no terminaron correctamente.';
  } else {
    const deadline = Date.now() + 90_000;
    let bothReady = false;
    while (Date.now() < deadline) {
      const [deployments, statuses] = await Promise.all([
        api(`/deployments?sha=${run.head_sha}&per_page=100`),
        api(`/commits/${run.head_sha}/statuses?per_page=100`),
      ]);
      bothReady = vercelReady(statuses) && await renderReady(deployments);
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
      summary: summary ?? 'Render respondió en /health y Vercel reportó un preview exitoso para el mismo commit. El preview web conserva su protección. Esta comprobación no ejecuta el smoke test autenticado.',
    },
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await checkPreviews();
}
