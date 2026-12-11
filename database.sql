-- Opcional: a API cria esta tabela sozinha na primeira vez.
CREATE TABLE IF NOT EXISTS financas_data (
  id TEXT PRIMARY KEY,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
