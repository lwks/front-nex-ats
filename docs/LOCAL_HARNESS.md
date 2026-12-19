# Executar front e back localmente

## Equipe Codex e autorização

Abra a pasta pai no Codex. Siga [o guia compartilhado](AGENTS.parent.md) e instale os quatro agentes conforme [o guia da equipe](codex/README.md), que inclui cópia explícita da configuração e verificações em nova sessão. Antes de planejar ou implementar, confira branch/status dos projetos; em `develop` ou `main`, avise o usuário e aguarde resposta humana.

O coordenador delega tarefas simples a Dev → QA e complexas a PM → Tech Lead → Dev → QA → revisão final do Tech Lead. Durante a validação, o QA é o único responsável pelos processos do harness, após autorização humana explícita para cada comando e alcance necessários. Isso inclui `dev:local`, `test:e2e:local`, `local:doctor`, `local:reset` e os launchers diretamente, no front e no back. Reset exige autorização própria. Um pedido genérico para implementar ou testar não autoriza o harness. Sem autorização, continue verificações permitidas e registre a validação local como pendente.

## Pipeline e ciclos da vaga

Em `/empresa/candidaturas`, encerrar retira Novos, RH, Técnica e Proposta da pipeline e registra o encerramento no histórico. Contratados e Rejeitados continuam nas colunas finais, disponíveis somente para consulta. O aviso e o cursor indicam o bloqueio da movimentação, preservando a abertura dos detalhes.

Em Encerradas, **Reabrir vaga** pede confirmação e inicia um novo ciclo com o mesmo link e dados. Candidatos antigos não retornam automaticamente, mas podem enviar nova inscrição. Os resultados finais antigos recebem o selo **Ciclo anterior** e continuam bloqueados. O histórico da vaga e **Minhas candidaturas** preservam as inscrições anteriores, sem expor anotações internas ao candidato.

Notificações são opcionais e usam somente os destinatários do ciclo selecionado; falhas de envio não desfazem o encerramento.

Requer Node.js 22+, npm e os diretórios irmãos `front-nex-ats` e `lambda-api-next`, ambos com a branch `feature/config-harness` ou suas mudanças incorporadas.

```bash
# Na pasta pai:
npm --prefix front-nex-ats ci
npm --prefix lambda-api-next ci
```

Somente após autorização humana explícita, o QA inicia o harness:

```bash
npm --prefix front-nex-ats run dev:local
```

Abra http://localhost:3000. Na barra amarela, escolha **Entrar como empresa** ou **Entrar como candidato**. Não precisa de Supabase real, credenciais AWS, Docker nem `.env.local`. O launcher sobrescreve configurações somente nos processos filhos; não modifica seus arquivos de ambiente. O comando normal `npm run dev` continua usando a configuração real existente.

O launcher sobe o simulador Supabase em 54329, Express em 3001 e Next em 3000, todos ligados a loopback. Ele aguarda readiness, recusa portas ocupadas e encerra os filhos em Ctrl+C. A barra local aparece em todas as páginas. As regras de permissão continuam ativas; para navegar no outro perfil, troque pela barra. A troca afeta as abas do mesmo navegador.

O banco e CVs são persistidos em `../lambda-api-next/.harness/`, ignorado pelo Git. Já existe uma vaga da empresa local, uma candidata e um PDF fictício. Use os CEPs `01001000`, `01310100` ou `20040002`; outros retornam 404 offline.

```bash
npm run local:doctor  # QA, após autorização explícita para verificar os serviços
# Somente com autorização própria para reset e após parar o launcher:
npm run local:reset
```

Você pode configurar `HARNESS_FRONT_PORT`, `HARNESS_BACK_PORT`, `E2E_SUPABASE_PORT` antes dos comandos. O caminho opcional `HARNESS_DATA_DIR` é interpretado no diretório do backend e deve apontar apenas para dados descartáveis do harness. `local:reset` apaga banco e uploads desse diretório; não use uma pasta com arquivos pessoais.

No BI local, entre como empresa (`company`) e abra o link **BI** no cabeçalho. A identidade `candidate` recebe acesso negado por padrão. Defina `BI_ALLOWED_USER_SUBS` antes de iniciar o harness para substituir a lista. Um valor vazio bloqueia todos os acessos ao BI.

O launcher inclui **Helena BI Local** quando cria o banco. Procure o nome ou a competência **SQL de demonstração**. O perfil inclui metadados fictícios de currículo e a consulta administrativa do Supabase Auth fica indisponível nesse ambiente. Para obter a massa nova preservando uma base existente, configure um caminho novo, por exemplo `HARNESS_DATA_DIR=.harness/bi-demo`, antes da próxima inicialização autorizada. O launcher preserva o conteúdo de bancos existentes.

## Validação

Pare o Next local antes dos testes/build, pois compartilham `.next`.

```bash
npm test
npm run lint
npm run build
npx playwright install chromium
npm run test:e2e
```

Somente com autorização humana explícita para estes comandos, executados pelo QA:

```bash
npm run test:e2e:local
# Alternativa sem Chromium: integração HTTP no ambiente simulado, também exige autorização:
npm run test:e2e:local -- api.spec.ts
```

O E2E integrado sobe os dois repositórios e auth local em portas 3100/3101/54330, com dados isolados em `.harness/e2e` no backend. `profile-reuse.spec.ts` valida no navegador o formulário vazio sem perfil, a revisão preenchida, a reutilização do perfil salvo, o envio e o bloqueio de candidatura duplicada. O banco JSON também armazena perfis com versão, data do aceite LGPD e CV atual; cada candidatura mantém seu snapshot. `REMOVE` envia sem CV somente naquela candidatura.

O modo local é recusado no build de produção, no Lambda handler e em runtimes hospedados. Os handlers `/api/local/*` ficam indisponíveis no modo normal. O simulador não é um servidor de identidade para uso público. Não configure `HARNESS_MODE=local` em Netlify/AWS/Vercel.

Instale [AGENTS.parent.md](AGENTS.parent.md) e os cinco TOMLs conforme [o guia da equipe](codex/README.md); compare/mescle arquivos existentes antes de instalar e abra uma nova sessão na pasta pai. O relatório do QA deve separar testes unitários, integração HTTP, confirmação visual e E2E completo. Sem acesso ao navegador, registre a limitação sem declarar validação visual.
