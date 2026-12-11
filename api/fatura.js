import { generateText, Output } from 'ai';
import { z } from 'zod';
import { verifySession } from '../lib/auth.js';

// Lê o texto de uma fatura de cartão e devolve os lançamentos estruturados.
// Usa o Vercel AI Gateway (autentica sozinho nos deploys da Vercel).
const MODEL = process.env.AI_GATEWAY_MODEL || 'anthropic/claude-sonnet-5.5';
const MAX_CHARS = 150_000;

const schema = z.object({
  bank: z.string().nullable().describe('Banco ou emissor do cartão, ex.: Nubank, Itaú'),
  last4: z.string().nullable().describe('Últimos 4 dígitos do cartão principal, se aparecerem'),
  dueDate: z.string().nullable().describe('Data de vencimento da fatura, AAAA-MM-DD'),
  closingDate: z.string().nullable().describe('Data de fechamento da fatura, AAAA-MM-DD'),
  total: z.number().nullable().describe('Valor total desta fatura em reais'),
  items: z.array(z.object({
    date: z.string().describe('Data da compra, AAAA-MM-DD'),
    description: z.string().describe('Nome do estabelecimento, limpo, sem o texto de parcela'),
    amount: z.number().describe('Valor cobrado NESTA fatura, positivo, em reais'),
    type: z.enum(['purchase', 'fee', 'credit', 'payment']),
    installment: z.number().int().nullable().describe('Número da parcela atual, ex.: 2 em 02/10'),
    installments: z.number().int().nullable().describe('Total de parcelas, ex.: 10 em 02/10'),
    category: z.string().describe('id de uma das categorias fornecidas')
  }))
});

const instructions = `Você extrai lançamentos de faturas de cartão de crédito brasileiras.
O texto veio de um PDF; cada linha junta textos na mesma altura, então tabelas em duas colunas podem aparecer lado a lado na mesma linha — separe-as.

Regras:
- Liste TODOS os lançamentos desta fatura, de todos os cartões (titular e adicionais/virtuais).
- "amount" é o valor cobrado nesta fatura (para parceladas, o valor da parcela), sempre positivo. Valores usam vírgula decimal: "1.234,56" = 1234.56.
- type: "purchase" para compras; "fee" para anuidade, IOF, juros, multa, encargos, tarifas; "credit" para estornos, créditos, cashback e descontos; "payment" para o pagamento da fatura anterior.
- Parcelas: se aparecer "02/10", "PARC 02/10", "Parcela 2 de 10", preencha installment=2 e installments=10 e tire isso da descrição. Compras à vista: null nos dois.
- NÃO inclua seções de "próximas faturas", "compras parceladas a vencer", "limites", "resumo", "saldo anterior" ou "total". Só os lançamentos desta fatura.
- Datas: se a linha não tiver o ano, deduza pelo vencimento (compras são anteriores ao fechamento; se o mês da compra for maior que o mês do vencimento, é do ano anterior). Para parcelas, use a data da compra original se aparecer, senão a data da linha.
- description: nome legível do estabelecimento (ex.: "IFOOD *IFOOD" -> "iFood", "UBER* TRIP" -> "Uber", "MERCADOLIVRE*LOJA" -> "Mercado Livre"). Mantenha detalhes úteis.
- category: escolha o id mais adequado da lista de categorias. Na dúvida, use o id de "Outros" se existir.
- Não invente lançamentos. Se o texto não for uma fatura, devolva items vazio.`;

export default async function handler(req, res) {
  if (!verifySession(req)) {
    return res.status(401).json({ error: 'Não autenticado.' });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido.' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = null; }
  }

  const text = typeof body?.text === 'string' ? body.text.slice(0, MAX_CHARS) : '';
  const cats = Array.isArray(body?.cats) ? body.cats.slice(0, 60) : [];

  if (text.trim().length < 50) {
    return res.status(400).json({ error: 'Não encontrei texto na fatura.' });
  }

  const catList = cats
    .map(c => `- ${String(c.id).slice(0, 40)}: ${String(c.name).slice(0, 40)}`)
    .join('\n');

  const started = Date.now();

  try {
    const { output } = await generateText({
      model: MODEL,
      system: instructions,
      output: Output.object({ schema }),
      prompt: `Categorias disponíveis (id: nome):\n${catList}\n\nTexto da fatura:\n"""\n${text}\n"""`
    });

    console.log(`fatura lida: ${output.items.length} itens em ${Date.now() - started} ms`);

    return res.status(200).json({ ok: true, model: MODEL, ...output });
  } catch (error) {
    console.error('Erro ao ler fatura com IA:', error?.message || error);

    const msg = String(error?.message || '');
    const notConfigured = /auth|credential|api key|oidc|unauthori[sz]ed|forbidden|credit|billing|payment required/i.test(msg);

    return res.status(notConfigured ? 503 : 502).json({
      error: notConfigured
        ? 'A leitura por IA não está ativada neste projeto.'
        : 'A IA não conseguiu ler esta fatura agora.',
      fallback: true
    });
  }
}
