# Workspace ATS — front e back

## Restrições

- Antes de iniciar qualquer planejamento ou implementação, confira a branch e o `git status` dos repositórios envolvidos. Se algum estiver em `develop` ou `main`, avise o usuário e aguarde uma resposta humana antes de continuar. Essa regra vale para o coordenador e todos os subagentes.
- Preserve as alterações locais existentes e `users.json`. Não exponha credenciais.
- Diretório de trabalho: antes de validar ou executar comandos, anote o diretório em que começou. Prefira não trocar de pasta: use caminhos absolutos, `npm --prefix`, `git -C` ou `Push-Location`/`Pop-Location`. Se precisar navegar entre pastas, volte ao diretório inicial ao terminar, inclusive após falhas, e não encerre a tarefa em outro caminho. Essa regra vale para o coordenador e todos os subagentes.

Este arquivo deve ficar na pasta pai, com o nome `AGENTS.md`. Abra essa pasta no Codex:

```text
projetos-ats/
  AGENTS.md
  .codex/
    config.toml
    agents/           # pm, tech_lead, dev e qa
  front-nex-ats/       # Next.js, repositório Git independente
  lambda-api-next/    # Express/Lambda, repositório Git independente
```

## Como trabalhar

- Antes de iniciar ou executar qualquer comando do harness local, peça autorização humana explícita e aguarde a resposta. Isso inclui `dev:local`, `test:e2e:local`, `local:doctor`, `local:reset` e a execução direta dos launchers `scripts/local-harness.mjs` e `scripts/local-harness.cjs`, tanto no front quanto no back. Um pedido genérico para implementar ou testar não autoriza o uso do harness. Se a autorização não vier, não execute esses comandos; registre a validação pendente. Reset exige autorização explícita própria.
- Leia também o `AGENTS.md` de cada repositório antes de alterá-lo.
- Confira `git status` e a branch de cada projeto. Não descarte mudanças do usuário.
- Ambos precisam conter a implementação do harness (`feature/config-harness`, ou a branch que já a incorporou).
- Trate contratos front/back como uma integração. Faça os commits separadamente em cada repositório.
- Use Node.js 22 ou superior e npm. No Windows/PowerShell, use `npm.cmd` caso a política bloqueie `npm.ps1`; no Linux/macOS, use `npm`.

## Equipe de agentes e delegação automática

Em tarefas de planejamento ou implementação, o agente principal atua como coordenador: classifica a complexidade, delega automaticamente aos papéis abaixo e consolida o resultado. Apenas o coordenador cria subagentes e distribui subtarefas; os especialistas retornam ao coordenador, sem criar outros agentes.

| Papel | Responsabilidade | Entrega |
| --- | --- | --- |
| Coordenador | Classificar, controlar dependências, arquivos e autorizações, distribuir trabalho e consolidar evidências | Resultado com critérios, verificações e pendências |
| `pm` | Definir escopo e critérios de aceite e apontar dúvidas de produto; somente análise | Critérios verificáveis para o Tech Lead |
| `tech_lead` | Definir solução e contratos front/back, orientar o Dev e revisar o resultado; somente análise | Orientação técnica e parecer final |
| `dev` | Concentrar as edições de código, testes, configuração e documentação conforme o escopo recebido | Alterações e instruções de validação |
| `qa` | Validar os critérios com independência, executar verificações e reportar falhas sem corrigir código | Evidências, falhas e pendências |

- **Planejamento de feature ou bug concreto (Plan mode):** acione `pm` → `tech_lead` antes de fechar o plano, independentemente da complexidade. O PM define objetivo, escopo e critérios de aceite; o Tech Lead examina viabilidade, impactos técnicos e verificações. Em tarefas simples, cada parecer é breve. Ambos apenas leem e analisam: não acionam `dev` ou `qa`, não editam arquivos, não iniciam o harness nem executam o plano. Conversas genéricas sobre a configuração dos agentes não acionam esse fluxo.
- **Implementação simples:** ajuste pontual com comportamento definido, em um único repositório, sem alterar contratos, autenticação ou persistência. Fluxo: `dev` → `qa`.
- **Implementação complexa:** funcionalidade nova, integração front/back, mudança de contrato, autenticação, persistência ou requisitos ambíguos. Use a análise do PM e Tech Lead já produzida no planejamento e siga `dev` → `qa` → revisão final de `tech_lead`. Se não houve planejamento prévio, acione `pm` → `tech_lead` antes do Dev.
- Se uma tarefa simples revelar qualquer um desses impactos, promova-a para o fluxo complexo antes de continuar.
- Se o Tech Lead identificar um impacto que mude critério de aceite, devolva-o ao PM pelo coordenador. O coordenador repassa a revisão e mantém o plano alinhado antes da implementação.
- Ao iniciar ou analisar uma feature ou implementação, PM e Tech Lead devem levantar dúvidas e incertezas de negócio e técnicas. Se o contexto não esclarecer um ponto, formulem perguntas objetivas ao usuário e encaminhem-nas imediatamente ao coordenador. O coordenador apresenta prontamente essas perguntas ao usuário e aguarda resposta humana antes de avançar em decisões, orientações ou repasses dependentes; somente análise independente pode continuar. Não assumam respostas nem interpretem silêncio como aprovação. Se a resposta já estiver no contexto, preservem-na sem repetir a pergunta.
- Execute as etapas dependentes na ordem indicada. Trabalhos independentes podem ocorrer em paralelo, com arquivos de edição separados. Respeite o máximo configurado de três subagentes simultâneos e qualquer limite inferior da sessão; reutilize especialistas ou execute por etapas quando não houver vagas.
- Falhas encontradas pelo QA retornam ao Dev por meio do coordenador. Após a correção, o QA revalida o trecho afetado; no fluxo complexo, o Tech Lead revisa a entrega final.
- Use os agentes definidos em `.codex/agents/`, herdando modelo e esforço da sessão principal, sem fixar substituições na delegação. Se as ferramentas de subagentes ou os papéis personalizados não estiverem disponíveis, registre a limitação; não declare o fluxo validado por uma simulação de mensagens.

### Passagem de trabalho obrigatória

Cada delegação deve conter:

```text
Papel e objetivo:
Critérios de aceite:
Repositórios e arquivos permitidos (leitura/edição):
Dependências e resultados já disponíveis:
Dúvidas pendentes e respostas humanas já recebidas:
Autorizações humanas existentes (comandos e alcance exatos; ausentes se não concedidas):
Entrega esperada (alterações ou parecer; comandos, resultados, falhas e pendências):
```

O especialista confere branch/status e lê os `AGENTS.md` aplicáveis antes de planejar ou implementar. Não amplie o escopo nem as autorizações recebidas; devolva dúvidas e necessidades ao coordenador. O coordenador preserva as respostas humanas no próximo handoff e mantém explícitas as dependências ainda sem resposta.

### QA, harness e evidências

- Durante a validação, o QA é o único responsável por iniciar, acompanhar e encerrar os processos do harness que tiver autorização humana para executar. PM, Tech Lead e Dev não iniciam o harness.
- O coordenador solicita os comandos necessários ao usuário e repassa ao QA exatamente o alcance autorizado. Autorização para iniciar, testar ou verificar não autoriza reset; reset exige autorização explícita própria.
- Sem autorização, continue as verificações permitidas e registre a validação do harness como pendente. Não use serviços publicados como substituto.
- Execute servidores, build e E2E do front sequencialmente, conforme as regras abaixo. Não encerre processos desconhecidos para liberar portas.
- O relatório consolidado relaciona critérios aprovados/reprovados/pendentes, comandos executados, resultados e limitações. Diferencie testes unitários, integração HTTP, confirmação visual no navegador e E2E completo.
- Se faltar acesso ao navegador, registre a limitação e não declare validação visual. O harness simula serviços e não comprova produção, IAM, S3 real ou OAuth real.

A fonte versionada deste guia é `front-nex-ats/docs/AGENTS.parent.md`; os cinco TOMLs ficam em `front-nex-ats/docs/codex/`. Mantenha as cópias instaladas na pasta pai idênticas à fonte. Consulte `front-nex-ats/docs/codex/README.md` para instalação em outra máquina e verificações em uma nova sessão. Esta coordenação é feita por instruções do Codex; os papéis e sua ordem não são um bloqueio técnico externo nem uma execução autônoma fora da conversa.

## Preparar uma máquina nova

Execute a partir da pasta pai:

```bash
npm --prefix front-nex-ats ci
npm --prefix lambda-api-next ci
npm --prefix front-nex-ats exec -- playwright install chromium
```

Não é necessário configurar Supabase, AWS, Docker ou arquivos `.env` para o modo local.

## Subir a aplicação completa

Somente após autorização humana explícita para iniciar o harness local:

```bash
npm --prefix front-nex-ats run dev:local
```

Mantenha esse processo ativo. Ele sobe e encerra os três serviços juntos. Aguarde a mensagem `Harness ready` antes de navegar:

| Serviço | Endereço padrão |
| --- | --- |
| Front | http://localhost:3000 |
| API Express | http://localhost:3001/api |
| Swagger da API | http://localhost:3001/docs |
| Autenticação simulada | http://localhost:54329 |

O launcher exige que as portas estejam livres; não reutiliza servidores desconhecidos. Para encerrar, use Ctrl+C no terminal do launcher. Para verificar, em outro terminal:

```bash
npm --prefix front-nex-ats run local:doctor
```

Se necessário, configure `HARNESS_FRONT_PORT`, `HARNESS_BACK_PORT` e `E2E_SUPABASE_PORT` no terminal antes de iniciar. Use as mesmas variáveis no `local:doctor` e `local:reset`.

## Navegar com o Codex

- Abra http://localhost:3000 e use a barra amarela `Ambiente local · dados fictícios`.
- `Entrar como empresa`: usuário local `company`, perfil `COMPANY`; abre `/empresa/candidaturas`.
- `Entrar como candidato`: usuário local `candidate`, perfil `CANDIDATE`; abre `/jobs/list`.
- A barra continua disponível em todas as páginas para alternar o perfil.
- A sessão é compartilhada pelas abas do mesmo navegador. Use contextos separados para testar dois perfis simultaneamente.
- Também há login manual local: `company@example.com` ou `candidate@example.com`, senha fictícia `correct-password`.
- Nenhuma credencial real é necessária. Não copie chaves administrativas, tokens ou dados pessoais para o harness.

## Dados de exemplo e fluxos

O banco JSON e os currículos ficam em `lambda-api-next/.harness/` (ignorado pelo Git), persistindo após reiniciar.

- Empresa local é dona da vaga `11111111-1111-4111-8111-111111111111`, chamada `Engenheiro de Software Local`.
- A candidatura `22222222-2222-4222-8222-222222222222` é de `Mariana Local` e tem um PDF fictício para download.
- CEPs disponíveis offline: `01001000`, `01310100`, `20040002`. Outros CEPs válidos retornam 404.
- Crie vagas como empresa em `/jobs/create`.
- Como candidato, abra `/candidaturas?vagaGuid=11111111-1111-4111-8111-111111111111` e complete o formulário, com upload opcional de PDF/DOC/DOCX até 5 MB.
- Como empresa, consulte o pipeline em `/empresa/candidaturas`, mova cards, salve anotações e baixe o CV de vagas da empresa local. Relatórios em `/empresa/relatorio`.

Para restaurar os dados fictícios, peça autorização humana explícita, pare o launcher e execute:

```bash
npm --prefix front-nex-ats run local:reset
```

Isso apaga somente o banco e uploads do harness selecionado. Não execute durante o uso do ambiente; alterações locais de teste serão perdidas.

## Autenticação, autorização e limites

- O harness troca o provedor remoto por um simulador local. Cookies, proxies Next, validações de perfil e verificação de propriedade continuam ativos.
- Um candidato não pode criar vagas nem baixar CVs como empresa. Para outro fluxo, alterne o perfil pela barra, sem remover guards.
- Não resolva 401/403 desativando permissões. Verifique a sessão e o perfil selecionado, o `owner_sub` da vaga e os logs.
- O launcher configura explicitamente as URLs locais e não altera `.env.local`. Não use a Lambda publicada como fallback quando um serviço local estiver indisponível.
- O modo local é recusado em produção, Netlify, Vercel e Lambda. Não configure `HARNESS_MODE=local` em deploys.
- JSON local e arquivos simulam DynamoDB e S3: não validam IAM, assinatura S3 real, concorrência distribuída ou login OAuth real. Para esses casos, use o ambiente de integração real com as configurações normais, sem o launcher local.

## Verificações antes de concluir

Execute as verificações específicas dos `AGENTS.md` internos. Comandos a partir da pasta pai:

```bash
npm --prefix lambda-api-next test
npm --prefix front-nex-ats test
npm --prefix front-nex-ats run lint
npm --prefix front-nex-ats run build
npm --prefix front-nex-ats run test:e2e
```

- `npm --prefix front-nex-ats run test:e2e:local` inicia o harness local e só pode ser executado após autorização humana explícita. Isso vale também para cenários isolados, como `api.spec.ts`.
- Execute os servidores/testes de front sequencialmente: o Next usa o mesmo diretório `.next`. Pare `dev:local` antes dos E2E e do build.
- O E2E integrado usa portas 3100/3101/54330 e dados isolados em `lambda-api-next/.harness/e2e/`.
- Para validar somente a integração HTTP, sem navegador: `npm --prefix front-nex-ats run test:e2e:local -- api.spec.ts`.
- Registre comandos, resultados e limitações reais. Não declare navegação validada apenas porque o servidor iniciou ou a integração HTTP passou.
- Não execute `test:e2e:production` como substituto dos testes locais: ele usa serviços publicados.
