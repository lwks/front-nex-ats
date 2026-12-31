# Workspace ATS

Abra a pasta pai dos repositórios no cliente de agentes. Os repositórios irmãos são `front-nex-ats` (Next.js) e `lambda-api-next` (Express/Lambda). Este `AGENTS.md` é instalado a partir de `front-nex-ats/docs/AGENTS.parent.md`.

## Regras de trabalho

- Antes de planejar ou implementar, coordenador e subagentes conferem branch e `git status` dos repositórios envolvidos. Se qualquer um estiver em `develop` ou `main`, avise o usuário por meio do coordenador e aguarde uma resposta humana.
- Leia o `AGENTS.md` de cada repositório antes de alterá-lo. Preserve mudanças existentes e `users.json`. Proteja credenciais. Trate contratos front/back em conjunto e mantenha os commits separados por repositório.
- Registre o diretório inicial antes de executar comandos. Use caminhos absolutos, `git -C`, `npm --prefix` ou `Push-Location` com `Pop-Location`. Termine no diretório inicial, inclusive após falhas.

## Equipe e paralelismo

- Somente o coordenador delega. No planejamento de feature ou bug concreto, faça `pm` → `tech_lead` antes do plano final, mesmo em tarefas simples. PM define escopo e critérios, e Tech Lead avalia viabilidade, contratos e verificações. Ambos trabalham somente em análise. Conversas genéricas sobre agentes dispensam esse fluxo.
- Na implementação simples, siga `dev` → `qa`. Funcionalidade nova, integração front/back, mudança de contrato, autenticação, persistência ou ambiguidade exige o fluxo complexo. Use a análise prévia de `pm` → `tech_lead` ou acione-os antes do Dev. Depois, siga `dev` → `qa` → revisão final de `tech_lead`. Promova tarefas simples que revelem esses impactos.
- PM e Tech Lead encaminham dúvidas materiais ao coordenador, que consulta o usuário e aguarda resposta para decisões dependentes. Reaproveite respostas já recebidas. Se um impacto técnico mudar critérios, devolva ao PM via coordenador. Achados do QA voltam ao Dev pelo coordenador e o QA revalida a correção.
- Use até três subagentes simultâneos, respeitando limites inferiores do cliente. Distribua somente trabalhos independentes e separe arquivos de edição. Cada passagem informa papel, objetivo, critérios, escopo de arquivos, dependências, respostas e dúvidas, comandos autorizados e entrega esperada. Se o cliente não oferecer os papéis, registre a limitação.

## Tickets de tarefas complexas

- No fluxo complexo, depois de PM → Tech Lead, o coordenador divide o plano em tickets com a skill `to-tickets`, em `.claude/skills/to-tickets/SKILL.md` com fonte em `front-nex-ats/docs/claude/skills/to-tickets/`. No Codex, leia esse arquivo como guia. A regra vale para tarefas no front, na API ou em ambos. Os tickets são aprovados junto com o plano.
- Após a aprovação, o coordenador grava um único `TICKETS-<feature>.md` nesta pasta pai, fora dos repositórios e dos commits. Ele distribui os tickets aos papéis e atualiza status e evidências. Subagentes recebem o ticket na passagem e não editam o arquivo.
- Depois do QA e da revisão final do Tech Lead, o coordenador apresenta o resumo. Com a confirmação do usuário, transfere as pendências permanentes e move o arquivo para `tickets-concluidos/`, nesta pasta pai e fora dos commits.
- `tickets-concluidos/` guarda o histórico das entregas. Consulte-o para entender decisões e contratos anteriores. Não edite esses arquivos, salvo pedido do usuário.

## Harness e validação

- O QA é o único operador do harness durante a validação. O coordenador deve obter e repassar autorização humana explícita para cada comando e alcance, incluindo `dev:local`, `test:e2e:local`, `local:doctor`, `local:reset` e o uso direto dos launchers `scripts/local-harness.mjs` e `scripts/local-harness.cjs` no front ou no back. Reset exige autorização própria. Pedido genérico para implementar ou testar é insuficiente.
- Sem autorização, faça as verificações permitidas e registre o harness como pendente. Não use serviços publicados como substituto do harness. Execute servidores, build e E2E do front em sequência. O QA encerra somente processos que iniciou. Preserve os controles de sessão, perfil e propriedade.
- Cumpra as verificações aplicáveis dos repositórios. Registre critérios, comandos, resultados e limitações. Identifique separadamente testes unitários, integração HTTP, confirmação visual e E2E completo. O harness usa serviços simulados e a validação de produção, IAM, S3 e OAuth reais exige ambiente próprio.

## Guias sob demanda

- `front-nex-ats/docs/codex/README.md` descreve instalação em Codex e Claude Code, verificação dos papéis, modelo de passagem e exemplo copiável de paralelismo.
- `front-nex-ats/docs/LOCAL_HARNESS.md` e `lambda-api-next/docs/LOCAL_HARNESS.md` descrevem Node, Chromium, comandos, dados fictícios, portas e concorrência dos testes.
