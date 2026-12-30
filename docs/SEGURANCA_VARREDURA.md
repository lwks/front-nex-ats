# Varredura de segurança — front-nex-ats (branch `feature/codex`)

Data: 30/12/2026 · Escopo: app Next.js, rotas `/api/*` (proxies para a API), autenticação Supabase, tela de consentimento OAuth dos MCPs (`/oauth/consent`), dependências.
Os achados da API, dos MCPs e de infraestrutura estão em `lambda-api-next/docs/SEGURANCA_VARREDURA.md` — os mais graves (negação de serviço por *Scan* no DynamoDB e ausência de rate limit) estão lá.

Revisão por leitura de código (sem teste contra produção). Nenhum código foi alterado. `npm audit --omit=dev`: **0 vulnerabilidades**.

| ID | Severidade | Achado |
|----|-----------|--------|
| F1 | Média | Clickjacking na tela de consentimento OAuth do MCP |
| F2 | Média | Nenhum cabeçalho de segurança no app (CSP, HSTS, nosniff, Referrer-Policy) |
| F3 | Baixa | CORS `*` nas rotas `/api/*` |
| F4 | Baixa | `href` de LinkedIn do candidato sem validar esquema |

## Média

### F1 — Clickjacking no consentimento OAuth (`/oauth/consent`)
- **Onde:** `app/oauth/consent/page.tsx:70` (formulário Permitir/Negar); `next.config.mjs:18` (`headers()` só define CORS — não há `X-Frame-Options` nem `frame-ancestors`).
- **Exploração:** um site atacante inicia um fluxo OAuth com um cliente registrado e embute `/oauth/consent?authorization_id=...` em um `iframe` transparente sobre um botão falso. A vítima, logada no ClusterJobs, clica e aprova a conexão. A checagem de `Origin` da server action não ajuda, porque o POST sai da própria página emoldurada (mesma origem).
- **Impacto:** concessão de acesso MCP à conta da vítima (para empresa, leitura de candidatos; para candidato, busca/candidatura). A redirect URI fixa limita a quem o código é entregue, mas o clique continua sendo forjado.
- **Correção:** em `next.config.mjs`, para todas as rotas (no mínimo `/oauth/:path*`): `Content-Security-Policy: frame-ancestors 'none'` e `X-Frame-Options: DENY`. O consentimento do lado da API já faz isso (`lambda-api-next/src/auth/mcpOidcInteractions.js:121`).

### F2 — Sem cabeçalhos de segurança
- **Onde:** `next.config.mjs:18`.
- **Faltam:** `Strict-Transport-Security`, `Content-Security-Policy` (ao menos `frame-ancestors`, `base-uri`, `object-src 'none'`), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`.
- **Impacto:** sem defesa em profundidade contra XSS, clickjacking em outras telas (painel da empresa, perfil) e vazamento de URL via Referer.
- **Correção:** bloco `headers()` global com esses cabeçalhos (CSP pode começar em `Report-Only`).

## Baixa

- **F3 — CORS `*`:** `app/api/cors.ts:6` e `next.config.mjs:21`. As rotas usam a sessão por cookie (SameSite=Lax) e não enviam `Allow-Credentials`, então o navegador não lê respostas autenticadas de outra origem — impacto baixo. Ainda assim, as rotas são do próprio site; remover o `*` ou restringir à origem pública.
- **F4 — LinkedIn sem validação:** `components/company-applications-page.tsx:1157` usa `href={linkedinUrl}` direto do registro. O campo não é mais gravado pela API (fora de `PROFILE_FIELDS`) e o React 19 bloqueia `javascript:`, mas registros antigos podem ter qualquer valor. Renderizar link só se `new URL(valor).protocol === 'https:'` (padrão já usado em `components/modals/job-details-modal.tsx`).

## Pontos verificados e considerados sólidos

- **Tipo de conta:** cadastro próprio só cria CANDIDATE (`app/api/auth/account-type/route.ts:35`); COMPANY é atribuído fora do app. Tipo lido de `app_metadata`, nunca de `user_metadata`.
- **Proxies `/api/*`:** validam a sessão e o tipo de conta (`lib/auth/require-api-account-type.ts`), recusam tokens delegados de MCP, usam `encodeURIComponent` nos IDs (sem path traversal até a API).
- **Redirecionamentos de login:** destino só de uma allowlist (`authReturnPath` em `lib/auth/supabase.ts`); host público de uma lista fixa (`lib/auth/public-redirect.ts`) — sem open redirect.
- **Consentimento OAuth:** valida cliente, redirect URI, escopos permitidos e usuário antes de exibir e de aprovar; callback final checado contra a URI registrada.
- **CV inline:** só PDF, `https`, `redirect: 'error'`, `nosniff`, `no-store`.
- **BI:** timeout de 18 s, `redirect: 'manual'`, só status conhecidos repassados.
- **Harness local:** recusado em build/serviço hospedado (`next.config.mjs`, `lib/local-harness.ts`).
- **XSS:** nenhum `dangerouslySetInnerHTML` no app.

## Próximos passos

1. F1 e F2 — um único bloco de cabeçalhos em `next.config.mjs` resolve ambos.
2. F3 e F4.
3. Itens da API (ver relatório do lambda-api-next), começando por rate limit e remoção dos *Scans* por ID.
