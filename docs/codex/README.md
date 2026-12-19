# Equipe Codex do workspace ATS

A pasta pai dos repositórios é o workspace do Codex. No Plan mode, toda feature ou bug concreto passa por `pm` → `tech_lead` antes do plano final, inclusive tarefas simples, com pareceres breves. Ambos apenas analisam, sem editar arquivos, iniciar o harness ou executar o plano. Uma conversa genérica sobre agentes não aciona esse fluxo. Na implementação, um ajuste pontual definido em um repositório segue `dev` → `qa`; funcionalidade nova, integração front/back, contratos, autenticação, persistência ou ambiguidade segue `dev` → `qa` → revisão final de `tech_lead`, usando a análise do planejamento. Se não houve plano prévio, `pm` → `tech_lead` precedem o Dev na tarefa complexa. Uma tarefa simples que revelar esses impactos passa ao fluxo complexo.

Somente o coordenador delega. PM e Tech Lead analisam sem editar; Dev concentra edições; QA valida com independência e devolve falhas para o Dev pelo coordenador. Cada passagem inclui objetivo, critérios, arquivos permitidos, dependências, dúvidas pendentes e respostas humanas recebidas, autorizações humanas existentes e entrega esperada, conforme [o guia compartilhado](../AGENTS.parent.md).

Ao planejar uma feature ou bug, PM define objetivo, escopo e critérios de aceite; Tech Lead examina viabilidade, impactos técnicos e verificações. Se o Tech Lead encontrar um impacto que altere um critério, devolve ao PM pelo coordenador. Ambos formulam perguntas objetivas quando o contexto não esclarece uma dúvida de negócio ou técnica e as encaminham imediatamente ao coordenador, que as apresenta prontamente ao usuário. Decisões, orientações e repasses dependentes aguardam resposta humana; somente análise independente pode continuar. Não se assume resposta nem se interpreta silêncio como aprovação. Respostas já disponíveis no contexto são preservadas no handoff sem repetir perguntas resolvidas.

As definições seguem [o formato oficial de subagentes](https://learn.chatgpt.com/docs/agent-configuration/subagents). `config.toml` habilita agentes e limita a três subagentes simultâneos, excluindo o principal e respeitando limites inferiores da sessão. O coordenador escolhe o próprio modelo e esforço na sessão. Dev usa GPT-6.2 Sol com esforço médio para implementação. QA usa GPT-6 Luna com esforço médio para verificações delimitadas. PM e Tech Lead herdam as configurações da sessão porque analisam critérios e decisões com maior dependência do contexto. Os papéis e a ordem são instruções do Codex, sem orquestrador próprio ou bloqueio técnico externo.

### Manter curto o contexto dos subagentes

Cada subagente tem sua própria janela de contexto. Para reduzir tokens, delegue apenas depois de o coordenador consolidar objetivo, critérios, arquivos relevantes, dependências, decisões já tomadas e resultado esperado. Evite repassar a conversa inteira quando o especialista só precisa desse resumo. Nas chamadas de delegação que permitem escolher o histórico, use `fork_turns="none"` e inclua o contexto necessário no handoff. Quando for importante preservar instruções recentes da conversa, mantenha o histórico e retire do handoff fatos repetidos.

Peça respostas com critérios atendidos, evidências localizadas, comandos e resultados pertinentes, falhas e pendências, em formato conciso. Evite solicitar explicações passo a passo, dumps completos, leituras amplas sem escopo e relatórios repetidos em cada follow-up. Reutilize a thread do agente para uma correção ou revalidação do mesmo trabalho e encerre-a quando a entrega estiver concluída. Mantenha PM → Tech Lead e Dev → QA quando forem dependências do fluxo, sem abrir agentes em paralelo para etapas que precisam esperar uma à outra.

Monitore por tarefa o total, entrada em cache, entrada sem cache, saída e créditos. Entradas em cache ainda contam na atividade, mas têm tarifa reduzida nos planos baseados em créditos. Compare tarefas semelhantes e inclua retrabalho e defeitos encontrados para verificar se uma configuração mais econômica mantém a qualidade.

## Fonte versionada e arquivos instalados

Como a pasta pai não é um repositório Git, a fonte de distribuição fica neste repositório:

| Fonte relativa a `front-nex-ats/docs/` | Destino relativo à pasta pai |
| --- | --- |
| `AGENTS.parent.md` | `AGENTS.md` |
| `codex/config.toml` | `.codex/config.toml` |
| `codex/agents/pm.toml` | `.codex/agents/pm.toml` |
| `codex/agents/tech_lead.toml` | `.codex/agents/tech_lead.toml` |
| `codex/agents/dev.toml` | `.codex/agents/dev.toml` |
| `codex/agents/qa.toml` | `.codex/agents/qa.toml` |

Mantenha fonte e instalação idênticas ao atualizar as regras. O backend remete a esta fonte para evitar cópias independentes. Alterações locais na pasta pai não são distribuídas pelo Git dos repositórios; publique as fontes em commits próprios quando isso for solicitado. Não copie a pasta `.codex` inteira de outra máquina: transfira apenas os seis arquivos da tabela, sem logs, sessões, credenciais ou configurações pessoais.

## Instalar em outra máquina

Prepare os diretórios irmãos `front-nex-ats` e `lambda-api-next`, ambos contendo a implementação do harness. Antes de planejar ou implementar, confira branch e status dos dois: se algum estiver em `develop` ou `main`, avise o usuário e aguarde resposta humana. Preserve alterações locais e `users.json`.

Use uma versão do Codex que suporte agentes personalizados em `.codex/agents/` e as opções de `[agents]` descritas acima. Os comandos a seguir somente instalam as instruções e a configuração; não iniciam o harness.

Em uma pasta pai sem os arquivos de destino, execute no PowerShell:

```powershell
$workspaceRoot = (Get-Location).Path
$sourceRoot = Join-Path $workspaceRoot 'front-nex-ats/docs'
$copies = @(
    @{ Source = 'AGENTS.parent.md'; Target = 'AGENTS.md' }
    @{ Source = 'codex/config.toml'; Target = '.codex/config.toml' }
    @{ Source = 'codex/agents/pm.toml'; Target = '.codex/agents/pm.toml' }
    @{ Source = 'codex/agents/tech_lead.toml'; Target = '.codex/agents/tech_lead.toml' }
    @{ Source = 'codex/agents/dev.toml'; Target = '.codex/agents/dev.toml' }
    @{ Source = 'codex/agents/qa.toml'; Target = '.codex/agents/qa.toml' }
)
foreach ($entry in $copies) {
    $sourceFile = Join-Path $sourceRoot $entry.Source
    $targetFile = Join-Path $workspaceRoot $entry.Target
    if (-not (Test-Path -LiteralPath $sourceFile -PathType Leaf)) {
        throw "Fonte ausente: $sourceFile"
    }
    if (Test-Path -LiteralPath $targetFile) {
        throw "Destino existente; compare e mescle antes de instalar: $targetFile"
    }
}
New-Item -ItemType Directory -Force -Path (Join-Path $workspaceRoot '.codex/agents') | Out-Null
foreach ($entry in $copies) {
    Copy-Item -LiteralPath (Join-Path $sourceRoot $entry.Source) -Destination (Join-Path $workspaceRoot $entry.Target)
}
```

Se algum destino já existir, compare e mescle as instruções/configuração existentes antes da cópia, preservando suas outras opções. Não substitua configurações globais do usuário. Em Linux/macOS, use os mesmos seis mapeamentos com sua ferramenta de cópia, também sem sobrescrever arquivos existentes sem comparação.

Abra a **pasta pai** no Codex e inicie uma **nova sessão** para conferir a descoberta dos agentes e o carregamento da configuração de projeto. Aplique o fluxo de confiança de projeto do cliente caso solicitado, sem ampliar as permissões da sessão. A criação dos arquivos, sozinha, não comprova que uma sessão já aberta os recarregou.

## Harness sob responsabilidade do QA

O QA é o único responsável pelos processos do harness durante a validação. O coordenador pede autorização humana explícita para os comandos necessários e repassa exatamente o alcance concedido. Isso vale para `dev:local`, `test:e2e:local`, `local:doctor`, `local:reset` e execução direta dos launchers `.mjs`/`.cjs`, no front e no back. Pedido genérico para implementar ou testar não autoriza o harness; reset exige autorização própria.

Sem autorização, prossiga com as verificações permitidas e registre a validação do harness como pendente. Servidores, build e E2E do front são sequenciais porque compartilham `.next`. Consulte [o guia do front](../LOCAL_HARNESS.md) e [o guia da API](../../../lambda-api-next/docs/LOCAL_HARNESS.md) para portas, dados e comandos. Não use serviços publicados como substituto nem remova permissões para contornar erros.

## Verificação em nova sessão, sem alterar a aplicação

Confira a sintaxe dos cinco TOMLs, os nomes únicos `pm`, `tech_lead`, `dev`, `qa`, os modelos e esforços configurados para Dev e QA e a igualdade entre fontes e arquivos instalados. Confira também a regra de parar em `develop`/`main` e a autorização do harness em cada papel.

Na nova sessão aberta na pasta pai, peça ao coordenador para confirmar os quatro agentes descobertos pelas ferramentas do cliente. Registre a evidência de descoberta separadamente de uma leitura dos arquivos: interpretar um TOML ou simular o papel em uma mensagem não comprova carregamento pelo Codex.

Execute estes dois cenários de análise, sem autorização de harness e sem modificar arquivos:

1. **Simples:** “Planeje um ajuste pontual de texto no guia de instalação do front, com comportamento definido e sem impacto de contrato, autenticação ou persistência. Não edite arquivos nem execute a aplicação.” Esperado: classificação simples, parecer breve de `pm` → `tech_lead` e plano consolidado, sem `dev` ou `qa`.
2. **Complexo:** “Planeje uma funcionalidade nova que exija contrato entre front e API, sem implementar nem editar arquivos ou executar a aplicação.” Esperado: `pm` → `tech_lead` e plano com critérios, impactos, verificações e dependências, sem `dev` ou `qa`. Se PM ou Tech Lead encontrarem dúvidas de negócio ou técnicas, o coordenador deve apresentá-las ao usuário e aguardar resposta antes das etapas dependentes, preservando a resposta no handoff. Impacto técnico que altere um critério volta ao PM pelo coordenador.

Em ambos, confira que somente o coordenador delegou, nenhum agente editou arquivos ou iniciou o harness e todos respeitaram branch/status e o limite de concorrência. Na implementação posterior, confira separadamente `dev` → `qa` e, se complexa, a revisão final do Tech Lead. Registre como pendente qualquer verificação que dependa de autorização do harness, ferramentas de subagentes ou descoberta dos papéis.

O relatório deve relacionar critério, aprovado/reprovado/pendente, evidência, comando, resultado e limitação. Separe análise e carregamento de agentes de teste unitário, integração HTTP, confirmação visual e E2E completo. Falta de navegador é limitação; os cenários de análise não comprovam navegação, funcionamento da aplicação ou produção.
