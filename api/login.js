
import { createHash, timingSafeEqual } from 'node:crypto';
import { createSession, sessionCookie } from '../lib/auth.js';

export default function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido.' });
  }

  const password = req.body?.password;
  const expectedPassword = process.env.APP_PASSWORD;

  if (!expectedPassword || typeof password !== 'string') {
    return res.status(401).json({ error: 'Senha incorreta.' });
  }

  const received = createHash('sha256').update(password).digest();
  const expected = createHash('sha256').update(expectedPassword).digest();

  if (!timingSafeEqual(received, expected)) {
    return res.status(401).json({ error: 'Senha incorreta.' });
  }

  const token = createSession();

  res.setHeader('Set-Cookie', sessionCookie(token));
  return res.status(200).json({ success: true });
}
