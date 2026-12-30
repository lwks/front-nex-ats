import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import McpPage, { metadata } from '@/app/mcp/page'

const html = () => renderToStaticMarkup(<McpPage />)

describe('ClusterJobs Vagas documentation page', () => {
  it('presents search and chat applications, mentions Claude and Codex and drops the read-only claim', () => {
    const page = html()

    expect(metadata.title).toBe('ClusterJobs Vagas | Como conectar e buscar vagas')
    expect(metadata.description).toContain('no Claude ou no Codex')
    expect(metadata.description).toContain('envie candidaturas')
    expect(page).toContain('>ClusterJobs Vagas</h1>')
    expect(page).toContain('Com uma conta de candidato, você também pode se candidatar pelo próprio chat')
    expect(page).toContain('Cada candidatura só é enviada depois que você vê o resumo e responde &quot;sim&quot;')
    expect(`${page} ${metadata.description}`).not.toMatch(/somente leitura|não envia candidaturas/)
  })

  it('lists the requirements to search and to apply through the assistant', () => {
    const page = html()

    expect(page).toContain('Uma conta no ClusterJobs. Qualquer conta consegue conectar e buscar vagas.')
    expect(page).toContain('Para se candidatar pelo assistente, uma conta de candidato com o perfil e o currículo salvos em')
    expect(page).toContain('href="/meu-perfil"')
    expect(page).toContain('e o termo de privacidade em dia.')
  })

  it('shows the sections in the documented order', () => {
    const page = html()
    const headings = [...page.matchAll(/<h2 id="([^"]+)"[^>]*>([^<]+)<\/h2>/g)].map(([, id, text]) => [id, text])

    expect(headings).toEqual([
      ['requisitos', 'O que você precisa'],
      ['conectar', 'Como conectar'],
      ['ferramentas', 'O que dá para consultar'],
      ['exemplos', 'Exemplos de perguntas'],
      ['candidatura-assistente', 'Como se candidatar pelo assistente'],
      ['limites', 'Limites'],
      ['candidatura', 'Como se candidatar pelo site'],
      ['suporte', 'Suporte'],
    ])
    expect(page.indexOf('se candidatar pelo próprio chat')).toBeLessThan(page.indexOf('id="requisitos"'))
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
    expect(page).toContain('Revise e confirme as autorizações pedidas para o aplicativo.')
    expect(page).toContain('Contas de candidato também autorizam o envio de candidaturas.')
    expect(page).toContain('Volte ao Claude ou ao Codex')

    const address = '>https://qqkukhkx3ee4of2muxjlb7f3l40qeari.lambda-url.us-east-1.on.aws/mcp</code>'
    expect(page).toContain(address)
    expect(page.indexOf('</ol>')).toBeLessThan(page.indexOf(address))
  })

  it('describes the search tool, its filters and the example questions', () => {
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
      'Quero me candidatar à segunda vaga da lista.',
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
    expect(page).toContain('A busca não dá acesso a currículos nem a perfis privados.')
    expect(page).toContain('o resumo mostra o nome do arquivo do currículo, mas não traz seu nome, seu contato nem sua cidade.')
    expect(page).toContain('O nome do arquivo pode conter o seu nome.')
    expect(page).not.toContain('A conexão não dá acesso a currículos, perfis privados nem candidaturas.')
  })

  it('states the salary, daily and reconnection limits of applications through the assistant', () => {
    const page = html()
    const limits = page.slice(page.indexOf('id="limites"'), page.indexOf('id="candidatura"'))

    expect(limits).toContain('A pretensão salarial é obrigatória em cada candidatura pelo assistente.')
    expect(limits).toContain('Cada conta pode enviar até 5 candidaturas por dia pelo assistente, contadas pelo horário de Brasília.')
    expect(limits).toContain('Depois disso, continue pelo site.')
    expect(limits).toContain('desconecte e conecte de novo para conceder a nova permissão.')
  })

  it('explains how to apply through the assistant with a per-job confirmation', () => {
    const page = html()
    const section = page.slice(page.indexOf('id="candidatura-assistente"'), page.indexOf('id="limites"'))

    expect(section).toContain('Busque as vagas e diga ao assistente em qual delas quer se candidatar.')
    expect(section).toContain('Informe a pretensão salarial quando o assistente pedir.')
    expect(section).toContain('Ela é obrigatória em cada vaga e o ClusterJobs não sugere valores de pretensão.')
    expect(section).not.toContain('o assistente não sugere valores')
    expect(section).toContain('Se quiser, escreva também uma mensagem para a empresa.')
    expect(section).toContain('<strong>preparar_candidatura</strong>')
    expect(section).toContain('o nome do arquivo do currículo, a pretensão, a mensagem e as categorias de dados')
    expect(section).toContain('Responda &quot;sim&quot; no chat para enviar aquela candidatura.')
    expect(section).toContain('<strong>confirmar_candidatura</strong>')
    expect(section).toContain('Cada &quot;sim&quot; vale para uma única vaga')
    expect(section).toContain('o resumo vale por 10 minutos')
    expect(section).toContain('href="/minhas-candidaturas"')
    expect(section).toContain('o termo de privacidade estiver vencido, o assistente devolve o link do site')
    expect(section).toContain('Contas de empresa não se candidatam.')
    expect(section.indexOf('preparar_candidatura')).toBeLessThan(section.indexOf('confirmar_candidatura'))
    expect(section.indexOf('confirmar_candidatura')).toBeLessThan(section.indexOf('/minhas-candidaturas'))
  })

  it('keeps explaining how to apply through the official job link', () => {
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
