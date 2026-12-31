---
name: to-tickets
description: Divide o plano de uma tarefa complexa do ATS em tickets de fatias verticais e mantém um único TICKETS-<feature>.md na pasta pai do workspace até a entrega, quando o arquivo é movido para tickets-concluidos/. Use sempre que o fluxo complexo do AGENTS.md se aplicar (feature nova, integração front/back, mudança de contrato, autenticação, persistência ou ambiguidade), no Plan mode depois do parecer PM → Tech Lead e antes do plano final, e ao executar, retomar ou encerrar um plano que já tenha tickets. Vale para front-nex-ats, lambda-api-next ou ambos.
---

# Tickets do ATS

Adaptado de `skills/engineering/to-tickets` de [mattpocock/skills](https://github.com/mattpocock/skills), sob a licença MIT em `LICENSE`. A adaptação grava um único arquivo na pasta pai, usa os papéis do workspace e acompanha o arquivo até arquivá-lo em `tickets-concluidos/`.

## Quando usar

- Use no fluxo complexo do `AGENTS.md` da pasta pai, em mudanças somente no front, somente na API ou nos dois repositórios. Tarefas simples seguem sem tickets. Se uma tarefa simples for promovida a complexa, crie os tickets nesse momento.
- O coordenador é a sessão principal. Somente ele cria, distribui, atualiza e arquiva o arquivo. Subagentes recebem o ticket na passagem de trabalho e devolvem a entrega sem editar o arquivo.
- Os tickets não substituem PM → Tech Lead. Eles organizam os critérios do PM e a análise do Tech Lead.

## 1. Reunir o contexto

- Use a conversa, os critérios do PM e o parecer do Tech Lead. Se o usuário indicar uma especificação ou issue, leia o conteúdo completo.
- Identifique os repositórios afetados: `front-nex-ats`, `lambda-api-next` ou ambos. Leia o `AGENTS.md` de cada um para saber as verificações exigidas.
- Procure `TICKETS-*.md` na pasta pai. Retome o arquivo da mesma feature. Se houver arquivo de outra feature, pergunte ao usuário antes de prosseguir.
- Consulte `tickets-concluidos/`, na pasta pai, quando uma entrega anterior ajudar: decisões, contratos, evidências e pendências. Esses arquivos são histórico. Não os retome nem os edite, salvo pedido do usuário.

## 2. Montar as fatias verticais

- Cada ticket entrega um comportamento verificável de ponta a ponta, como dados, API, tela e testes. Evite fatias horizontais, como "todo o backend" e depois "todo o front".
- Em feature front/back, o Tech Lead aprova primeiro o contrato: rota, método, payload, respostas e erros. Registre o contrato no cabeçalho do arquivo. Dentro de cada ticket, separe as atribuições por repositório para que Dev API e Dev front trabalhem em paralelo, com arquivos distintos e commits separados.
- Mudança de contrato mantém compatibilidade com a versão publicada do outro lado. Use expandir → migrar → contrair: adicione a forma nova ao lado da antiga, migre os consumidores em tickets bloqueados pela expansão e remova a forma antiga em um ticket bloqueado por todas as migrações.
- Coloque refatorações preparatórias nos primeiros tickets. Dimensione cada atribuição para caber em uma janela de contexto nova.
- Declare em "Bloqueado por" somente os tickets que realmente impedem o início.
- Cite as pastas e os arquivos autorizados, porque o arquivo também fica como histórico da entrega. Evite trechos de código, exceto quando um schema ou contrato registra uma decisão com mais precisão que o texto.

## 3. Obter a aprovação

Apresente a lista numerada com título, responsáveis, bloqueios e entrega. Pergunte se a granularidade está adequada, se os bloqueios estão corretos e se algum ticket deve ser unido ou dividido.

- **No Plan mode:** inclua os tickets no plano final. A aprovação do plano aprova os tickets. Como o Plan mode não permite gravar arquivos, grave o arquivo como primeiro passo da execução.
- **Fora do Plan mode:** aguarde a aprovação explícita da lista antes de gravar.

## 4. Gravar o arquivo

Grave um único arquivo `TICKETS-<feature-slug>.md` na pasta pai dos repositórios, por exemplo `C:\prj\TICKETS-filtro-vagas.md`. Essa pasta fica fora do Git. Não grave o arquivo dentro de um repositório nem o inclua em commits. Numere os tickets a partir de `01`, com os bloqueadores primeiro. Não registre credenciais nem dados de `users.json`.

<ticket-file-template>

# Tickets: <nome da feature>

**Objetivo:** resultado esperado do ponto de vista do usuário.
**Repositórios e branches:** `front-nex-ats` (`<branch>`), `lambda-api-next` (`<branch>`) ou somente o repositório afetado.
**Contrato front/back:** rota, método, payload, respostas e erros aprovados pelo Tech Lead, ou "Não se aplica".
**Autorizações humanas:** comandos e alcances do harness autorizados, ou "Ausentes".
**Status geral:** planejado | em andamento | em revisão final | concluído

## 01: <título do ticket>

**Entrega:** comportamento de ponta a ponta que este ticket faz funcionar.
**Bloqueado por:** nenhum (pode começar) | 0N
**Status:** pendente

**Atribuições**
- Dev API, em `lambda-api-next`: pastas ou arquivos autorizados.
- Dev front, em `front-nex-ats`: pastas ou arquivos autorizados.
- QA: verificações do `AGENTS.md` de cada repositório (API: `npm test`; front: test, lint, build e E2E aplicável) e harness somente com autorização.

**Critérios de aceite**
- [ ] Critério 1
- [ ] Critério 2

**Evidências**
- Preenchidas pelo coordenador com as entregas de Dev e QA.

</ticket-file-template>

Remova as atribuições que não se aplicam. Em mudança somente no front ou somente na API, mantenha apenas o repositório afetado.

## 5. Distribuir e acompanhar

- Trabalhe a fronteira, que são os tickets com todos os bloqueadores concluídos. Abra até três subagentes simultâneos, somente para trabalhos independentes e com arquivos separados.
- Em cada passagem, use o modelo do guia `front-nex-ats/docs/codex/README.md`, com o ID e o texto do ticket, o contrato, as respostas humanas e as autorizações recebidas.
- Atualize o arquivo a cada etapa. Os status são `pendente`, `em andamento (<papel>)`, `em validação`, `com achados`, `bloqueado` e `concluído`. Registre comandos e resultados de forma breve, separando testes unitários, integração HTTP, confirmação visual e E2E completo.
- Achados do QA voltam ao Dev pelo coordenador. O ticket só fica `concluído` depois da revalidação do QA. Se um impacto técnico mudar critérios, devolva o ticket ao PM pelo coordenador e confirme com o usuário.

## 6. Encerrar

- Depois que todos os tickets estiverem concluídos e a revisão final do Tech Lead terminar, apresente ao usuário o que foi entregue, as evidências e as pendências.
- Pergunte se alguma pendência deve ir para um registro permanente, como o `PENDENCIAS.md` do repositório. Transfira-a antes de arquivar o arquivo.
- Com a confirmação do usuário, marque o status geral como `concluído`, com a data e os commits, e mova `TICKETS-<feature-slug>.md` para `tickets-concluidos/`, na pasta pai. Crie a pasta se ela não existir. Ela também fica fora do Git.
- Se a feature for abandonada, pergunte ao usuário se o arquivo vai para `tickets-concluidos/` com o status geral `abandonado` e o motivo, ou se deve ser apagado.
