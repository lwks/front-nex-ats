import { afterEach, describe, expect, it, vi } from 'vitest'
import { getPathMatch } from 'next/dist/shared/lib/router/utils/path-match'
import nextConfig from '@/next.config.mjs'

type HeaderRule = { source: string; headers: Array<{ key: string; value: string }> }

async function rules() {
  return (await nextConfig.headers!()) as HeaderRule[]
}

// Same matcher options Next applies to custom header rules.
async function headersFor(pathname: string) {
  const matched = (await rules()).filter(rule => getPathMatch(rule.source, { strict: true, removeUnnamedParams: true })(pathname))
  return new Map(matched.flatMap(rule => rule.headers.map(header => [header.key, header.value] as const)))
}

describe('next.config security headers', () => {
  afterEach(() => { vi.unstubAllEnvs() })

  it('sends the six security headers with exact values on /oauth/consent', async () => {
    const headers = await headersFor('/oauth/consent')
    expect(headers.get('Content-Security-Policy')).toBe("frame-ancestors 'none'; base-uri 'self'; object-src 'none'")
    expect(headers.get('X-Frame-Options')).toBe('DENY')
    expect(headers.get('Strict-Transport-Security')).toBe('max-age=31536000')
    expect(headers.get('X-Content-Type-Options')).toBe('nosniff')
    expect(headers.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin')
    expect(headers.get('Permissions-Policy')).toBe('camera=(), microphone=(), geolocation=(), payment=(), usb=(), magnetometer=(), gyroscope=(), accelerometer=(), display-capture=()')
  })

  it.each(['/', '/empresa/candidaturas', '/api/jobs', '/api/jobs/job-1/notifications', '/api/candidates/me/cv-download', '/api/candidates/abc/cv-download/extra'])('covers %s', async pathname => {
    expect((await headersFor(pathname)).get('X-Frame-Options')).toBe('DENY')
  })

  it('leaves the inline CV PDF route out of the global rule', async () => {
    expect((await headersFor('/api/candidates/synthetic-candidate/cv-download')).size).toBe(0)
  })

  it('no longer announces wildcard CORS', async () => {
    const keys = (await rules()).flatMap(rule => rule.headers.map(header => header.key.toLowerCase()))
    expect(keys.some(key => key.startsWith('access-control-'))).toBe(false)
  })

  it('publishes the full CSP in report-only mode with Supabase and the CV bucket, without form-action or report endpoint', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://synthetic-project.supabase.co/')
    vi.stubEnv('NEXT_PUBLIC_API_BASE_URL', 'https://synthetic-api.example.com/api')
    const policy = (await headersFor('/oauth/consent')).get('Content-Security-Policy-Report-Only') ?? ''
    const connect = policy.split('; ').find(directive => directive.startsWith('connect-src '))
    expect(connect).toBe("connect-src 'self' https://synthetic-project.supabase.co https://cluster.s3.us-east-1.amazonaws.com")
    expect(policy).toContain("frame-ancestors 'none'")
    expect(policy).toContain("object-src 'none'")
    expect(policy).toContain("base-uri 'self'")
    expect(policy).not.toMatch(/form-action|report-uri|report-to/)
  })

  it('allows the loopback API in connect-src only for the local harness upload', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'http://localhost:54329')
    vi.stubEnv('NEXT_PUBLIC_API_BASE_URL', 'http://localhost:3001/api')
    vi.stubEnv('HARNESS_MODE', 'local')
    const policy = (await headersFor('/')).get('Content-Security-Policy-Report-Only') ?? ''
    expect(policy).toContain("connect-src 'self' http://localhost:54329 https://cluster.s3.us-east-1.amazonaws.com http://localhost:3001;")
  })

  it('omits an invalid Supabase URL from connect-src', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'not a url')
    const policy = (await headersFor('/')).get('Content-Security-Policy-Report-Only') ?? ''
    expect(policy).toContain("connect-src 'self' https://cluster.s3.us-east-1.amazonaws.com;")
  })
})
