import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GET } from '@/app/api/bi/[...path]/route'
import { requireBiPage } from '@/lib/bi-server'
import { authPagePath, destinationAfterSignIn } from '@/lib/auth/supabase'
import { NextRequest } from 'next/server'
import { proxy } from '@/proxy'

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(), getClaims: vi.fn(), fetch: vi.fn(),
  redirect: vi.fn((path: string) => { throw new Error(path) }),
}))

vi.mock('@/lib/auth/supabase-server', () => ({
  createSupabaseServerClient: async () => ({
    auth: { getSession: mocks.getSession, getClaims: mocks.getClaims },
  }),
}))
vi.mock('next/navigation', () => ({ redirect: mocks.redirect }))

const get = (path: string[], query = '') => GET(
  new Request('http://localhost/api/bi/' + path.join('/') + query, {
    headers: { Authorization: 'Bearer untrusted-incoming-token' },
  }),
  { params: Promise.resolve({ path }) },
)

beforeEach(() => {
  vi.resetAllMocks()
  mocks.redirect.mockImplementation((path: string) => { throw new Error(path) })
  vi.stubEnv('NEXT_PUBLIC_API_BASE_URL', 'https://api.example.test/api')
  vi.stubEnv('HARNESS_MODE', '')
  vi.stubGlobal('fetch', mocks.fetch)
  mocks.getSession.mockResolvedValue({ data: { session: { access_token: 'verified-cookie-token' } }, error: null })
  mocks.getClaims.mockResolvedValue({ data: { claims: { sub: 'subject' } }, error: null })
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('BI server proxy', () => {
  it('preserves repeated filters and sends only the validated session token', async () => {
    mocks.fetch.mockResolvedValue(Response.json({ data: { items: [] } }))
    const response = await get(['candidates'], '?hardSkill=A%2BB&hardSkill=C&page=2')
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    const [destination, options] = mocks.fetch.mock.calls[0]
    expect(destination.href).toBe('https://api.example.test/api/bi/candidates?hardSkill=A%2BB&hardSkill=C&page=2')
    expect(options).toMatchObject({
      headers: { Authorization: 'Bearer verified-cookie-token' }, cache: 'no-store', redirect: 'manual',
    })
    expect(mocks.getClaims).toHaveBeenCalledWith('verified-cookie-token')
  })

  it('streams the CSV with download headers', async () => {
    mocks.fetch.mockResolvedValue(new Response('etapa,total\nNovo,3', {
      headers: { 'Content-Disposition': 'attachment; filename="bi.csv"' },
    }))
    const response = await get(['export.csv'])
    expect(response.headers.get('content-disposition')).toBe('attachment; filename="bi.csv"')
    expect(response.headers.get('content-type')).toContain('text/csv')
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(await response.text()).toBe('etapa,total\nNovo,3')
  })

  it('denies malformed routes and refuses to fall back to a published API', async () => {
    expect((await get(['candidates', '../access'])).status).toBe(400)
    expect((await get(['arbitrary'])).status).toBe(404)
    vi.stubEnv('NEXT_PUBLIC_API_BASE_URL', '')
    expect((await get(['report'])).status).toBe(503)
    expect(mocks.fetch).not.toHaveBeenCalled()
  })

  it('distinguishes missing sessions, forbidden access, and network failures', async () => {
    mocks.getSession.mockResolvedValueOnce({ data: { session: null }, error: null })
    expect((await get(['access'])).status).toBe(401)
    mocks.fetch.mockResolvedValueOnce(Response.json({ message: 'private upstream error' }, { status: 403 }))
    const forbidden = await get(['access'])
    expect(forbidden.status).toBe(403)
    expect(forbidden.headers.get('cache-control')).toBe('private, no-store')
    expect(await forbidden.text()).not.toContain('private upstream error')
    mocks.fetch.mockRejectedValueOnce(new Error('connection refused'))
    const outage = await get(['access'])
    expect(outage.status).toBe(503)
    expect(outage.headers.get('cache-control')).toBe('private, no-store')
  })

  it('sends a direct candidate page visit back to its original route after login', async () => {
    mocks.getSession.mockResolvedValueOnce({ data: { session: null }, error: null })
    await expect(requireBiPage('/bi/candidatos')).rejects.toThrow('/?mode=login&next=%2Fbi%2Fcandidatos')
  })

  it('sets the BI layout destination from the request path, ignoring a caller header', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '')
    const request = new NextRequest('http://localhost/bi/candidatos', {
      headers: { 'x-ats-bi-path': '/bi' },
    })
    const response = await proxy(request)
    expect(response.headers.get('x-middleware-request-x-ats-bi-path')).toBe('/bi/candidatos')
  })
})

describe('BI authentication return destinations', () => {
  it('allows only exact BI paths across account types', () => {
    for (const type of ['COMPANY', 'CANDIDATE'] as const) {
      expect(destinationAfterSignIn(type, '/bi')).toBe('/bi')
      expect(destinationAfterSignIn(type, '/bi/candidatos')).toBe('/bi/candidatos')
      expect(destinationAfterSignIn(type, '//example.test/bi')).not.toBe('/bi')
    }
    expect(authPagePath('complete', '/bi/candidatos')).toBe('/?mode=complete&next=%2Fbi%2Fcandidatos')
    expect(authPagePath('login', '/bi?next=https://example.test')).toBe('/?mode=login')
    expect(destinationAfterSignIn('CANDIDATE', '/candidaturas?vagaGuid=123')).toBe('/candidaturas?vagaGuid=123')
    expect(destinationAfterSignIn('COMPANY', '/candidaturas?vagaGuid=123')).toBe('/empresa/candidaturas')
  })
})
