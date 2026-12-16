import { isAllowedRedirect, checkClientId, verifyLogin, codeFor } from '@/lib/gpt/oauth';

export const dynamic = 'force-dynamic';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function page({ client_id, redirect_uri, state, error, email }) {
  const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Sign in</title>
<style>
  body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f4f4f5;font:16px/1.4 system-ui,-apple-system,sans-serif;color:#18181b}
  form{background:#fff;padding:28px;border-radius:14px;box-shadow:0 2px 12px rgba(0,0,0,.08);width:min(340px,90vw)}
  h1{font-size:20px;margin:0 0 4px} p{margin:0 0 20px;color:#71717a;font-size:14px}
  label{display:block;font-size:14px;margin:12px 0 4px}
  input{width:100%;box-sizing:border-box;padding:11px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:16px}
  button{margin-top:20px;width:100%;padding:12px;border:0;border-radius:8px;background:#18181b;color:#fff;font-size:16px;cursor:pointer}
  .err{background:#fef2f2;color:#b91c1c;padding:10px 12px;border-radius:8px;font-size:14px;margin-bottom:8px}
</style></head><body>
<form method="post" autocomplete="on">
  <h1>Sign in</h1><p>ChatGPT is asking to read gym data on your behalf.</p>
  ${error ? `<div class="err">${esc(error)}</div>` : ''}
  <input type="hidden" name="client_id" value="${esc(client_id)}">
  <input type="hidden" name="redirect_uri" value="${esc(redirect_uri)}">
  <input type="hidden" name="state" value="${esc(state)}">
  <label for="email">Email</label><input id="email" name="email" type="email" required value="${esc(email)}" autocomplete="username">
  <label for="password">Password</label><input id="password" name="password" type="password" required autocomplete="current-password">
  <button type="submit">Sign in</button>
</form></body></html>`;
  return new Response(html, {
    status: error ? 401 : 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Frame-Options': 'DENY' },
  });
}

const bad = (msg) => new Response(msg, { status: 400, headers: { 'Content-Type': 'text/plain' } });

export async function GET(req) {
  const q = req.nextUrl.searchParams;
  const p = { client_id: q.get('client_id'), redirect_uri: q.get('redirect_uri'), state: q.get('state') || '' };
  if (q.get('response_type') && q.get('response_type') !== 'code') return bad('Unsupported response_type');
  if (!checkClientId(p.client_id)) return bad('Unknown client_id');
  if (!isAllowedRedirect(p.redirect_uri)) return bad('redirect_uri not allowed');
  return page(p);
}

export async function POST(req) {
  const f = await req.formData();
  const p = { client_id: f.get('client_id'), redirect_uri: f.get('redirect_uri'), state: f.get('state') || '' };
  if (!checkClientId(p.client_id)) return bad('Unknown client_id');
  if (!isAllowedRedirect(p.redirect_uri)) return bad('redirect_uri not allowed');
  const email = String(f.get('email') || '');
  const user = await verifyLogin(email, f.get('password'));
  if (!user) {
    await new Promise((r) => setTimeout(r, 800)); // slow down guessing
    console.warn(`[gpt-oauth] failed login for ${email}`);
    return page({ ...p, email, error: 'Wrong email or password, or this account is not allowed.' });
  }
  console.log(`[gpt-oauth] login ok user=${user.email}`);
  const url = new URL(p.redirect_uri);
  url.searchParams.set('code', codeFor(user, p.redirect_uri));
  if (p.state) url.searchParams.set('state', p.state);
  return new Response(null, { status: 302, headers: { Location: url.toString(), 'Cache-Control': 'no-store' } });
}
