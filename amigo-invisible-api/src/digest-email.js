import { randomUUID } from 'node:crypto';
import { DIGEST_ZONE } from './daily-digest.js';

export const DIGEST_SUBJECT = 'Resumen de mensajes recibidos en Amigo Invisible';
const roles = {
  secret: { label: 'Amigo Invisible', background: '#f1dfbb', border: '#e8cf98' },
  recipient: { label: 'Destinatario', background: '#ffffff', border: '#cddfd0' },
};
const clock = new Intl.DateTimeFormat('es-AR', { timeZone: DIGEST_ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const escapeHtml = (value) => value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const htmlText = (value) => escapeHtml(value).replace(/\r\n?|\n/g, '<br>');

export function renderDigest(messages, appUrl) {
  const groups = Map.groupBy([...messages].reverse(), ({ groupId }) => groupId);
  const plain = [DIGEST_SUBJECT];
  const html = [];
  for (const entries of groups.values()) {
    const groupName = entries[0].groupName;
    plain.push('', groupName);
    html.push(`<h2 style="font-size:19px;margin:24px 0 10px;overflow-wrap:anywhere">${htmlText(groupName)}</h2>`);
    for (const [role, { label, background, border }] of Object.entries(roles)) {
      const thread = entries.filter((message) => message.role === role);
      if (!thread.length) continue;
      plain.push(label);
      html.push(`<h3 style="font-size:15px;margin:12px 0 6px">${label}</h3>`);
      for (const message of thread) {
        const time = clock.format(new Date(message.timestamp));
        plain.push(`[${time}] ${message.text}`);
        html.push(`<div style="box-sizing:border-box;margin:0 0 8px;padding:10px 12px;background:${background};border:1px solid ${border};border-radius:16px 16px 16px 6px;overflow-wrap:anywhere;word-break:break-word">${htmlText(message.text)}<div style="font-size:11px;color:#526b5c;margin-top:4px">${time}</div></div>`);
      }
    }
  }
  const headline = `<h1 style="font-family:Georgia,serif;font-size:25px;line-height:1.25;margin:0">${DIGEST_SUBJECT}</h1>`;
  return {
    text: [...plain, '', `Abrir Amigo Invisible: ${appUrl}`].join('\n'),
    html: `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#f8f5ec;color:#17382b;font-family:Arial,sans-serif;line-height:1.45"><div style="box-sizing:border-box;width:100%;max-width:620px;margin:auto;padding:20px">${headline}${html.join('')}<p style="margin:24px 0 0"><a href="${escapeHtml(appUrl)}" style="color:#1e4938;font-weight:bold">Abrir Amigo Invisible</a></p></div></body></html>`,
  };
}

export const validEmail = (value) => typeof value === 'string' && /^[^\s<>@,;:"]+@[^\s<>@,;:"]+\.[^\s<>@,;:"]+$/.test(value);
const mimeText = (value) => Buffer.from(value).toString('base64').match(/.{1,76}/g)?.join('\r\n') ?? '';

export function gmailRawMessage(from, to, content) {
  if (!validEmail(from) || !validEmail(to)) throw new Error('invalid_address');
  const boundary = randomUUID();
  return Buffer.from([
    `From: Amigo Invisible <${from}>`,
    `To: ${to}`,
    `Subject: ${DIGEST_SUBJECT}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    '',
    ...['plain', 'html'].flatMap((type) => [
      `--${boundary}`, `Content-Type: text/${type}; charset=UTF-8`,
      'Content-Transfer-Encoding: base64', '', mimeText(type === 'plain' ? content.text : content.html),
    ]),
    `--${boundary}--`, '',
  ].join('\r\n')).toString('base64url');
}

export async function gmailTransport({ clientId, clientSecret, refreshToken, from }, request = fetch) {
  const token = await request('https://oauth2.googleapis.com/token', {
    method: 'POST', body: new URLSearchParams({
      client_id: clientId, client_secret: clientSecret, refresh_token: refreshToken, grant_type: 'refresh_token',
    }), signal: AbortSignal.timeout(20_000),
  });
  if (!token.ok) throw new Error('gmail_token_failed');
  const { access_token: accessToken } = await token.json();
  if (typeof accessToken !== 'string' || !accessToken) throw new Error('gmail_token_failed');
  return async (to, content) => {
    const raw = gmailRawMessage(from, to, content);
    try {
      const response = await request('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
        method: 'POST', headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ raw }), signal: AbortSignal.timeout(20_000),
      });
      if (response.ok) return 'sent';
      return [400, 401, 403, 404, 429].includes(response.status) ? 'failed' : 'uncertain';
    } catch {
      return 'uncertain';
    }
  };
}
