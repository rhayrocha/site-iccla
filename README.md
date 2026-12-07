# ICCLA — Plataforma Institucional, Inscrições, Pagamentos e Presença

Nova versão do site da **Igreja Comunidade Cristã Luz da Aurora (ICCLA)** construída com **Next.js (App Router)**, **Supabase (Postgres + Auth + RLS)** e **Asaas API v3**, hospedada na **Vercel**.

## Principais Funcionalidades

- **Site Institucional Redesenhado (Mobile-First)**: reaproveita a identidade oficial, logos, fotos, endereços (Sede Jupiara e Filial Sapucaí), cronômetro inteligente multi-cultos/encontros, abas de PIX das duas congregações e formulário de contato.
- **Inscrições Abertas a Membros e Externos**:
  - **ECCLA — Escola de Capacitação de Líderes Luz da Aurora** (`18/01, 25/01 e 01/02, das 19h30 às 22h` — pagamento único `R$ 150,00` com livro, agenda e certificado).
  - **Seminário de Líderes** (`Início em 5 de abril, duração de 1 ano` — `R$ 100,00/mês` + taxa de apostila configurável, inicialmente desativada).
- **Pagamentos Asaas & Webhook Idempotente**: Pix (QR Code + Copia e Cola), Boleto (linha digitável + PDF) e Cartão de Crédito via Checkout Oficial do Asaas (`invoiceUrl`), preservando a inscrição e evitando cobranças duplicadas em novas tentativas ou reenvios de webhook.
- **Controle de Presença por Encontro (3 Métodos + Prevenção de Duplicidade)**:
  1. **QR Code Individual (padrão)**: apresentado pelo participante e escaneado pela portaria no celular.
  2. **QR Code do Encontro**: exibido na entrada com abertura/encerramento controlado pela equipe.
  3. **Presença Manual**: busca por nome ou número de inscrição no painel.
- **Painel Administrativo com RBAC + RLS**:
  - **Secretaria**: gestão completa de inscritos, pagamentos/mensalidades, encontros, listas de presença, configuração de turmas/apostila e equipe.
  - **Portaria**: acesso estritamente limitado às funções de confirmação de presença.

Consulte [`docs/GUIA-HOMOLOGACAO-ASAAS-DOMINIO.md`](./docs/GUIA-HOMOLOGACAO-ASAAS-DOMINIO.md) para instruções completas de configuração do Asaas, cadastro do webhook e migração do domínio `iccla.com.br`.
