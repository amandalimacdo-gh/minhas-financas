import sql, { ensureTable } from '../lib/db.js';
import { verifySession } from '../lib/auth.js';

const MAX_BYTES = 3 * 1024 * 1024;

export default async function handler(req, res) {
  if (!verifySession(req)) {
    return res.status(401).json({ error: 'Não autenticado.' });
  }

  if (!process.env.DATABASE_URL) {
    return res.status(500).json({ error: 'DATABASE_URL não configurada.' });
  }

  try {
    await ensureTable();

    if (req.method === 'GET') {
      const rows = await sql`
        SELECT data, updated_at
        FROM financas_data
        WHERE id = 'main'
        LIMIT 1
      `;

      return res.status(200).json({
        data: rows[0]?.data ?? null,
        updated_at: rows[0]?.updated_at ?? null
      });
    }

    if (req.method === 'PUT') {
      let data = req.body;

      if (typeof data === 'string') {
        data = JSON.parse(data);
      }

      const valid =
        data &&
        typeof data === 'object' &&
        Array.isArray(data.cats) &&
        Array.isArray(data.cards) &&
        Array.isArray(data.fixed) &&
        Array.isArray(data.tx) &&
        Array.isArray(data.goals) &&
        data.settings &&
        typeof data.settings === 'object';

      if (!valid) {
        return res.status(400).json({ error: 'Dados inválidos.' });
      }

      const json = JSON.stringify(data);

      if (json.length > MAX_BYTES) {
        return res.status(413).json({ error: 'Dados grandes demais.' });
      }

      const rows = await sql`
        INSERT INTO financas_data (id, data)
        VALUES ('main', ${json}::jsonb)
        ON CONFLICT (id)
        DO UPDATE SET
          data = EXCLUDED.data,
          updated_at = NOW()
        RETURNING updated_at
      `;

      return res.status(200).json({
        success: true,
        updated_at: rows[0].updated_at
      });
    }

    return res.status(405).json({ error: 'Método não permitido.' });

  } catch (error) {
    console.error('Erro ao acessar os dados:', error);

    return res.status(500).json({ error: 'Erro ao acessar os dados.' });
  }
}
