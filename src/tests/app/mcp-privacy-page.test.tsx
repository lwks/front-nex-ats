import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import McpPage from '@/app/mcp/page'
import McpPrivacyPage, { metadata } from '@/app/mcp/privacidade/page'

describe('ClusterJobs Vagas privacy page', () => {
  it('shows the responsible person, contact, retention and processing location', () => {
    const html = renderToStaticMarkup(<McpPrivacyPage />)

    expect(metadata.title).toBe('ClusterJobs Vagas | Privacidade')
    expect(html).toContain('Lucas Raposo de Andrade')
    expect(html).toContain('href="mailto:contato@clusterjobs.com.br"')
    expect(html).toContain('Os logs são guardados por 30 dias.')
    expect(html).toContain('us-east-1')
    expect(html).toContain('href="/mcp"')
  })

  it('does not publish internal draft notes', () => {
    const html = renderToStaticMarkup(<McpPrivacyPage />)

    expect(html).not.toMatch(/rascunho|pendências|confirmar/i)
  })

  it('is linked from the public MCP documentation', () => {
    expect(renderToStaticMarkup(<McpPage />)).toContain('href="/mcp/privacidade"')
  })
})
