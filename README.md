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
- `/mcp`: documentação pública do ClusterJobs Vagas, o conector de busca de vagas públicas abertas e de candidatura pelo assistente para contas de candidato, com requisitos (perfil, currículo e termo de privacidade em dia para se candidatar), passos de conexão OAuth (pelo diretório de conectores ou pelo endereço do servidor), a ferramenta `buscar_vagas` e seus filtros, exemplos de perguntas, como se candidatar pelo assistente (`preparar_candidatura` com a pretensão obrigatória, resumo, "sim" explícito por vaga em `confirmar_candidatura` e acompanhamento em `/minhas-candidaturas`), limites (pretensão obrigatória, 5 candidaturas por conta por dia no horário de Brasília e reconexão para quem já usava o conector), como se candidatar pelo link oficial da vaga, contato de suporte e link para a política de privacidade.
- `/mcp/privacidade`: política de privacidade pública do ClusterJobs Vagas, com responsável, escopos de consulta (`jobs:read`) e de candidatura (`jobs:apply`, só para contas de candidato), dados envolvidos, candidatura pelo assistente (aceite por vaga no chat, categorias de dados do perfil e do currículo enviadas à empresa destinatária, registro interno do canal e risco residual de instruções no texto da vaga), participantes do tratamento, retenção (incluindo o token de preparo de 600 segundos e o contador diário por conta e data) e pedidos de exclusão.
- `/mcp/empresas`: documentação pública do ClusterJobs Empresas, o conector somente leitura para contas de empresa, com requisitos, endereço do servidor, passos de conexão OAuth, as três ferramentas, exemplos de perguntas, limites, contato de suporte e link para a política de privacidade.
- `/mcp/empresas/privacidade`: política de privacidade pública do ClusterJobs Empresas, o conector MCP somente leitura e de acesso restrito para contas de empresa. Informa que a empresa contratante é a controladora e o ClusterJobs é o operador, as ferramentas e os campos devolvidos, os dados nunca enviados, o tratamento pelo aplicativo de IA escolhido, a retenção dos logs e como revogar o acesso. É o link mostrado no consentimento do cliente Empresas.
- `/oauth/consent`: autorização dos conectores ClusterJobs Vagas e ClusterJobs Empresas. Preserva a solicitação pelo login, mostra o cliente e os escopos e permite aprovar ou negar o acesso. Configure `MCP_OAUTH_CONSENT_ORIGIN` (origem HTTPS do site) e `MCP_OAUTH_CLIENTS` (JSON com os IDs, nomes e callbacks OAuth permitidos). O título da aba e a tela de solicitação inválida ou expirada usam "Conectar ao ClusterJobs", sem citar um conector. Na solicitação válida, a tela usa por padrão os textos do ClusterJobs Vagas. Um cliente com `"connector": "empresas"` exibe o ClusterJobs Empresas, a permissão de consultar as vagas da empresa e os candidatos dessas vagas (somente leitura) e o link para `/mcp/empresas/privacidade`. Qualquer outro valor em `connector` invalida a configuração e a tela recusa a solicitação. A configuração detalhada está em `lambda-api-next/docs/MCP_OAUTH.md`.
- `/jobs/:guid`: detalhes públicos de uma vaga compartilhada por URL curta; Empresa autenticada pode consultar sem ação de candidatura
- `/candidaturas`: candidatura completa de Candidato autenticado em 4 etapas; exige `?vagaGuid=...`. Visitantes seguem para o login e retornam à mesma vaga depois de entrar; sem vaga informada, a rota retorna à listagem com orientação.
- `/jobs/create`: formulario de criacao de vaga para Empresa autenticada, dentro da navegação ATS, com seletores de Area, Time, Senioridade, Setor, experiencia, beneficios e skills; localizacao por cidade e estado informados manualmente
- `/meu-perfil`: edição do perfil reutilizável pelo Candidato autenticado, incluindo dados pessoais, profissionais, preferências, indicações e CV salvo
- `/empresa/candidaturas`: quadro ATS de candidaturas por vaga para Empresa autenticada, com card "Nova vaga" para abrir o formulario
- `/empresa/candidaturas/:id`: detalhes de uma candidatura da vaga da Empresa autenticada, com o retrato dos dados enviados, indicações, etapa, anotações e CV
- `/empresa/relatorio`: indicadores operacionais para Empresa autenticada
- `/bi`: dashboard de recrutamento, indicadores globais e exportação CSV para contas autorizadas no BI.
- `/bi/candidatos`: busca de candidatos com filtros, paginação e perfil detalhado para contas autorizadas no BI. O currículo é exibido apenas como metadados. O menu lateral das contas de empresa, incluindo recrutadores, mostra sempre o link **Banco de Talentos** para esta rota; a página mantém a verificação de acesso ao BI.

As duas páginas validam o acesso pelo backend e mostram o horário da última coleta. Configure `NEXT_PUBLIC_API_BASE_URL` explicitamente com a URL da API ATS que oferece os endpoints de BI e configure `BI_ALLOWED_USER_SUBS` na API. Os agregados de autenticação podem estar indisponíveis enquanto os demais indicadores continuam visíveis.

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

No harness, a empresa fictícia `company` tem acesso ao BI por padrão e o candidato fictício `candidate` recebe acesso negado. É possível sobrescrever a lista com `BI_ALLOWED_USER_SUBS`. Uma base nova inclui **Helena BI Local** com dados e metadados fictícios. Para experimentar com uma base existente preservada, escolha um novo `HARNESS_DATA_DIR`. A consulta administrativa de Auth fica indisponível no harness. Após autorização para o comando integrado, execute `npm.cmd run test:e2e:local -- bi.spec.ts` para validar o BI com a lista padrão.

## Perfil reutilizável na candidatura

Em `/candidaturas?vagaGuid=<id>`, o candidato autenticado consulta o próprio perfil e verifica se já se candidatou à vaga. Na primeira candidatura preenche o formulário completo. Nas seguintes pode usar as informações salvas ou revisar e alterar o perfil. Uma revisão final antecede o envio. A pretensão salarial e a mensagem são informadas para cada vaga; o compartilhamento deve ser confirmado novamente em toda candidatura. O aceite LGPD permanece válido por 21 dias e é solicitado de novo após esse prazo.

O CV pode ser mantido, substituído por um novo upload ou omitido somente na candidatura atual. Omitir não remove o CV salvo no perfil. Candidaturas anteriores preservam os dados e o CV do momento do envio. Os proxies autenticados são `GET/PUT /api/candidates/me/profile`, `POST /api/candidates/me/cv-upload`, `GET /api/candidates/me/applications` e `POST /api/candidates/applications`. Uma vaga encerrada ou candidatura duplicada impede novo envio.

## E-mail de candidatos e encerramento

Em `/jobs/list`, a busca mostra somente vagas abertas por padrão; o filtro **Encerradas** consulta separadamente o arquivo de vagas encerradas. A paginação mantém o filtro selecionado. Links antigos continuam exibindo os detalhes, com aviso de encerramento e sem candidatura. O formulário verifica novamente a disponibilidade antes de enviar; a API também impede a gravação se a vaga for encerrada durante o preenchimento.

Em `/minhas-candidaturas`, candidatos autenticados consultam exclusivamente seu próprio histórico, com filtros **Abertas**, **Encerradas** e **Todas**, acesso aos detalhes e à etapa da candidatura. O acesso fica no cabeçalho de vagas e em Meu perfil. Requer a API atualizada: `GET /api/jobs?status=open|closed` e `GET /api/candidates/me/applications?status=open|closed|all`. A consulta existente com `guid_vaga` continua retornando uma única candidatura.

Em `/empresa/candidaturas`, Encerrar vaga abre a revisão da mensagem e permite notificar todos os candidatos. Desmarque a opção para apenas encerrar. No modal de uma candidatura, Enviar e-mail notifica somente aquela pessoa, sem encerrar a vaga. O front mostra o resultado por candidato; aceite SMTP não confirma entrega. Não há reenvio automático, inclusive em timeout ou aceite incerto. Antes de repetir um envio incerto, consulte os registros transacionais da Brevo.

O navegador chama `/api/jobs/:id/notifications`; o BFF Next valida a sessão COMPANY e encaminha o JWT do usuário para `POST /jobs/:id/notifications` na API. O backend verifica a permissão de envio na vaga, o vínculo candidato/vaga/ciclo, resolve o destinatário e chama o serviço SMTP interno. A consulta de um candidato não concede permissão de envio. Esse fluxo não exige `EMAIL_SERVICE_TOKEN` no Next ou na Hostinger; o endpoint de serviço `/emails` permanece separado e não é chamado pelo BFF de candidatos.

Na publicação, disponibilize primeiro a API com a rota autenticada de notificações e SMTP configurado no backend; depois publique o front com a URL da API correspondente. Não exponha credenciais em variáveis `NEXT_PUBLIC_*`, no Git, em capturas ou nos logs. O envio em lote continua em grupos de três requisições individuais; mantenha a página aberta até terminar. A lista e os resultados ficam na sessão do diálogo e não constituem um histórico persistente de envio.

Se a notificação retornar HTTP 503, consulte a configuração e os registros do backend, incluindo a disponibilidade do serviço SMTP. Para confirmar entrega, é necessário um envio real explicitamente autorizado e confirmação com o destinatário/provedor; testes automatizados usam respostas simuladas e não comprovam entrega.

A rota `/jobs/create` exige, no modo empresarial, um Hiring Manager e um Recruiter selecionados entre as identidades elegíveis configuradas na empresa. Contas do modo LEGADO preservam o formulário anterior, com participação de Gestor e opção Incluir Recrutador.

- `/empresa/vagas/[id]/editar` — edição dos campos da vaga por Gestores autorizados, preservando dados legados não alterados.


## Responsáveis, permissões e publicação

- Hiring Manager atual gerencia a vaga; Recruiter atribuído movimenta candidatos, registra notas e envia e-mails. Outros gestores da empresa consultam, inclusive CVs; recruiters não atribuídos não acessam a vaga.
- Empresa operacional (`EMPRESA#<id>`) precisa configurar `hiring_manager_subs` e `recruiter_subs` com identificadores de membros ativos da mesma empresa, nos papéis GESTOR e RECRUTADOR. As opções e a validação são por identificador, nunca pelo nome apresentado.
- **Preflight antes de publicar:** conferir, somente por acesso administrativo autorizado, os identificadores Auth e os vínculos operacionais de Lucas IA (único Hiring Manager inicial) e Lucas, Joao e Italo (recruiters). Configurar essas listas por identificador em mudança operacional própria. Esta implementação não cria contas, não altera vínculos publicados e não presume que as quatro contas estejam verificadas. Sem configuração, cadastro/edição empresarial retorna 503; consultas existentes permanecem disponíveis.
- Criação empresarial exige `gestor_responsavel_sub` e `recrutador_responsavel_sub`. Edição/PATCH de responsáveis exige `versao_responsaveis` observada (0 para registros antigos). Só o Hiring Manager atual pode trocar responsáveis em vaga aberta. Preenchimento do Recruiter torna-se obrigatório na próxima edição das vagas antigas.
- **Preflight IAM:** verificar as permissões efetivas da função da API para `dynamodb:GetItem` e `dynamodb:PutItem` na tabela operacional, além das condições/transações usadas para atualizar vagas e vínculos. Os testes simulados não comprovam IAM nem escrita/leitura reais de eventos na AWS.
- Trocas geram eventos imutáveis na tabela operacional, com autor, data, anterior/novo e versão. Vaga e evento são escritos na mesma transação; conflito retorna 409. GET `/jobs/:id/responsaveis/historico?before=<versão>` retorna até 20 eventos e `nextCursor`; dados restritos não aparecem nas respostas públicas.
- POST `/jobs/:id/notifications` recebe JWT do usuário, `candidateId`, `ciclo`, `subject`, `text`; autoriza envio independentemente da leitura, resolve destinatário no servidor e envia somente uma mensagem para um endereço. Funciona após encerrar, apenas no ciclo atual. Aceite SMTP não comprova entrega; resultado incerto não tem retry automático.
- O menu ATS do cabeçalho da Empresa oferece Pipeline de candidaturas (`/empresa/candidaturas`) e Relatórios (`/empresa/relatorio`), no desktop e celular.
