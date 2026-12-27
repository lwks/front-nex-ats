import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import McpEmpresasPrivacyPage, { metadata } from '@/app/mcp/empresas/privacidade/page'

const html = () => renderToStaticMarkup(<McpEmpresasPrivacyPage />)

describe('ClusterJobs Empresas privacy page', () => {
  it('identifies the controller, the operator and the contact', () => {
    const page = html()

    expect(metadata.title).toBe('ClusterJobs Empresas | Privacidade')
    expect(page).toContain('Privacidade do ClusterJobs Empresas')
    expect(page).toContain('é a controladora')
    expect(page).toContain('O ClusterJobs atua como operador')
    expect(page).toContain('href="mailto:contato@clusterjobs.com.br"')
  })

  it('describes read-only, restricted access and the three tools with their fields', () => {
    const page = html()

    expect(page).toContain('O conector é somente leitura.')
    expect(page).toContain('O acesso é restrito a contas de empresa cadastradas no ClusterJobs.')
    expect(page).toContain('<strong>listar_minhas_vagas</strong>')
    expect(page).toContain('<strong>resumo_pipeline</strong>')
    expect(page).toContain('por etapa de uma vaga, sem dados pessoais')
    expect(page).toContain('<strong>candidatos_da_vaga</strong>')
    for (const field of ['id da candidatura', 'nome', 'etapa', 'e-mail', 'telefone', 'cidade/UF',
      'senioridade', 'pretensão salarial', 'mensagem à empresa']) {
      expect(page).toContain(field)
    }
  })

  it('limits the three tools to the current cycle, or the last one in a closed job', () => {
    expect(html()).toContain(
      'As três ferramentas consideram apenas o ciclo atual de cada vaga ou, em vaga encerrada, o último ciclo:',
    )
    expect(html()).toContain(
      'o número de candidaturas em listar_minhas_vagas, para as contagens de resumo_pipeline e para a lista de candidatos_da_vaga',
    )
  })

  it('lists the data that is never sent', () => {
    expect(html()).toContain(
      'Nunca são enviados CPF ou outro documento, data de nascimento, endereço, salário atual, anotações internas nem currículo.',
    )
  })

  it('covers the AI app terms, log retention, processing location and revocation', () => {
    const page = html()

    expect(page).toContain('passam a ser tratados também por esse aplicativo, sob os termos e as políticas dele')
    expect(page).toContain('Os logs técnicos são guardados por 30 dias e não registram dados de candidatos.')
    expect(page).toContain('us-east-1')
    expect(page).toContain('Supabase')
    expect(page).toContain('Revogar o acesso')
    expect(page).toContain('desconectar o ClusterJobs Empresas nas configurações do aplicativo de IA')
  })

  it('does not publish internal draft notes nor link to the Vagas connector', () => {
    const page = html()

    expect(page).not.toMatch(/rascunho|pendências|confirmar/i)
    expect(page).not.toContain('href="/mcp"')
    expect(page).not.toContain('ClusterJobs Vagas')
  })
})
