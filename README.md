# ClusterHR ATS Frontend (Next.js)

Aplicacao web do fluxo ATS da ClusterHR, com:

- Listagem de vagas
- Candidatura de candidatos (onboarding em etapas)
- Criacao de novas vagas
- Painel de candidaturas por vaga (visao empresa)
- Autenticacao Supabase por e-mail, GitHub e LinkedIn

## Stack

- Next.js `16.0.10` (App Router)
- React `19.2.3`
- TypeScript `5.x`
- Tailwind CSS `4.x` + componentes baseados em Radix
- Vitest `2.x` para testes

## Requisitos

- Node.js 20 LTS ou superior
- npm 9 ou superior

## Setup local

```bash
npm install
cp .env.example .env.local
npm run dev
```

Aplicacao local: `http://localhost:3000`

## Scripts

- `npm run dev`: desenvolvimento
- `npm run build`: build de producao
- `npm run start`: sobe build de producao
- `npm run lint`: lint via ESLint
- `npm run test`: executa testes (Vitest)
- `npm run test:watch`: testes em modo watch
- `npm run test:e2e`: E2E local com Supabase simulado
- `npm run test:e2e:production`: E2E serial contra o deploy publicado

## Variaveis de ambiente

### API externa

- `NEXT_PUBLIC_API_BASE_URL`:
  - Base da API ATS consumida pelo front.
  - Exemplo: `https://seu-endpoint.lambda-url.../api`
  - Se ausente, o projeto usa um endpoint default definido em `config.ts`.

### Supabase Auth

- `NEXT_PUBLIC_SUPABASE_URL`: URL do projeto Supabase.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: chave publicavel do projeto.
- `SUPABASE_SERVICE_ROLE_KEY`: chave administrativa somente no servidor; fixa `app_metadata.account_type` no primeiro acesso.

Habilite GitHub e LinkedIn OIDC no painel Supabase e inclua `<origin>/auth/callback` e `<origin>/auth/confirm` na lista de URLs de retorno para cada ambiente. No modelo de confirmacao de cadastro, use `{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=email`; no modelo de recuperacao, use `{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=recovery`. A autenticacao interna fica indisponivel sem as variaveis acima.

Importante: nao versione segredos reais em `.env.local`.

## Rotas de pagina (UI)

- `/`: redireciona para `/jobs/list`; use `/?mode=login`, `/?mode=register` ou `/?mode=recover` para autenticação. O parâmetro `next` preserva uma candidatura específica após o login de candidato.
- `/jobs/list`: vagas públicas com filtros; Empresa autenticada pode consultar sem ações de candidatura, enquanto Candidato e visitante mantêm os links de candidatura
- `/jobs/:guid`: detalhes públicos de uma vaga compartilhada por URL curta; Empresa autenticada pode consultar sem ação de candidatura
- `/candidaturas`: candidatura completa de Candidato autenticado em 4 etapas; exige `?vagaGuid=...`. Visitantes seguem para o login e retornam à mesma vaga depois de entrar; sem vaga informada, a rota retorna à listagem com orientação.
- `/jobs/create`: formulario de criacao de vaga para Empresa autenticada, dentro da navegação ATS, com seletores de Area, Time, Senioridade, Setor, experiencia, beneficios e skills; localizacao por cidade e estado informados manualmente
- `/meu-perfil`: edição do perfil reutilizável pelo Candidato autenticado, incluindo dados pessoais, profissionais, preferências, indicações e CV salvo
- `/empresa/candidaturas`: quadro ATS de candidaturas por vaga para Empresa autenticada, com card "Nova vaga" para abrir o formulario
- `/empresa/candidaturas/:id`: detalhes de uma candidatura da vaga da Empresa autenticada, com o retrato dos dados enviados, indicações, etapa, anotações e CV
- `/empresa/relatorio`: indicadores operacionais para Empresa autenticada

## Endpoints externos esperados (backend ATS)

Com `NEXT_PUBLIC_API_BASE_URL=<base>/api`, o front espera estes recursos:

- `GET /jobs` (listagem de vagas)
- `POST /jobs` (criacao de vaga)
- `POST /candidates` (envio de candidatura)
- `GET /candidates/by-job-guids` (filtro por `guid_vaga`)
- `GET /zips/:zip` (consulta de localizacao por CEP)

Os campos de area usam um catalogo local fixo de 13 areas, com IDs de 1 a 13 na ordem definida pelo produto. O front nao consulta `GET /areas`; os IDs continuam sendo enviados como numeros nos payloads de vaga e candidatura.

Na candidatura (`/candidaturas`), `industriaInteresse` e `areaPreferencia` usam IDs de área. Os campos `timeAtual` e `time` aceitam até três valores, e `setor` aceita até cinco valores nas preferências profissionais. Os campos de time e setor são representados como arrays no contrato do formulário. Na criação de vagas, Area aceita uma seleção, Time até três, Senioridade até três, Setor até cinco e Hard/Soft Skills até sete cada; `skills` contém Hard Skills e `soft_skills` contém Soft Skills. Cidade e Estado são informados separadamente, sem consulta de CEP. A etapa de CV informa que o upload ainda não está disponível; é possível finalizar sem anexar arquivo.

## Estrutura resumida

- `app/`: paginas do App Router e handlers server internos
- `components/`: UI e fluxos (vagas, onboarding, board)
- `services/`: chamadas HTTP usadas pelo front
- `lib/auth/supabase.ts` e clientes Supabase: tipo de conta, sessao e guardas de pagina
- `src/tests/`: testes de rotas e services

## Testes

```bash
npm run test
```

A configuracao de cobertura em `vitest.config.mjs` aplica threshold global de `90%` para:

- lines
- functions
- branches
- statements

## Validacao E2E

Para executar os fluxos de autenticacao e cadastro no navegador, instale o
Chromium do Playwright uma vez e rode os testes:

    npx playwright install chromium
    npm run test:e2e

Os cenarios iniciam um Supabase simulado localmente e usam dados descartaveis.
Eles nao validam as credenciais, os provedores nem os modelos de e-mail do
projeto Supabase real e nao alteram candidatos reais.

### Validacao E2E do deploy publicado

A suite de producao e separada dos E2E locais, usa um unico worker e nao sobe
servidores locais. Por padrao, ela valida
`https://clusterjobs.com.br/`:

    npm run test:e2e:production

Variaveis aceitas apenas no ambiente local que executa o Playwright:

- `PRODUCTION_E2E_BASE_URL`: URL do deploy a validar.
- `PRODUCTION_E2E_ATS_API_BASE_URL`: base da API ATS usada pelo deploy.
- `PRODUCTION_E2E_SUPABASE_URL`: URL do projeto Supabase de producao.
- `PRODUCTION_E2E_SUPABASE_SERVICE_ROLE_KEY`: chave administrativa usada
  somente pelo processo Node para criar contas sinteticas e consultar seus IDs.
- `PRODUCTION_E2E_SEND_EMAIL=true`: habilita uma tentativa real e controlada de
  cadastro com confirmacao por e-mail. Sem esta opcao, o cenario fica bloqueado.

Sem as credenciais administrativas, os testes publicos continuam e os cenarios
que exigem contas descartaveis ficam marcados como bloqueados. A chave, senhas
e tokens nunca sao gravados nos relatorios. A execucao gera:

- HTML em `playwright-report-production/`;
- traces e screenshots de falhas em `test-results/production/`;
- Markdown por execucao em `../production-e2e-reports/<E2E-data-run>.md`.

Contas, vagas, candidaturas e anotacoes recebem o prefixo `E2E-PROD-...`.
Nesta primeira revalidacao, a suite nao executa hooks de exclusao: todos os
registros criados ficam em producao para inspecao, com IDs e vinculos no Markdown.
Planeje a remocao em uma tarefa posterior.

No deploy Hostinger, Vercel Analytics fica desativado por padrao. Configure
`NEXT_PUBLIC_VERCEL_ANALYTICS_ENABLED=true` no build apenas em um deploy
compativel com o endpoint `/_vercel/insights/script.js`.

## Observacoes atuais

- O quadro de candidaturas em `/empresa/candidaturas` permite mover candidatos entre etapas e persiste a mudanca via `PUT /api/candidates/:id`.
- A candidatura usa `/api/candidates/applications`; a API gera o ID, vincula o `sub` autenticado e guarda um snapshot dos dados enviados.
- As guardas de tipo cobrem páginas e handlers Next.js. A API ATS também verifica o token e a propriedade da vaga nas rotas privadas.

## Ambiente local integrado para desenvolvedores e Codex

Com o backend na pasta irmã `../lambda-api-next`, execute `npm run dev:local` para subir front, API e autenticação simulada, sem Supabase/AWS reais. Escolha empresa ou candidato na barra amarela. Os dados e currículos são fictícios e persistidos localmente.

Veja [o guia do harness](docs/LOCAL_HARNESS.md). Copie [AGENTS.parent.md](docs/AGENTS.parent.md) para a pasta pai com o nome `AGENTS.md` e abra essa pasta no Codex. `npm run local:doctor` verifica os serviços, `npm run local:reset` restaura os dados com os serviços parados e `npm run test:e2e:local` executa os testes integrados.

## Perfil reutilizável na candidatura

Em `/candidaturas?vagaGuid=<id>`, o candidato autenticado consulta o próprio perfil e verifica se já se candidatou à vaga. Na primeira candidatura preenche o formulário completo. Nas seguintes pode usar as informações salvas ou revisar e alterar o perfil. Uma revisão final antecede o envio. A pretensão salarial e a mensagem são informadas para cada vaga; o compartilhamento deve ser confirmado novamente em toda candidatura. O aceite LGPD permanece válido por 21 dias e é solicitado de novo após esse prazo.

O CV pode ser mantido, substituído por um novo upload ou omitido somente na candidatura atual. Omitir não remove o CV salvo no perfil. Candidaturas anteriores preservam os dados e o CV do momento do envio. Os proxies autenticados são `GET/PUT /api/candidates/me/profile`, `POST /api/candidates/me/cv-upload`, `GET /api/candidates/me/applications` e `POST /api/candidates/applications`. Uma vaga encerrada ou candidatura duplicada impede novo envio.

## E-mail de candidatos e encerramento

Em `/jobs/list`, a busca mostra somente vagas abertas por padrão; o filtro **Encerradas** consulta separadamente o arquivo de vagas encerradas. A paginação mantém o filtro selecionado. Links antigos continuam exibindo os detalhes, com aviso de encerramento e sem candidatura. O formulário verifica novamente a disponibilidade antes de enviar; a API também impede a gravação se a vaga for encerrada durante o preenchimento.

Em `/minhas-candidaturas`, candidatos autenticados consultam exclusivamente seu próprio histórico, com filtros **Abertas**, **Encerradas** e **Todas**, acesso aos detalhes e à etapa da candidatura. O acesso fica no cabeçalho de vagas e em Meu perfil. Requer a API atualizada: `GET /api/jobs?status=open|closed` e `GET /api/candidates/me/applications?status=open|closed|all`. A consulta existente com `guid_vaga` continua retornando uma única candidatura.

Em `/empresa/candidaturas`, Encerrar vaga abre a revisão da mensagem e permite notificar todos os candidatos. Desmarque a opção para apenas encerrar. No modal de uma candidatura, Enviar e-mail notifica somente aquela pessoa, sem encerrar a vaga. O front mostra o resultado por candidato; aceite SMTP não confirma entrega. Não há reenvio automático, inclusive em timeout ou aceite incerto. Antes de repetir um envio incerto, consulte os registros transacionais da Brevo.

Configure `EMAIL_SERVICE_TOKEN` somente no ambiente do servidor Next, com o mesmo valor usado pela API. O endpoint `POST /api/emails` do commit da API `58e74e7` deve estar publicado e com SMTP configurado. O navegador chama `/api/jobs/:id/notifications`; o servidor valida perfil COMPANY e a propriedade da candidatura pela API, resolve o destinatário e encaminha a mensagem. Nunca coloque a chave em variáveis `NEXT_PUBLIC_*`. O envio em lote é feito em grupos de três requisições individuais; mantenha a página aberta até terminar. A lista e os resultados ficam na sessão do diálogo e não constituem um histórico persistente de envio. Testes usam respostas simuladas, sem e-mails reais.

Na Hostinger, abra o site no hPanel e acesse as variáveis de ambiente da aplicação Node.js. Adicione `EMAIL_SERVICE_TOKEN` com o mesmo valor configurado na API, preservando as demais variáveis. Aplique as alterações e confirme nos registros da aplicação que o processo reiniciou e voltou a responder. Mantenha o valor do segredo fora do Git, de capturas de tela e dos logs.

Se a notificação retornar HTTP 503, confira se a variável está disponível no processo Next após o reinício e consulte a mensagem de erro e os registros do servidor. Um teste de autenticação direto na Lambda verifica somente a credencial. Para validar o fluxo completo, faça um único envio real autorizado pela tela da empresa, confira o resultado e confirme o recebimento com o destinatário.

A rota `/jobs/create` cadastra vagas com participação obrigatória de Gestor e opção Incluir Recrutador. Esses papéis são armazenados para relatórios internos futuros.

- `/empresa/vagas/[id]/editar` — edição dos campos da vaga por Gestores autorizados, preservando dados legados não alterados.
