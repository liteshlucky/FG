import { createHmac, createHash, timingSafeEqual } from 'crypto';
import bcrypt from 'bcryptjs';
import dbConnect from '@/lib/db';
import User from '@/models/User';

// Stateless OAuth 2.0 (authorization code flow) for ChatGPT Custom GPT Actions.
// Tokens are HMAC-signed; each carries a fingerprint of the user's password hash,
// so changing a password or deleting the user revokes all of their tokens.

const CODE_TTL = 5 * 60;            // 5 minutes
const ACCESS_TTL = 60 * 60;         // 1 hour
const REFRESH_TTL = 30 * 24 * 3600; // 30 days

// ChatGPT's OAuth callback: https://chatgpt.com/aip/<gpt-id>/oauth/callback (or chat.openai.com)
const REDIRECT_RE = /^https:\/\/(chatgpt\.com|chat\.openai\.com)\/aip\/[A-Za-z0-9_-]+\/oauth\/callback$/;

function secret() {
  const s = process.env.GPT_OAUTH_SECRET || process.env.NEXTAUTH_SECRET;
  if (!s) throw new Error('GPT_OAUTH_SECRET is not set');
  return s;
}

const b64 = (buf) => Buffer.from(buf).toString('base64url');
const sign = (data) => createHmac('sha256', secret()).update(data).digest('base64url');

function safeEqual(a, b) {
  const x = Buffer.from(String(a ?? ''));
  const y = Buffer.from(String(b ?? ''));
  return x.length === y.length && timingSafeEqual(x, y);
}

export function issueToken(type, payload, ttl) {
  const body = b64(JSON.stringify({ ...payload, t: type, exp: Math.floor(Date.now() / 1000) + ttl }));
  return `${body}.${sign(`${type}.${body}`)}`;
}

export function readToken(type, token) {
  const [body, sig] = String(token || '').split('.');
  if (!body || !sig || !safeEqual(sig, sign(`${type}.${body}`))) return null;
  try {
    const p = JSON.parse(Buffer.from(body, 'base64url').toString());
    if (p.t !== type || p.exp < Date.now() / 1000) return null;
    return p;
  } catch { return null; }
}

const passwordFingerprint = (user) => createHash('sha256').update(String(user.password)).digest('base64url').slice(0, 16);

// Older accounts have no stored role; the User schema defaults them to 'admin'.
const roleOf = (user) => user.role || 'admin';

export function allowedRoles() {
  return (process.env.GPT_ALLOWED_ROLES || 'admin').split(',').map((s) => s.trim()).filter(Boolean);
}

export function isAllowedRedirect(uri) {
  const extra = (process.env.GPT_EXTRA_REDIRECT_URIS || '').split(',').map((s) => s.trim()).filter(Boolean);
  return REDIRECT_RE.test(uri || '') || extra.includes(uri);
}

export function checkClient(clientId, clientSecret) {
  const id = process.env.GPT_OAUTH_CLIENT_ID;
  const sec = process.env.GPT_OAUTH_CLIENT_SECRET;
  return Boolean(id && sec && safeEqual(clientId, id) && safeEqual(clientSecret, sec));
}

export function checkClientId(clientId) {
  const id = process.env.GPT_OAUTH_CLIENT_ID;
  return Boolean(id && safeEqual(clientId, id));
}

// Returns the user on success, or null. Same failure for unknown email / wrong password / wrong role.
export async function verifyLogin(email, password) {
  if (!email || !password) return null;
  await dbConnect();
  const user = await User.findOne({ email: String(email).trim().toLowerCase() }).lean()
    || await User.findOne({ email: String(email).trim() }).lean();
  if (!user || !bcrypt.compareSync(String(password), user.password)) return null;
  if (!allowedRoles().includes(roleOf(user))) return null;
  return user;
}

export function codeFor(user, redirectUri) {
  return issueToken('code', { sub: String(user._id), pv: passwordFingerprint(user), ru: redirectUri }, CODE_TTL);
}

export function tokensFor(sub, pv) {
  return {
    access_token: issueToken('access', { sub, pv }, ACCESS_TTL),
    refresh_token: issueToken('refresh', { sub, pv }, REFRESH_TTL),
    token_type: 'bearer',
    expires_in: ACCESS_TTL,
  };
}

// Re-check the user on every use so revocation is immediate.
export async function loadActiveUser(p) {
  if (!p?.sub) return null;
  await dbConnect();
  const user = await User.findById(p.sub).lean().catch(() => null);
  if (!user || !allowedRoles().includes(roleOf(user)) || passwordFingerprint(user) !== p.pv) return null;
  return user;
}

export async function userFromRequest(req) {
  const h = req.headers.get('authorization') || '';
  const token = h.startsWith('Bearer ') ? h.slice(7).trim() : '';
  return loadActiveUser(readToken('access', token));
}
