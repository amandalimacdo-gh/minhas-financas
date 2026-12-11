
import { createHmac, timingSafeEqual } from 'node:crypto';

const SESSION_DURATION = 7 * 24 * 60 * 60;

function sign(value) {
  return createHmac('sha256', process.env.SESSION_SECRET)
    .update(value)
    .digest('base64url');
}

export function createSession() {
  const payload = Buffer.from(
    JSON.stringify({
      exp: Math.floor(Date.now() / 1000) + SESSION_DURATION
    })
  ).toString('base64url');

  return `${payload}.${sign(payload)}`;
}

export function verifySession(req) {
  try {
    const cookies = req.headers.cookie || '';
    const sessionCookie = cookies
      .split(';')
      .map(c => c.trim())
      .find(c => c.startsWith('financas_session='));

    if (!sessionCookie) return false;

    const token = sessionCookie.slice('financas_session='.length);
    const [payload, signature] = token.split('.');

    if (!payload || !signature) return false;

    const expected = sign(payload);
    const a = Buffer.from(signature);
    const b = Buffer.from(expected);

    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      return false;
    }

    const data = JSON.parse(
      Buffer.from(payload, 'base64url').toString()
    );

    return data.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

export function sessionCookie(token) {
  return `financas_session=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${SESSION_DURATION}`;
}

export function clearSessionCookie() {
  return 'financas_session=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0';
}
