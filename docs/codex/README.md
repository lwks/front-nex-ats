# Equipe de agentes do workspace ATS

As regras comuns do Codex e do Claude Code ficam em [AGENTS.parent.md](../AGENTS.parent.md), instalado como `AGENTS.md` na pasta pai. Leia esse guia para o fluxo de aprovação e as responsabilidades de cada papel.

## Instalação

Abra a pasta pai dos dois repositórios depois de instalar os arquivos a seguir. Como essa pasta fica fora do Git dos projetos, as fontes de distribuição ficam neste repositório.

| Cliente | Fonte em `front-nex-ats/docs/` | Destino na pasta pai |
| --- | --- | --- |
| Ambos | `AGENTS.parent.md` | `AGENTS.md` |
| Codex | `codex/config.toml` | `.codex/config.toml` |
| Codex | `codex/agents/{pm,tech_lead,dev,qa}.toml` | `.codex/agents/{pm,tech_lead,dev,qa}.toml` |
| Claude Code | `claude/CLAUDE.md` | `CLAUDE.md` |
| Claude Code | `claude/settings.json` | `.claude/settings.json` |
| Claude Code | `claude/agents/{pm,tech_lead,dev,qa}.md` | `.claude/agents/{pm,tech_lead,dev,qa}.md` |
| Claude Code | `claude/skills/to-tickets/{SKILL.md,LICENSE}` | `.claude/skills/to-tickets/{SKILL.md,LICENSE}` |

O bloco PowerShell abaixo instala os dois clientes. Arquivos iguais são reaproveitados. Se houver diferenças, compare os arquivos indicados e mescle suas opções antes de instalar. Em Linux/macOS, use os mesmos destinos da tabela. Transfira apenas as fontes listadas e preserve configurações pessoais, sessões, logs e credenciais.

```powershell
$workspaceRoot = (Get-Location).Path
$sourceRoot = Join-Path $workspaceRoot 'front-nex-ats/docs'
$copies = [ordered]@{
    'AGENTS.parent.md' = 'AGENTS.md'
    'codex/config.toml' = '.codex/config.toml'
    'claude/CLAUDE.md' = 'CLAUDE.md'
    'claude/settings.json' = '.claude/settings.json'
    'claude/skills/to-tickets/SKILL.md' = '.claude/skills/to-tickets/SKILL.md'
    'claude/skills/to-tickets/LICENSE' = '.claude/skills/to-tickets/LICENSE'
}
foreach ($role in 'pm', 'tech_lead', 'dev', 'qa') {
    $copies["codex/agents/$role.toml"] = ".codex/agents/$role.toml"
    $copies["claude/agents/$role.md"] = ".claude/agents/$role.md"
}

foreach ($entry in $copies.GetEnumerator()) {
    $source = Join-Path $sourceRoot $entry.Key
    $target = Join-Path $workspaceRoot $entry.Value
    if (!(Test-Path -LiteralPath $source -PathType Leaf)) {
        throw "Fonte ausente em $source"
    }
    if ((Test-Path -LiteralPath $target) -and
        (!(Test-Path -LiteralPath $target -PathType Leaf) -or
        (Get-FileHash -LiteralPath $source).Hash -ne (Get-FileHash -LiteralPath $target).Hash)) {
        throw "Compare $source e $target antes de atualizar"
    }
}

foreach ($entry in $copies.GetEnumerator()) {
    $target = Join-Path $workspaceRoot $entry.Value
    if (!(Test-Path -LiteralPath $target -PathType Leaf)) {
        New-Item -ItemType Directory -Force -Path (Split-Path -Parent $target) | Out-Null
        Copy-Item -LiteralPath (Join-Path $sourceRoot $entry.Key) -Destination $target
    }
}
```

### Codex

`.codex/config.toml` habilita subagentes e limita a três os abertos simultaneamente, além do coordenador. O coordenador escolhe seu modelo e esforço na sessão. Dev usa GPT-6.2 Sol e QA usa GPT-6 Luna, ambos com esforço médio. PM e Tech Lead herdam as configurações da sessão. [Configuração oficial de subagentes](https://learn.chatgpt.com/docs/agent-configuration/subagents)

### Claude Code

Use Claude Code v2.1.349 ou posterior para aplicar o limite `CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS=3` de `.claude/settings.json`. Em versões anteriores, siga o teto de três pelo guia compartilhado. `CLAUDE.md` carrega as regras por `@AGENTS.md`. Os quatro papéis usam `model: inherit`, herdando o modelo Claude escolhido para a tarefa principal. A coordenação usa os subagentes nativos da sessão. [Configuração oficial de subagentes](https://code.claude.com/docs/en/sub-agents)

A skill `to-tickets` é acionada pelo coordenador nas tarefas complexas, no front, na API ou em ambos. Ela inclui os tickets no plano e, após a aprovação, mantém um único `TICKETS-<feature>.md` na pasta pai, fora dos repositórios. O coordenador distribui os tickets aos papéis e, ao final da entrega e com a confirmação do usuário, move o arquivo para `tickets-concluidos/` na pasta pai, como histórico. No Codex, o guia compartilhado aponta para o mesmo `SKILL.md`. [Configuração oficial de skills](https://code.claude.com/docs/en/skills)

## Verificar em uma nova sessão

1. Abra a pasta pai e siga o fluxo normal de confiança do cliente. Confira as fontes e os arquivos instalados.
2. No Codex, abra a nova sessão e verifique a descoberta de `pm`, `tech_lead`, `dev` e `qa` pelas ferramentas de agentes. Inspecione as delegações com `/subagents`.
3. No Claude Code, use `/agents` para verificar os quatro papéis de projeto e `/context all` para verificar as instruções carregadas. Em versões com suporte, `claude plugin validate .claude/agents` confere o formato dos arquivos.
4. Em cada cliente, peça “Planeje um ajuste de texto no guia do front. Use PM e Tech Lead em sequência e devolva um plano breve”. Confira duas delegações reais em ordem, a ausência de edições e o respeito à branch. Para observar o fluxo complexo, peça um plano de integração front/API e confira critérios, impactos, verificações e a lista de tickets da skill `to-tickets`. Esses exercícios usam somente análise e não gravam o arquivo de tickets.

Descoberta de papéis, execução de subagentes, integração HTTP e E2E são verificações distintas. Registre as evidências disponíveis e as pendências.

## Usar os slots em tarefas independentes

Depois de fechar o contrato, abra as duas delegações de edição juntas. Use o terceiro slot quando houver um resultado independente a produzir. O QA que valida a entrega integrada começa após receber as duas alterações.

Exemplo copiável para um ajuste em que os arquivos pertençam às áreas indicadas. Substitua as pastas do exemplo pelos arquivos realmente autorizados e anexe o resumo do contrato aprovado.

```text
Use até três subagentes para este ajuste no fluxo de vagas.
1. Dev front: implemente o contrato aprovado. Edite apenas os arquivos autorizados
   em front-nex-ats/app/jobs/ e devolva alterações e verificações do front.
2. Dev API: implemente o mesmo contrato. Edite apenas os arquivos autorizados
   em lambda-api-next/src/routes/ e devolva alterações e verificações da API.
3. Se houver uma lacuna de evidência, use o terceiro slot para um parecer do Tech Lead
   sobre compatibilidade com dados antigos, somente leitura e em arquivos separados.
   O parecer deve ser independente da implementação em andamento.
Inicie os dois Devs juntos. Aguarde as entregas e então chame o QA para validar
a integração. Siga com a revisão final do Tech Lead se a tarefa for complexa.
Autorização de harness: ausente. Devolva evidências curtas e pendências.
```

No Codex, quando o resumo for suficiente, delegue com `fork_turns="none"` se a interface oferecer essa opção. No Claude Code, use o subagente pelo nome para ele receber o handoff em sua própria janela de contexto. Em ambos, peça trechos relevantes de log e resultados curtos. Reutilize o subagente na revalidação e encerre a delegação quando a etapa terminar para liberar seu slot.

### Modelo de passagem de trabalho

```text
Papel e objetivo
Critérios de aceite
Repositórios e arquivos permitidos para leitura ou edição
Dependências e resultados disponíveis
Dúvidas pendentes e respostas humanas recebidas
Comandos e alcances autorizados, ou autorização ausente
Entrega esperada com resultados, evidências e pendências
```

Para validações que exigem processo local, siga o guia de autorização do workspace e consulte os guias do [front](../LOCAL_HARNESS.md) e da [API](../../../lambda-api-next/docs/LOCAL_HARNESS.md). O limite de agentes controla quantas delegações estão ativas. O número de workers do Playwright controla quantos testes a suíte pode executar em paralelo.
