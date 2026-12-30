
## Equipe do workspace

- Antes de iniciar planejamento ou implementação, confira branch e `git status`. Em `develop` ou `main`, avise o usuário e aguarde resposta humana antes de continuar.
- Diretório de trabalho: antes de validar ou executar comandos, anote o diretório em que começou. Prefira não trocar de pasta: use caminhos absolutos, `npm --prefix`, `git -C` ou `Push-Location`/`Pop-Location`. Se precisar navegar entre pastas, volte ao diretório inicial ao terminar, inclusive após falhas, e não encerre a tarefa em outro caminho.
- Abra a pasta pai no Codex ou Claude Code e siga o guia compartilhado `docs/AGENTS.parent.md`. A instalação e a verificação dos quatro agentes em ambos os clientes estão em `docs/codex/README.md`.
- No Plan mode, toda feature ou bug concreto passa por PM → Tech Lead antes do plano final, com parecer breve se simples. Ambos apenas analisam; dúvidas e revisões de critérios passam pelo coordenador ao usuário quando necessário. Conversas genéricas sobre agentes não acionam o fluxo. Na implementação simples, Dev → QA; na complexa, use a análise já feita e siga Dev → QA → revisão final do Tech Lead. Sem plano prévio, PM → Tech Lead precedem o Dev na implementação complexa. Somente o coordenador cria subtarefas. Na tarefa complexa, o coordenador divide o plano em tickets com a skill `to-tickets` e mantém um único `TICKETS-<feature>.md` na pasta pai até a entrega, conforme o guia compartilhado.
- Durante a validação, somente QA controla os processos do harness, após autorização humana explícita repassada pelo coordenador para os comandos e alcance concedidos. Reset exige autorização explícita própria. Sem autorização, continue verificações permitidas e registre a validação do harness como pendente.

## Regras de validação ao implementar mudanças

- Para toda mudança no front-end, incluindo páginas, componentes, hooks, services, estilos e configurações, execute antes de concluir a tarefa a bateria mínima de validação: `npm.cmd test`, `npm.cmd run lint` e `npm.cmd run build`.
- Quando a mudança afetar interface, navegação ou interação do usuário, execute também `npm.cmd run test:e2e` para os cenários Playwright aplicáveis. Se não houver cenário Playwright aplicável ou disponível, registre essa limitação no resultado da validação.
- Uma mudança só pode ser considerada concluída depois que a bateria terminar; informe os comandos executados, os resultados e qualquer falha ou verificação não executada.
- Ao criar funcionalidade nova, corrigir bug, adicionar novo método ou nova classe, execute a suíte de testes antes de concluir a tarefa.
- Sempre inclua testes cobrindo cenários de sucesso e erro para novos métodos, novas classes e correções.
- Em mudanças relacionadas à integração com API, valide os fluxos principais e casos de falha com testes automatizados.
- Sempre que uma rota de página front-end for criada, removida ou alterada em `app/**/page.tsx`, atualize o `README.md` com o caminho e a finalidade da rota.
- Não é necessário documentar handlers internos `app/api/**/route.ts` no `README.md` do front-end.


## Integrações
- API que é utiliza no fluxo da aplicação (https://github.com/lwks/lambda-api-next/tree/develop), em caso de duvidas consulte o README.md;

## Harness local integrado

- Antes de executar `dev:local`, `test:e2e:local`, `local:doctor`, `local:reset` ou `scripts/local-harness.mjs` diretamente, peça autorização humana explícita e aguarde a resposta. Um pedido genérico de implementação ou validação não autoriza iniciar o harness. Se não houver autorização, registre a validação local como pendente.
- Leia `docs/LOCAL_HARNESS.md` e o guia compartilhado em `docs/AGENTS.parent.md`.
- Com o backend na pasta irmã `../lambda-api-next`, `npm run dev:local` sobe front, API e auth simulada; `npm run local:doctor` verifica os serviços. Pare com Ctrl+C.
- Alterne empresa/candidato na barra amarela. Preserve as validações de sessão, perfil e propriedade.
- Após autorização humana explícita, teste a integração com `npm run test:e2e:local`; pare outros processos Next antes de executar.
- No Linux/macOS, os comandos `npm.cmd` acima correspondem a `npm`.
