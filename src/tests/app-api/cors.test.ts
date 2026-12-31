import { describe, expect, it } from 'vitest'

import { CORS_HEADERS, corsOptionsResponse, corsResponse } from '@/app/api/cors'

describe('api cors helpers', () => {

  it('merges cors headers with custom response headers', async () => {
    const response = corsResponse('ok', { status: 201, headers: { 'Content-Type': 'text/plain' } })

    expect(response.status).toBe(201)
    expect(await response.text()).toBe('ok')
    expect(response.headers.get('Content-Type')).toBe('text/plain')
    expect(response.headers.get('Access-Control-Allow-Origin')).toBeNull()
  })

  it('grants no cross-origin access and keeps OPTIONS as 204', () => {
    expect(CORS_HEADERS).toEqual({})
    const response = corsOptionsResponse()
    expect(response.status).toBe(204)
    expect([...response.headers.keys()].some(key => key.startsWith('access-control-'))).toBe(false)
  })
})
