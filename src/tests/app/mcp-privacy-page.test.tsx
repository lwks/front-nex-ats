import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import McpPage from '@/app/mcp/page'
import McpPrivacyPage, { metadata } from '@/app/mcp/privacidade/page'

const render = () => renderToStaticMarkup(<McpPrivacyPage />)
const section = (html: string, id: string) => {
  const start = html.indexOf(`id="${id}"`)
  expect(start).toBeGreaterThan(-1)
  const end = html.indexOf('<section', start)
  return html.slice(start, end === -1 ? undefined : end)
}

describe('ClusterJobs Vagas privacy page', () => {
  it('shows the responsible person, contact, retention and processing location', () => {
    const html = render()

    expect(metadata.title).toBe('ClusterJobs Vagas | Privacidade')
    expect(metadata.description).toContain('enviar candidaturas')
    expect(html).toContain('Lucas Raposo de Andrade')
    expect(html).toContain('href="mailto:contato@clusterjobs.com.br"')
    expect(html).toContain('Os logs são guardados por 30 dias.')
    expect(html).toContain('us-east-1')
    expect(html).toContain('na consulta, na candidatura e na autorização são processados fora do Brasil')
    expect(html).toContain('href="/mcp"')
  })

  it('covers the application scope only for candidate accounts and the reconnection', () => {
    const scope = section(render(), 'escopo')

    expect(scope).toContain('<code>jobs:read</code>')
    expect(scope).toContain('Contas de candidato também podem autorizar o escopo de candidatura, <code>jobs:apply</code>')
    expect(scope).toContain('com o perfil e o currículo salvos no site do ClusterJobs')
    expect(scope).toContain('Contas de empresa recebem só o escopo de consulta.')
    expect(scope).toContain('precisa conectar de novo para receber o escopo de candidatura')
    expect(scope).not.toMatch(/somente leitura|fluxo separado/)
  })

  it('describes what the app sends, what it receives back and what logs keep', () => {
    const data = section(render(), 'dados')

    expect(data).toContain('o aplicativo envia a vaga escolhida, a pretensão salarial e, se você quiser, uma mensagem para a empresa')
    expect(data).toContain('devolve ao aplicativo só um resumo, sem seu nome, seu contato nem sua cidade')
    expect(data).toContain('Os logs não guardam a pretensão salarial nem a mensagem para a empresa.')
  })

  it('explains the per-job consent, the data categories, the recipient, the internal channel and the residual risk', () => {
    const html = render()
    const application = section(html, 'candidatura')

    expect(application).toContain('>Candidatura pelo assistente</h2>')
    expect(application).toContain('A candidatura só é enviada depois de um &quot;sim&quot; explícito no chat para aquela vaga.')
    expect(application).toContain('vale para uma única vaga, sem envio em lote')
    expect(application).toContain('A empresa responsável pela vaga recebe estes dados do seu perfil e do seu currículo:')
    const categories = [...application.matchAll(/<li>([^<]+)<\/li>/g)].map(([, text]) => text)
    expect(categories).toEqual([
      'Identificação e contato do perfil: nome, documento, data de nascimento, e-mail e celular',
      'Endereço e local de residência do perfil',
      'Situação profissional: empresa, setor, time, senioridade, experiência, salário e benefícios atuais',
      'Preferências: contratação, modelo de trabalho, senioridade, áreas, setores, indústrias e viagens',
      'Habilidades, idiomas, indicações e texto sobre você',
      'Currículo salvo no perfil',
      'Pretensão salarial e mensagem para a empresa informadas no chat',
    ])
    expect(application).toContain('O ClusterJobs registra internamente que a candidatura foi enviada pelo assistente.')
    expect(application).toContain('não é exibido na área da empresa')
    expect(application).toContain('pode conter instruções dirigidas ao assistente')
    expect(application).toContain('esse risco não pode ser eliminado por completo')

    const participants = section(html, 'participantes')
    expect(participants).toContain('<strong>Empresa responsável pela vaga</strong>: destinatária da candidatura')
    expect(participants).toMatch(/<strong>Supabase<\/strong>: autenticação da conta e armazenamento dos registros de autorização e do token de\s+preparo da candidatura\./)
    expect(participants).toMatch(/<strong>Amazon Web Services \(AWS\)<\/strong>: execução da API e do servidor MCP e armazenamento das\s+candidaturas e do contador diário\./)
  })

  it('states the preparation token lifetime and the daily counter without promising immediate deletion', () => {
    const retention = section(render(), 'retencao')

    expect(retention).toContain('token de preparo da candidatura: 600 segundos (10 minutos).')
    expect(retention).toContain('Ele guarda a pretensão e a mensagem informadas no chat e é removido depois.')
    expect(retention).toContain('a remoção pode não ser imediata')
    expect(retention).toContain('mantém um contador por conta e por data')
    expect(retention).not.toMatch(/imediatamente|apagado na hora/i)
    expect(retention.indexOf('a remoção pode não ser imediata')).toBeLessThan(retention.indexOf('contador'))
  })

  it('does not publish internal draft notes', () => {
    const html = render()

    expect(html).not.toMatch(/rascunho|pendências|confirmar/i)
  })

  it('is linked from the public MCP documentation', () => {
    expect(renderToStaticMarkup(<McpPage />)).toContain('href="/mcp/privacidade"')
  })
})
