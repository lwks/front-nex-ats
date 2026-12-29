# Executar front e back localmente

## Equipe e autorização

Abra a pasta pai no Codex ou Claude Code. Siga [o guia compartilhado](AGENTS.parent.md) para as regras de branch e autorização e [o guia da equipe](codex/README.md) para instalar e verificar os agentes. Durante a validação, o QA opera o harness após receber do coordenador a autorização humana explícita para os comandos e alcances necessários.

## Pipeline e ciclos da vaga

Em `/empresa/candidaturas`, encerrar retira Novos, RH, Técnica e Proposta da pipeline e registra o encerramento no histórico. Contratados e Rejeitados continuam nas colunas finais, disponíveis somente para consulta. O aviso e o cursor indicam o bloqueio da movimentação, preservando a abertura dos detalhes.

Em Encerradas, **Reabrir vaga** pede confirmação e inicia um novo ciclo com o mesmo link e dados. Candidatos antigos não retornam automaticamente, mas podem enviar nova inscrição. Os resultados finais antigos recebem o selo **Ciclo anterior** e continuam bloqueados. O histórico da vaga e **Minhas candidaturas** preservam as inscrições anteriores, sem expor anotações internas ao candidato.

Notificações são opcionais e usam somente os destinatários do ciclo selecionado; falhas de envio não desfazem o encerramento.

## Preparar o ambiente

Use Node.js 22 LTS a partir de 22.12 e npm. Os diretórios irmãos `front-nex-ats` e `lambda-api-next` precisam conter as mudanças do harness provenientes de `feature/config-harness`. No Windows, use `npm.cmd` se a política do PowerShell bloquear `npm.ps1`.

```bash
# Na pasta pai:
node --version
npm --version
npm --prefix front-nex-ats ci
npm --prefix lambda-api-next ci
npm --prefix front-nex-ats exec -- playwright install chromium
```

O último comando usa o Playwright instalado no front para baixar a revisão de Chromium que ele espera. Ele prepara o navegador sem iniciar o harness. Repita a instalação do Chromium quando a dependência do Playwright mudar.

## Iniciar a aplicação

Somente após autorização humana explícita, o QA inicia o harness:

```bash
npm --prefix front-nex-ats run dev:local
```

Abra http://localhost:3000. Na barra amarela, escolha **Entrar como empresa** ou **Entrar como candidato**. Não precisa de Supabase real, credenciais AWS, Docker nem `.env.local`. O launcher sobrescreve configurações somente nos processos filhos; não modifica seus arquivos de ambiente. O comando normal `npm run dev` continua usando a configuração real existente.

O launcher sobe o simulador Supabase em `localhost:54329`, Express em `localhost:3001` e Next em `localhost:3000`, todos ligados a loopback. A API fica em `http://localhost:3001/api` e o Swagger em `http://localhost:3001/docs`. Aguarde `Harness ready` antes de navegar. O launcher recusa portas ocupadas e encerra os processos que iniciou com Ctrl+C. Preserve processos desconhecidos.

Na barra amarela, a empresa (`company`, `COMPANY`) abre `/empresa/candidaturas`, e o candidato (`candidate`, `CANDIDATE`) abre `/jobs/list`. As regras de permissão continuam ativas. Use contextos separados de navegador para manter os dois perfis simultaneamente. Para login manual, use `company@example.com` ou `candidate@example.com` com a senha fictícia `correct-password`. Use os dados fictícios e preserve as credenciais reais fora do harness.

O banco e os CVs persistem em `../lambda-api-next/.harness/`, ignorado pelo Git. A vaga `Engenheiro de Software Local` tem ID `11111111-1111-4111-8111-111111111111`. A candidatura `22222222-2222-4222-8222-222222222222` é de Mariana Local e inclui um PDF fictício. Use os CEPs `01001000`, `01310100` ou `20040002`. Outros CEPs válidos retornam 404 offline.

Com o perfil empresa, crie vagas em `/jobs/create`, mova cards, salve anotações e baixe CVs de vagas da empresa em `/empresa/candidaturas`. Relatórios ficam em `/empresa/relatorio`. Com o perfil candidato, teste `/candidaturas?vagaGuid=11111111-1111-4111-8111-111111111111` com upload opcional de PDF, DOC ou DOCX de até 5 MB.

```bash
npm run local:doctor  # QA, após autorização explícita para verificar os serviços
# Somente com autorização própria para reset e após parar o launcher:
npm run local:reset
```

Você pode configurar `HARNESS_FRONT_PORT`, `HARNESS_BACK_PORT` e `E2E_SUPABASE_PORT` no terminal antes de iniciar. Use os mesmos valores no `local:doctor` e no `local:reset`. O caminho opcional `HARNESS_DATA_DIR` é interpretado no diretório do backend e deve apontar apenas para dados descartáveis. `local:reset` apaga banco e uploads desse diretório.

No BI local, entre como empresa (`company`) e abra o link **BI** no cabeçalho. A identidade `candidate` recebe acesso negado por padrão. Defina `BI_ALLOWED_USER_SUBS` antes de iniciar o harness para substituir a lista. Um valor vazio bloqueia todos os acessos ao BI.

O launcher inclui **Helena BI Local** quando cria o banco. Procure o nome ou a competência **SQL de demonstração**. O perfil inclui metadados fictícios de currículo e a consulta administrativa do Supabase Auth fica indisponível nesse ambiente. Para obter a massa nova preservando uma base existente, configure um caminho novo, por exemplo `HARNESS_DATA_DIR=.harness/bi-demo`, antes da próxima inicialização autorizada. O launcher preserva o conteúdo de bancos existentes.

## Validação

Execute servidores, build e E2E do front em sequência. Pare `dev:local` antes do build ou do E2E.

```bash
npm test
npm run lint
npm run build
npm run test:e2e
```

Somente com autorização humana explícita para estes comandos, executados pelo QA:

```bash
npm run test:e2e:local
# Alternativa sem Chromium: integração HTTP no ambiente simulado, também exige autorização:
npm run test:e2e:local -- api.spec.ts
```

O E2E integrado sobe os dois repositórios e auth local em portas 3100/3101/54330, com dados isolados em `.harness/e2e` no backend. `profile-reuse.spec.ts` valida no navegador o formulário vazio sem perfil, a revisão preenchida, a reutilização do perfil salvo, o envio e o bloqueio de candidatura duplicada. O banco JSON também armazena perfis com versão, data do aceite LGPD e CV atual; cada candidatura mantém seu snapshot. `REMOVE` envia sem CV somente naquela candidatura.

### Concorrência dos testes

Os slots dos agentes permitem trabalhar em arquivos independentes em paralelo. Os workers do Playwright executam cenários da mesma suíte. Hoje as duas suítes locais usam um worker cada.

| Comandos no mesmo checkout | Recurso compartilhado |
| --- | --- |
| `dev:local` e `test:e2e:local` | Usam `.next-harness` em comum mesmo com portas e dados separados. |
| `dev:local` e `test:e2e` | Usam diretórios Next diferentes, porém as portas padrão 3000 e 54329 coincidem. |
| Dois workers do E2E padrão | O simulador Supabase mantém sessões compartilhadas. Um teste pode afetar a sessão do outro. |
| Dois workers do E2E integrado | Cada execução cria dados próprios em `.harness/e2e/<timestamp>`. Os workers dentro dela teriam a mesma API, auth e base de teste. |

Por exemplo, dois Devs podem editar front e API ao mesmo tempo. Após juntar as mudanças, o QA para o `dev:local` antes de rodar `test:e2e:local`, mesmo que o E2E use as portas 3100/3101/54330. Para paralelizar duas execuções do harness no futuro, isole diretórios Next, portas, dados, auth e artefatos de cada execução e verifique a estabilidade dos cenários.

O modo local é recusado no build de produção, no Lambda handler e em runtimes hospedados. Os handlers `/api/local/*` ficam indisponíveis no modo normal. O simulador não é um servidor de identidade para uso público. Não configure `HARNESS_MODE=local` em Netlify/AWS/Vercel.

O relatório de QA deve separar testes unitários, integração HTTP, confirmação visual e E2E completo. Registre a limitação se faltar acesso ao navegador. Em falhas de autorização, confira a sessão, o perfil e a propriedade do registro. Preserve os guards e use os serviços simulados para o teste local. Para verificar IAM, assinatura S3, concorrência distribuída ou OAuth real, use o ambiente de integração respectivo.
