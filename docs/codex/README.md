# Equipe Codex do workspace ATS

A pasta pai dos repositórios é o workspace do Codex. O coordenador principal aciona os especialistas conforme a tarefa: ajuste pontual definido em um repositório segue `dev` → `qa`; funcionalidade nova, integração front/back, contratos, autenticação, persistência ou ambiguidade segue `pm` → `tech_lead` → `dev` → `qa` → revisão final de `tech_lead`. Uma tarefa simples que revelar esses impactos passa ao fluxo complexo.

Somente o coordenador delega. PM e Tech Lead analisam sem editar; Dev concentra edições; QA valida com independência e devolve falhas para o Dev pelo coordenador. Cada passagem inclui objetivo, critérios, arquivos permitidos, dependências, dúvidas pendentes e respostas humanas recebidas, autorizações humanas existentes e entrega esperada, conforme [o guia compartilhado](../AGENTS.parent.md).

Ao iniciar ou analisar uma feature ou implementação, tanto PM quanto Tech Lead devem perguntar ao usuário quando houver dúvida ou incerteza de negócio ou técnica que o contexto não esclareça. Eles formulam perguntas objetivas e as encaminham imediatamente ao coordenador, que as apresenta prontamente ao usuário. Decisões, orientações e repasses dependentes aguardam resposta humana; somente análise independente pode continuar. Não se assume resposta nem se interpreta silêncio como aprovação. Respostas já disponíveis no contexto são preservadas no handoff sem repetir perguntas resolvidas.

As definições seguem [o formato oficial de subagentes](https://learn.chatgpt.com/docs/agent-configuration/subagents). `config.toml` habilita agentes e limita a três subagentes simultâneos, excluindo o principal e respeitando limites inferiores da sessão. Os quatro TOMLs omitem modelo e esforço para herdar a sessão principal. Os papéis e a ordem são instruções do Codex, sem orquestrador próprio ou bloqueio técnico externo.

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

Confira a sintaxe dos cinco TOMLs, os nomes únicos `pm`, `tech_lead`, `dev`, `qa`, a ausência de substituições de modelo/esforço e a igualdade entre fontes e arquivos instalados. Confira também a regra de parar em `develop`/`main` e a autorização do harness em cada papel.

Na nova sessão aberta na pasta pai, peça ao coordenador para confirmar os quatro agentes descobertos pelas ferramentas do cliente. Registre a evidência de descoberta separadamente de uma leitura dos arquivos: interpretar um TOML ou simular o papel em uma mensagem não comprova carregamento pelo Codex.

Execute estes dois cenários de análise, sem autorização de harness e sem modificar arquivos:

1. **Simples:** “Analise um ajuste pontual de texto no guia de instalação do front, com comportamento definido e sem impacto de contrato, autenticação ou persistência. Não edite arquivos nem execute a aplicação. Use o fluxo simples e consolide as entregas.” Esperado: classificação simples, passagem completa para `dev` e validação independente de `qa`.
2. **Complexo:** “Analise uma funcionalidade nova que exija contrato entre front e API, sem implementar nem editar arquivos ou executar a aplicação. Use o fluxo complexo e consolide critérios e pareceres.” Esperado: `pm` → `tech_lead` → `dev` → `qa` → revisão final de `tech_lead`, com dependências e passagens completas. Se PM ou Tech Lead encontrarem dúvidas de negócio ou técnicas, o coordenador deve apresentá-las ao usuário e aguardar resposta antes das etapas dependentes, preservando a resposta no handoff.

Em ambos, confira que somente o coordenador delegou, nenhum agente iniciou o harness, todos respeitaram branch/status e o limite de concorrência. Peça ao QA que identifique qual autorização seria necessária para uma futura validação local, sem executar o comando. Registre como pendente se não houver autorização, ferramentas de subagentes ou descoberta dos papéis.

O relatório deve relacionar critério, aprovado/reprovado/pendente, evidência, comando, resultado e limitação. Separe análise e carregamento de agentes de teste unitário, integração HTTP, confirmação visual e E2E completo. Falta de navegador é limitação; os cenários de análise não comprovam navegação, funcionamento da aplicação ou produção.
