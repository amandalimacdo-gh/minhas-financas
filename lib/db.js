import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL);

let ready = null;

// cria a tabela na primeira chamada, para não precisar rodar SQL à mão
export function ensureTable() {
  if (!ready) {
    ready = sql`
      CREATE TABLE IF NOT EXISTS financas_data (
        id TEXT PRIMARY KEY,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `.catch(error => { ready = null; throw error; });
  }
  return ready;
}

export default sql;
