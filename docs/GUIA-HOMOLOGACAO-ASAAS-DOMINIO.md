# Guia Operacional — Nova Plataforma ICCLA (Asaas, Webhook e Migração de Domínio)

Este documento reúne o passo a passo para a secretaria e administração da **Igreja Comunidade Cristã Luz da Aurora (ICCLA)** operarem o sistema, configurarem a conta **Asaas** com o CNPJ da igreja, cadastrarem o **Webhook** e migrarem o domínio **`iccla.com.br`** quando a homologação for aprovada.

---

## 1. Infraestrutura Atual vs. Homologação

- **Site atual em produção (`https://iccla.com.br`)**: permanece publicado pela branch `main` no **GitHub Pages**, sem nenhuma alteração. O arquivo `CNAME` foi preservado na raiz do repositório.
- **Nova plataforma em homologação**: desenvolvida na branch separada `v2-plataforma`, conectada ao banco **Supabase** (`iccla-site`, região São Paulo `sa-east-1`) e publicada em um projeto independente na **Vercel** (`https://iccla-plataforma.vercel.app`).

---

## 2. Acessos Iniciais da Equipe (Painel `/painel`)

Acesse `https://iccla-plataforma.vercel.app/painel/login`:

| Perfil | E-mail Inicial | Senha Inicial (Homologação) | Permissões |
| :--- | :--- | :--- | :--- |
| **Secretaria** | `secretaria@iccla.com.br` | `Iccla@Secretaria2027` | Acesso administrativo completo: inscritos, pagamentos/mensalidades, encontros, listas de presença, ano das turmas/vencimentos/apostila, scanner e gestão de equipe. |
| **Portaria** | `portaria@iccla.com.br` | `Iccla@Portaria2027` | Acesso restrito exclusivamente a `/painel/portaria` para confirmar presença (QR Individual, abrir/encerrar QR do Encontro e presença manual), sem acesso a CPF, contatos ou financeiro. |

> **Recomendação:** Em **Painel → Equipe** (`/painel/equipe`), a secretaria pode alterar as senhas iniciais e criar contas nominais para cada voluntário da portaria ou membro da secretaria (assim o histórico de presença registra exatamente o nome do usuário responsável por cada confirmação).

---

## 3. Como Configurar o Asaas da Igreja (Sandbox e Produção)

### 3.1. Ambiente de Testes (Sandbox)
1. Crie ou acesse a conta de testes em `https://sandbox.asaas.com`.
2. No menu lateral, acesse **Integrações → Chaves de API** e clique em **Gerar nova chave de API** (ela começa com `$aact_...`).
3. No painel da **Vercel** (projeto `iccla-plataforma` → **Settings → Environment Variables**), configure:
   - `ASAAS_ENVIRONMENT` = `sandbox`
   - `ASAAS_API_KEY` = `<sua_chave_sandbox_$aact_...>`
4. Faça um novo deploy (ou clique em **Redeploy** na última publicação na Vercel) para que a chave entre em vigor.

### 3.2. Conta Oficial da Igreja (Produção com CNPJ da ICCLA)
Quando a conta PJ da igreja no Asaas (`https://www.asaas.com`) estiver aprovada:
1. Acesse `https://www.asaas.com` → **Integrações → Chaves de API** → gere a chave de produção.
2. Na **Vercel** (**Settings → Environment Variables**), atualize:
   - `ASAAS_ENVIRONMENT` = `production`
   - `ASAAS_API_KEY` = `<sua_chave_producao_$aact_...>`
3. Faça um **Redeploy** de produção na Vercel.

> **Segurança de Cartão de Crédito:** O site da ICCLA **nunca coleta nem armazena números de cartão**. Quando o inscrito escolhe Cartão de Crédito, o sistema gera/reaproveita a fatura no Asaas e direciona o participante para o **Checkout Oficial Criptografado do Asaas** (`invoiceUrl`).

---

## 4. Como Cadastrar o Webhook no Asaas

O webhook atualiza automaticamente o status de Pix, boletos, pagamentos por cartão e mensalidades do Seminário de Líderes, com proteção contra notificações duplicadas.

1. No painel do Asaas (**Sandbox** durante testes; **Produção** ao entrar no ar), acesse **Integrações → Webhooks** e clique em **Adicionar Webhook**.
2. Preencha os campos:
   - **Nome:** `Site ICCLA - Inscrições`
   - **URL do Webhook (durante homologação):**
     `https://iccla-plataforma.vercel.app/api/webhooks/asaas`
     *(Após migrar o domínio oficial, altere ou adicione `https://iccla.com.br/api/webhooks/asaas`).*
   - **E-mail para notificação de falhas:** `sapucai@iccla.com.br`
   - **Versão da API:** `v3`
   - **Token de autenticação (`asaas-access-token`):** informe exatamente o mesmo valor configurado na variável `ASAAS_WEBHOOK_TOKEN` da Vercel (em homologação, já configurado como `iccla_whsec_8f92a3b7c4d1e5f6a0b9c8d7e6f5a4b3` — você pode substituí-lo por outro segredo forte se desejar, desde que seja idêntico no Asaas e na Vercel).
   - **Fila de sincronização habilitada:** `Sim`
   - **Webhook ativo:** `Sim`
3. Em **Eventos de Cobranças**, marque:
   - `PAYMENT_CREATED`
   - `PAYMENT_UPDATED`
   - `PAYMENT_CONFIRMED`
   - `PAYMENT_RECEIVED`
   - `PAYMENT_OVERDUE`
   - `PAYMENT_DELETED`
   - `PAYMENT_REFUNDED`
   - `PAYMENT_RESTORED`
4. Salve o webhook.

---

## 5. Como Ativar a Taxa de Apostila e Ajustar Turmas / Vencimentos

1. Acesse o painel como Secretaria em `/painel/configuracoes` (**Turmas & Apostila**).
2. Em cada atividade (**ECCLA** ou **Seminário de Líderes**), você pode alterar a qualquer momento:
   - **Ano da Turma** (ex.: `2027`, `2028`);
   - **Prazo padrão de vencimento**, **data do 1º vencimento** e **dia fixo das mensalidades**;
   - **Abertura ou encerramento** de novas inscrições.
3. **Taxa de Apostila do Seminário de Líderes**:
   - Por padrão, ela permanece **DESATIVADA** (nenhuma cobrança de apostila é gerada).
   - Quando a secretaria definir o valor e a data, marque **Cobrança da Apostila ATIVA**, informe o **Valor (R$)** e a **Data de Vencimento**.
   - Se já houver alunos inscritos na turma, marque a opção **"Também gerar cobrança da apostila agora para todos os inscritos já cadastrados nesta turma"** e clique em **Salvar Configurações**. O sistema criará uma cobrança única de apostila por aluno (sem duplicar quem já tiver a cobrança criada).

---

## 6. Como Migrar o Domínio `iccla.com.br` Quando Aprovar a Nova Versão

Enquanto estiver homologando, **não adicione** `iccla.com.br` na Vercel para que o site atual continue no ar pelo GitHub Pages. Quando tudo estiver aprovado:

1. **Integrar o código (opcional / recomendado):**
   - Faça o merge da branch `v2-plataforma` na `main` (ou defina `v2-plataforma` / `main` como *Production Branch* do projeto `iccla-plataforma` na Vercel em **Settings → Git**).
2. **Adicionar o domínio na Vercel:**
   - No projeto `iccla-plataforma` na Vercel, acesse **Settings → Domains** e adicione `iccla.com.br` e `www.iccla.com.br`.
3. **Atualizar o DNS no provedor do domínio (Registro.br / Cloudflare / onde o DNS está hospedado):**
   - Remova os registros `A` antigos do GitHub Pages (`185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`).
   - Crie/atualize:
     - Tipo `A` | Nome `@` | Valor `76.76.21.21`
     - Tipo `CNAME` | Nome `www` | Valor `cname.vercel-dns.com`
4. **Desativar o GitHub Pages antigo:**
   - No GitHub (`rhayrocha/site-iccla` → **Settings → Pages**), remova o custom domain / desative a publicação estática do GitHub Pages para que o domínio fique dedicado exclusivamente à Vercel.
5. **Atualizar URL base e Webhook:**
   - Na Vercel (**Settings → Environment Variables**), atualize `NEXT_PUBLIC_SITE_URL` para `https://iccla.com.br` e faça um **Redeploy**.
   - No Asaas (**Integrações → Webhooks**), atualize a URL do webhook para `https://iccla.com.br/api/webhooks/asaas`.
