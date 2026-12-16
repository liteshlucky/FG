import { checkClient, readToken, tokensFor, loadActiveUser } from '@/lib/gpt/oauth';

export const dynamic = 'force-dynamic';

const reply = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
});
const oauthError = (error, status = 400) => reply({ error }, status);

async function readBody(req) {
  const type = req.headers.get('content-type') || '';
  if (type.includes('application/json')) return req.json();
  return Object.fromEntries(new URLSearchParams(await req.text()));
}

export async function POST(req) {
  const body = await readBody(req).catch(() => ({}));
  // ChatGPT sends client credentials either in the body or as HTTP Basic auth.
  let { client_id: clientId, client_secret: clientSecret } = body;
  const auth = req.headers.get('authorization') || '';
  if (auth.startsWith('Basic ')) {
    const [id, ...rest] = Buffer.from(auth.slice(6), 'base64').toString().split(':');
    clientId = decodeURIComponent(id);
    clientSecret = decodeURIComponent(rest.join(':'));
  }
  if (!checkClient(clientId, clientSecret)) return oauthError('invalid_client', 401);

  let p;
  if (body.grant_type === 'authorization_code') {
    p = readToken('code', body.code);
    if (!p || (body.redirect_uri && body.redirect_uri !== p.ru)) return oauthError('invalid_grant');
  } else if (body.grant_type === 'refresh_token') {
    p = readToken('refresh', body.refresh_token);
    if (!p) return oauthError('invalid_grant');
  } else {
    return oauthError('unsupported_grant_type');
  }

  const user = await loadActiveUser(p);
  if (!user) return oauthError('invalid_grant');
  return reply(tokensFor(p.sub, p.pv));
}
