import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GET, POST } from '@/app/api/jobs/[id]/notifications/route'
import { authorizeApiAccountType } from '@/lib/auth/require-api-account-type'

vi.mock('@/lib/auth/require-api-account-type', () => ({ authorizeApiAccountType: vi.fn() }))
const auth = vi.mocked(authorizeApiAccountType)
const context = { params: Promise.resolve({ id: 'job-test' }) }
const body = { candidateId: 'candidate-test', subject: 'Atualização da vaga', text: 'Mensagem de teste' }
const request = (input: unknown = body) => new Request('http://localhost/api/jobs/job-test/notifications', { method: 'POST', body: JSON.stringify(input) })

describe('candidate notification BFF', () => {
  beforeEach(() => { auth.mockResolvedValue({ ok: true, accessToken: 'synthetic-company-token' }) })
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs() })
  it('limits recipient lookup to the selected cycle', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ data: { items: [] } })); vi.stubGlobal('fetch', fetchMock)
    expect((await GET(new Request('http://localhost/notifications?ciclo=2'), context)).status).toBe(200)
    const url = new URL(fetchMock.mock.calls[0][0]); expect(url.searchParams.get('scope')).toBe('cycle'); expect(url.searchParams.get('ciclo')).toBe('2')
  })
  it('lists recipients without exposing addresses', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ data: { items: [{ id: 'c1', nome: 'Teste', contato: 'synthetic@example.com' }] } })))
    expect(await (await GET(new Request('http://localhost'), context)).json()).toEqual({ data: [{ id: 'c1', name: 'Teste', hasEmail: true }] })
  })
  it('forwards a single candidate and user JWT to the authorized backend, without service token', async () => {
    vi.stubEnv('EMAIL_SERVICE_TOKEN', '')
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ data: { status: 'accepted' } }, { status: 202 })); vi.stubGlobal('fetch', fetchMock)
    expect((await (await POST(request(), context)).json()).data.status).toBe('accepted')
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toContain('/jobs/job-test/notifications')
    expect(options.headers.Authorization).toBe('Bearer synthetic-company-token')
    expect(JSON.parse(options.body)).toEqual({ ...body, ciclo: 1 })
  })
  it.each([400,401,403,404,409,503])('preserves backend refusal %s without retries', async status => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ message: 'Indisponível' }, { status })); vi.stubGlobal('fetch', fetchMock)
    expect((await POST(request(), context)).status).toBe(status); expect(fetchMock).toHaveBeenCalledTimes(1)
  })
  it('forwards the daily quota refusal with its message and Retry-After, without retries', async () => {
    const message = 'Limite diário de e-mails atingido. Tente novamente amanhã.'
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ message }, { status: 429, headers: { 'Retry-After': '3600' } })); vi.stubGlobal('fetch', fetchMock)
    const result = await POST(request(), context)
    expect(result.status).toBe(429)
    expect(await result.json()).toEqual({ message })
    expect(result.headers.get('Retry-After')).toBe('3600')
    expect(result.headers.get('Cache-Control')).toBe('private, no-store')
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
  it('uses a default quota message when the backend 429 has no body or Retry-After', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 429 })))
    const result = await POST(request(), context)
    expect(result.status).toBe(429)
    expect((await result.json()).message).toContain('Limite diário')
    expect(result.headers.get('Retry-After')).toBeNull()
  })
  it.each([{ ...body, to: 'forged@example.com' }, { ...body, subject: 'bad\nheader' }, { ...body, text: '' }, { ...body, candidateId: null }])('rejects forged/invalid messages', async input => {
    const fetchMock = vi.fn(); vi.stubGlobal('fetch', fetchMock)
    expect((await POST(request(input), context)).status).toBe(400); expect(fetchMock).not.toHaveBeenCalled()
  })
  it('requires company session before any lookup or send', async () => {
    auth.mockResolvedValue({ ok: false, response: Response.json({}, { status: 403 }) as never }); const fetchMock = vi.fn(); vi.stubGlobal('fetch', fetchMock)
    expect((await POST(request(), context)).status).toBe(403); expect((await GET(new Request('http://localhost'), context)).status).toBe(403); expect(fetchMock).not.toHaveBeenCalled()
  })
  it.each([502,504])('reports uncertain acceptance for %s without retries', async status => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('', { status })); vi.stubGlobal('fetch', fetchMock)
    expect((await (await POST(request(), context)).json()).data.status).toBe('unknown'); expect(fetchMock).toHaveBeenCalledTimes(1)
  })
  it('reports a transport failure as uncertain', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('timeout')))
    expect((await (await POST(request(), context)).json()).data.status).toBe('unknown')
  })
  it('preserves skipped candidates', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ data: { status: 'skipped', message: 'Sem e-mail' } })))
    expect((await (await POST(request(), context)).json()).data.status).toBe('skipped')
  })
})
