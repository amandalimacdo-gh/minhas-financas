# Minhas finanças 🪴

App pessoal de finanças com foco em **previsibilidade**: quanto sobra (ou falta) neste mês e como ficam os próximos.
Mesmo formato do *Minhas tarefas*: um `index.html` + funções em `/api` na Vercel + dados no Neon.

## O que tem
- **Resumo do mês**: quanto vai sobrar/faltar, % da renda comprometida, quanto dá para gastar por dia, contas a pagar/receber com check de pago, faturas do cartão, saldo projetado no fim do mês.
- **Diário** (método do dia a dia, inspirado na Planilha do Breno): o mês linha por linha (entradas, saídas, resultado do dia e saldo), com os dias no negativo em vermelho.
  - **Hoje você pode gastar R$ X**: quanto dá para gastar por dia sem o saldo ficar abaixo do colchão até o fim do mês. O valor se reajusta todo dia.
  - **Conferir saldo**: você digita o saldo do banco, o app mostra o que ficou sem anotar e usa esse valor como ponto de partida da previsão.
  - **Cartão como débito**: cada compra no cartão desconta do "saldo livre" no dia da compra, para a fatura nunca chegar maior do que o dinheiro do mês.
  - **Faturas × dinheiro na conta**: avisa quando vai faltar dinheiro no vencimento, mostra quanto custaria cobrir com Pix no crédito e simula um parcelamento ou empréstimo com juros.
- **Lançamentos**: entradas e saídas únicas, **parceladas** e **fixas**; filtros (fixos, parcelas, cartão, pendentes) e busca. Lembra categoria/cartão pela descrição.
- **Fixos**: salário, aluguel, contas, assinaturas — mensais, bimestrais, trimestrais, semestrais ou anuais (IPVA, IPTU). Dá para mudar o valor só de um mês (ex.: conta de luz) ou pular um mês.
- **Cartões de crédito**: dia de fechamento e vencimento; cada compra cai na fatura certa e as parcelas se distribuem pelas faturas.
- **Importar fatura (PDF)**: envie o PDF do cartão (inclusive com senha) e confira os lançamentos antes de importar. Lê datas, valores, parcelas (as restantes entram nos próximos meses), tarifas e estornos; sugere categorias; detecta duplicados e contas fixas já cadastradas; confere a soma com o total da fatura. Dois modos: **com IA** (Claude via Vercel AI Gateway, mais preciso) ou **só no aparelho** (nada sai do celular).
- **Previsão** (6, 12 ou 24 meses): entradas × saídas, saldo projetado, tabela mês a mês, e o simulador **“E se…?”** (ex.: “e se eu comprar algo de R$ 3.000 em 10x?”), agora com **juros ao mês** e a opção **Empréstimo** (pegar o dinheiro agora e pagar em parcelas).
- **Orçamentos por categoria** para os gastos do dia a dia, que viram reserva nos meses futuros (ou use a média dos últimos 3 meses).
- **Metas**: reserva de emergência, viagem… com aporte mensal que entra na previsão.
- **Insights**: parcelas terminando, custo anual das assinaturas, comparação com o mês anterior, regra 50/30/20, aviso de mês no vermelho.
- Modo escuro, modo privacidade (👁 esconde os valores), backup JSON e exportação CSV, desfazer, atalho `N`.

## Publicar
1. **GitHub**: envie esta pasta para um repositório (ex.: `minhas-financas`).
2. **Vercel** → Add New → Project → importe o repositório (sem build, Framework “Other”).
3. Em Settings → Environment Variables, cadastre:
   - `DATABASE_URL`: connection string do Neon (pode ser o mesmo banco dos outros apps; este usa a tabela `financas_data`, criada sozinha).
   - `APP_PASSWORD`: a senha para entrar.
   - `SESSION_SECRET`: um texto longo e aleatório (ex.: gere com `openssl rand -base64 32`).
4. Faça o Redeploy e entre com a senha.

### Leitura de fatura com IA (opcional)
O modo “com IA” usa o **Vercel AI Gateway**, que autentica sozinho nos deploys da Vercel (sem chave para configurar). Basta o AI Gateway estar disponível no seu time da Vercel (aba **AI Gateway** no painel; há créditos gratuitos mensais). Cada fatura custa poucos centavos de dólar.
- Modelo padrão: `anthropic/claude-sonnet-5.5`. Para trocar, crie a variável `AI_GATEWAY_MODEL`.
- Sem o AI Gateway, o app usa automaticamente a leitura no aparelho.

## Como os dados são guardados
Tudo fica num único JSON na linha `main` da tabela `financas_data` (e uma cópia no navegador). O app sincroniza a cada alteração e busca atualizações de outros aparelhos a cada 5 segundos.
