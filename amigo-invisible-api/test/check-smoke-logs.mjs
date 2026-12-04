import { readFile } from 'node:fs/promises';

const [reportPath, renderPath, vercelPath] = process.argv.slice(2);
if (!reportPath || !renderPath || !vercelPath) {
  console.error('Usage: node test/check-smoke-logs.mjs report.json render.log vercel.log');
  process.exit(2);
}

try {
  const report = JSON.parse(await readFile(reportPath, 'utf8'));
  const groupId = report.groupPath?.split('/').pop();
  if (report.ok !== true || !/^PRIVACY-CHECK-[\da-f-]{36}$/.test(report.marker ?? '') || !groupId || !report.chatId) {
    throw new Error('A successful smoke test report is required.');
  }
  const paths = { Render: renderPath, Vercel: vercelPath };
  for (const [platform, path] of Object.entries(paths)) {
    const logs = await readFile(path, 'utf8');
    const matches = {
      messageMarker: logs.includes(report.marker),
      groupOrInvitationCode: logs.includes(groupId),
      chatReference: logs.includes(report.chatId),
    };
    console.log(JSON.stringify({ platform, ...matches }));
    if (Object.values(matches).some(Boolean)) process.exitCode = 1;
  }
} catch {
  console.error('Could not validate both log exports and the smoke report.');
  process.exitCode = 2;
}
