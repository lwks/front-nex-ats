import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GET } from '@/app/api/candidates/[id]/cv-download/route'
import { authorizeApiAccountType } from '@/lib/auth/require-api-account-type'
vi.mock('@/lib/auth/require-api-account-type', () => ({ authorizeApiAccountType: vi.fn() }))
const auth = vi.mocked(authorizeApiAccountType)
const context = { params: Promise.resolve({ id: 'synthetic-candidate' }) }
const request = () => new Request('http://localhost/api/candidates/synthetic-candidate/cv-download?view=inline')
const expectProtected = (result: Response) => {
  expect(result.headers.get('X-Content-Type-Options')).toBe('nosniff')
  expect(result.headers.get('Content-Security-Policy')).toBe("frame-ancestors 'none'")
}
const signing = (filename = 'cv.pdf') => Response.json({ data: { filename, downloadUrl: 'https://example.s3.amazonaws.com/cv' } })
describe('CV PDF preview', () => {
  beforeEach(() => auth.mockResolvedValue({ ok: true, accessToken: 'synthetic-token' }))
  afterEach(() => vi.unstubAllGlobals())
  it('streams PDF inline without caching or exposing the signed URL', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(signing()).mockResolvedValueOnce(new Response('%PDF-synthetic', { headers: { 'Content-Type': 'application/pdf' } }))
    vi.stubGlobal('fetch', fetchMock)
    const result = await GET(request(), context)
    expect(result.status).toBe(200)
    expect(result.headers.get('Content-Disposition')).toBe('inline')
    expect(result.headers.get('Cache-Control')).toContain('no-store')
    expect(result.headers.get('Content-Security-Policy')).toBe("frame-ancestors 'none'")
    expect(result.headers.get('Content-Security-Policy')).not.toContain('object-src')
    expect(result.headers.get('X-Content-Type-Options')).toBe('nosniff')
    expect(await result.text()).toBe('%PDF-synthetic')
    expect(fetchMock.mock.calls[1][1]).not.toHaveProperty('headers')
  })
  it('rejects Word without fetching the file', async () => {
    const fetchMock = vi.fn().mockResolvedValue(signing('cv.docx'))
    vi.stubGlobal('fetch', fetchMock)
    const result = await GET(request(), context)
    expect(result.status).toBe(415)
    expectProtected(result)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
  it('preserves ownership denial from production API', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ message: 'Forbidden' }, { status: 403 })))
    const result = await GET(request(), context)
    expect(result.status).toBe(403)
    expectProtected(result)
  })
  it('protects the non-inline download JSON response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(signing()))
    const result = await GET(new Request('http://localhost/api/candidates/synthetic-candidate/cv-download'), context)
    expect(result.status).toBe(200)
    expect((await result.json()).data.filename).toBe('cv.pdf')
    expectProtected(result)
  })
  it.each([401, 403])('does not fetch without company authorization and protects the %s response', async status => {
    auth.mockResolvedValue({ ok: false, response: Response.json({}, { status }) as never })
    const fetchMock = vi.fn(); vi.stubGlobal('fetch', fetchMock)
    const result = await GET(request(), context)
    expect(result.status).toBe(status)
    expectProtected(result)
    expect(fetchMock).not.toHaveBeenCalled()
  })
  it('reports expired or unavailable file links', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(signing()).mockResolvedValueOnce(new Response('', { status: 403 })))
    const result = await GET(request(), context)
    expect(result.status).toBe(502)
    expectProtected(result)
  })
  it('rejects non PDF content despite a PDF filename', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(signing()).mockResolvedValueOnce(new Response('Word', { headers: { 'Content-Type': 'application/msword' } })))
    const result = await GET(request(), context)
    expect(result.status).toBe(415)
    expectProtected(result)
  })
  it('reports a network failure', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network')))
    const result = await GET(request(), context)
    expect(result.status).toBe(500)
    expectProtected(result)
  })
})
