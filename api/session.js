
import { verifySession } from '../lib/auth.js';

export default function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Método não permitido.' });
  }

  const authenticated = verifySession(req);

  return res.status(200).json({ authenticated });
}
