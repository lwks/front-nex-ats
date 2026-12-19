import { afterEach, describe, expect, it, vi } from 'vitest'
import { biErrorMessage, fetchBiCandidates, fetchBiCsv, fetchBiReport } from '@/services/bi-service'

afterEach(() => vi.unstubAllGlobals())

describe('BI service', () => {
  it('sends repeated skills and preserves the page and abort signal', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ data: { items: [], total: 0 } }))
    vi.stubGlobal('fetch', fetchMock)
    const { signal } = new AbortController()
    await expect(fetchBiCandidates({ text: ' Ana ', city: 'São Paulo', hardSkill: ['SQL', 'Python'], softSkill: ['Comunicação'] }, 2, signal)).resolves.toEqual({ items: [], total: 0 })
    const [path, options] = fetchMock.mock.calls[0]
    const { pathname, searchParams } = new URL(path, 'https://bi.example.test')
    expect(pathname).toBe('/api/bi/candidates')
    expect(searchParams.getAll('hardSkill')).toEqual(['SQL', 'Python'])
    expect(searchParams.getAll('softSkill')).toEqual(['Comunicação'])
    expect(searchParams.get('text')).toBe('Ana')
    expect(searchParams.get('city')).toBe('São Paulo')
    expect(searchParams.get('page')).toBe('2')
    expect(options).toEqual({ signal, cache: 'no-store' })
  })

  it('exports the same encoded filters used by the dashboard', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(Response.json({ data: {} })).mockResolvedValueOnce(new Response('CSV'))
    vi.stubGlobal('fetch', fetchMock)
    const filters = { vacancy: 'vaga & nova', status: 'entrevista-rh' }
    await fetchBiReport(filters, new AbortController().signal)
    expect(await (await fetchBiCsv(filters)).text()).toBe('CSV')
    expect(fetchMock.mock.calls.map(([path]) => path)).toEqual([
      '/api/bi/report?vacancy=vaga+%26+nova&status=entrevista-rh',
      '/api/bi/export.csv?vacancy=vaga+%26+nova&status=entrevista-rh',
    ])
  })

  it.each([
    [401, 'Sua sessão expirou. Entre novamente para acessar o BI.'],
    [403, 'Acesso ao BI não permitido.'],
    [503, 'BI indisponível no momento. Tente novamente.'],
  ])('keeps the status %s and does not display upstream error bodies', async (status, message) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('private error details', { status })))
    const error = await fetchBiReport({ vacancy: '', status: '' }, new AbortController().signal).catch(reason => reason)
    expect(error).toMatchObject({ status })
    expect(biErrorMessage(error, 'Erro genérico')).toBe(message)
  })
})
