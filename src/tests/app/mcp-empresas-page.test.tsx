import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import McpEmpresasPage, { metadata } from '@/app/mcp/empresas/page'

const html = () => renderToStaticMarkup(<McpEmpresasPage />)

describe('ClusterJobs Empresas documentation page', () => {
  it('identifies the connector as read-only and restricted to company accounts', () => {
    const page = html()

    expect(metadata.title).toBe('ClusterJobs Empresas | Como conectar e consultar suas vagas')
    expect(page).toContain('>ClusterJobs Empresas</h1>')
    expect(page).toContain('A consulta é somente leitura')
    expect(page).toContain('Uma conta de empresa cadastrada no ClusterJobs. Contas de candidato não conseguem conectar.')
  })

  it('shows the server address, the registered client requirement and both authorizations', () => {
    const page = html()

    expect(page).toContain('>https://qqkukhkx3ee4of2muxjlb7f3l40qeari.lambda-url.us-east-1.on.aws/mcp-empresas</code>')
    expect(page).toContain('Sem um cliente OAuth registrado, a conexão não é concluída.')
    expect(page).toContain('Entre com a conta da empresa no site oficial do ClusterJobs.')
    expect(page).toContain('primeiro a do site ClusterJobs e depois a do conector ClusterJobs Empresas')
  })

  it('describes the three tools and the three example questions', () => {
    const page = html()

    for (const tool of ['listar_minhas_vagas', 'resumo_pipeline', 'candidatos_da_vaga']) {
      expect(page).toContain(`<strong>${tool}</strong>`)
    }
    for (const example of [
      'Quais vagas da minha empresa estão abertas e quantas candidaturas cada uma tem?',
      'Mostre o funil da vaga X por etapa.',
      'Liste os candidatos em Entrevista RH da vaga X com cidade e pretensão salarial.',
    ]) {
      expect(page).toContain(`>${example}</blockquote>`)
    }
  })

  it('states the cycle, role, pagination and data limits', () => {
    const page = html()

    expect(page).toContain('só o ciclo atual de cada vaga ou, em vaga encerrada, o último ciclo')
    expect(page).toContain('GESTOR vê todas as vagas da empresa e RECRUTADOR vê só as vagas dele')
    expect(page).toContain('Contas sem vínculo com uma empresa veem só as vagas que elas mesmas criaram.')
    expect(page).toContain('As listas trazem 25 itens por página, e você pode pedir até 50.')
    expect(page).toContain('próxima página mantendo os mesmos filtros')
    expect(page).toContain(
      'Nunca são enviados CPF ou outro documento, data de nascimento, endereço, salário atual, anotações internas nem currículo.',
    )
  })

  it('links to support and to its own privacy policy', () => {
    const page = html()

    expect(page).toContain('href="mailto:contato@clusterjobs.com.br"')
    expect(page).toContain('href="/mcp/empresas/privacidade"')
    expect(page).not.toContain('ClusterJobs Vagas')
  })

  it('explains the directory connection only as a conditional option', () => {
    const page = html()

    expect(page).toContain(
      'Se o ClusterJobs Empresas aparecer no diretório de conectores do seu aplicativo, conecte por lá',
    )
    expect(page).toContain('Se não aparecer, abra a configuração de conectores ou servidores MCP')
    expect(page.match(/diretório/gi)).toHaveLength(1)
  })

  it('does not publish client IDs nor name a specific AI app', () => {
    const page = html()

    expect(page).not.toMatch(/[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}/i)
    expect(page).not.toMatch(/Claude/i)
  })
})
