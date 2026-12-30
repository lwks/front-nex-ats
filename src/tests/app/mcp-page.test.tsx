import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import McpPage, { metadata } from '@/app/mcp/page'

const html = () => renderToStaticMarkup(<McpPage />)

describe('ClusterJobs Vagas documentation page', () => {
  it('identifies the connector as read-only and mentions Claude and Codex', () => {
    const page = html()

    expect(metadata.title).toBe('ClusterJobs Vagas | Como conectar e buscar vagas')
    expect(metadata.description).toContain('no Claude ou no Codex')
    expect(page).toContain('>ClusterJobs Vagas</h1>')
    expect(page).toContain('A consulta é somente leitura')
    expect(page).toContain('Uma conta no ClusterJobs. Qualquer conta consegue conectar e buscar vagas.')
  })

  it('shows the sections in the documented order', () => {
    const page = html()
    const headings = [...page.matchAll(/<h2 id="([^"]+)"[^>]*>([^<]+)<\/h2>/g)].map(([, id, text]) => [id, text])

    expect(headings).toEqual([
      ['requisitos', 'O que você precisa'],
      ['conectar', 'Como conectar'],
      ['ferramentas', 'O que dá para consultar'],
      ['exemplos', 'Exemplos de perguntas'],
      ['limites', 'Limites'],
      ['candidatura', 'Como se candidatar'],
      ['suporte', 'Suporte'],
    ])
    expect(page.indexOf('A consulta é somente leitura')).toBeLessThan(page.indexOf('id="requisitos"'))
  })

  it('offers the directory first and the server address below the manual steps', () => {
    const page = html()

    expect(page).toContain(
      'Se o ClusterJobs Vagas aparecer no diretório de conectores do seu aplicativo, conecte por lá',
    )
    expect(page).toContain('não é preciso informar endereço nem cliente OAuth')
    expect(page).toContain('Se não aparecer, abra a configuração de conectores ou servidores MCP e use o endereço abaixo.')
    expect(page).toContain('Sem um cliente OAuth registrado, a conexão não é concluída.')
    expect(page).toContain('Entre com sua conta no site oficial do ClusterJobs.')
    expect(page).toContain('Revise e confirme as autorizações')
    expect(page).toContain('Volte ao Claude ou ao Codex')

    const address = '>https://qqkukhkx3ee4of2muxjlb7f3l40qeari.lambda-url.us-east-1.on.aws/mcp</code>'
    expect(page).toContain(address)
    expect(page.indexOf('</ol>')).toBeLessThan(page.indexOf(address))
  })

  it('describes the search tool, its filters and the three example questions', () => {
    const page = html()

    for (const name of ['buscar_vagas', 'palavra_chave', 'cidade', 'uf', 'modalidade']) {
      expect(page).toContain(`<strong>${name}</strong>`)
    }
    expect(page).toContain('Cada vaga traz o título e o link oficial para a candidatura.')
    expect(page).toContain('Empresa, cidade, UF e modalidade aparecem quando estão cadastradas na vaga.')
    for (const example of [
      'Busque vagas de Analista de Dados em São Paulo, SP, com modalidade presencial.',
      'Liste as vagas abertas com modalidade remoto.',
      'Mostre a próxima página com os mesmos filtros.',
    ]) {
      expect(page).toContain(`>${example}</blockquote>`)
    }
  })

  it('states the pagination, modality and data limits', () => {
    const page = html()

    expect(page).toContain('Cada resposta traz até 10 vagas.')
    expect(page).toContain('Uma página pode vir vazia mesmo com mais resultados disponíveis')
    expect(page).toContain('próxima página mantendo os mesmos filtros')
    expect(page).toContain('Na modalidade, use uma destas palavras: remoto, híbrido ou presencial.')
    expect(page).toContain('A resposta não traz descrição, salário nem data da vaga.')
    expect(page).toContain('A conexão não dá acesso a currículos, perfis privados nem candidaturas.')
  })

  it('explains how to apply through the official job link', () => {
    const page = html()

    expect(page).toContain('Abra o link oficial da vaga mostrado na resposta.')
    expect(page).toContain('Entre com uma conta de candidato.')
    expect(page).toContain('depois do login, você volta para a mesma vaga')
    expect(page).toContain('Contas de empresa não se candidatam.')
    expect(page).toContain('Preencha seus dados e a pretensão salarial e aceite o compartilhamento dos dados com a empresa.')
    expect(page).toContain('Quando o site solicitar, aceite também os termos de privacidade.')
    expect(page).toContain('anexe um currículo PDF, DOC ou DOCX de até 5 MB ou use o do perfil salvo')
    expect(page).toContain('Também é possível enviar sem currículo.')
    expect(page).toContain('Se a vaga tiver sido encerrada ou você já tiver se candidatado, o site avisa.')
  })

  it('links to support and to its own privacy policy', () => {
    const page = html()

    expect(page).toContain('href="mailto:contato@clusterjobs.com.br"')
    expect(page).toContain('href="/mcp/privacidade"')
  })

  it('does not suggest invalid modality values, client IDs nor the company connector', () => {
    const page = `${html()} ${metadata.title} ${metadata.description}`

    expect(page).not.toMatch(/híbrida|remota/i)
    expect(page).not.toContain('ClusterJobs Empresas')
    expect(page).not.toMatch(/[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}/i)
  })
})
