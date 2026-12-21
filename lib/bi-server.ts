import { cache } from 'react'
import { redirect } from 'next/navigation'
import { authPagePath, isDirectSupabaseSession, type BiPagePath } from '@/lib/auth/supabase'
import { createSupabaseServerClient } from '@/lib/auth/supabase-server'
import { isLocalHarness } from '@/lib/local-harness'

const UUID = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i
const LOCAL_ID = /^[\w-]{1,80}$/
const BASE_ENDPOINTS = new Set(['access', 'report', 'export.csv', 'filters', 'candidates'])
export const BI_CACHE_CONTROL = 'private, no-store'

function biError(status: number): Response {
  const messages: Record<number, string> = {
    400: 'Parâmetro inválido.',
    401: 'Autenticação necessária.',
    403: 'Seu usuário não possui acesso ao BI.',
    404: 'Recurso do BI não encontrado.',
    503: 'BI indisponível no momento. Tente novamente.',
  }
  return Response.json({ message: messages[status] ?? messages[503] }, {
    status, headers: { 'Cache-Control': BI_CACHE_CONTROL },
  })
}

function biDestination(parts: string[], query: string): URL | null {
  let path: string
  if (parts.length === 1 && BASE_ENDPOINTS.has(parts[0])) path = parts[0]
  else if (parts.length === 2 && parts[0] === 'candidates'
    && (UUID.test(parts[1]) || (isLocalHarness() && LOCAL_ID.test(parts[1])))) {
    path = 'candidates/' + encodeURIComponent(parts[1])
  } else return null

  // BI requests must use the API explicitly configured for this deployment.
  const base = process.env.NEXT_PUBLIC_API_BASE_URL?.trim()
  if (!base) throw new Error('BI API base is missing')
  const url = new URL(base)
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    throw new Error('BI API base is invalid')
  }
  url.pathname = url.pathname.replace(/\/+$/, '') + '/bi/' + path
  url.search = query
  url.hash = ''
  return url
}

async function validatedToken(): Promise<{ token: string } | { status: 401 | 503 }> {
  const client = await createSupabaseServerClient()
  if (!client) return { status: 503 }
  const { data: { session }, error: sessionError } = await client.auth.getSession()
  if (sessionError?.status === 0 || (sessionError?.status ?? 0) >= 500) return { status: 503 }
  if (sessionError || !session?.access_token) return { status: 401 }
  const { data, error } = await client.auth.getClaims(session.access_token)
  if (error?.status === 0 || (error?.status ?? 0) >= 500) return { status: 503 }
  if (error || !isDirectSupabaseSession(data?.claims)) return { status: 401 }
  return { token: session.access_token }
}

function biDeadline<T>(read: () => Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) return Promise.reject(signal.reason)
  return new Promise((resolve, reject) => {
    const abort = () => reject(signal.reason)
    signal.addEventListener('abort', abort, { once: true })
    void read().then(resolve, reject).finally(() => signal.removeEventListener('abort', abort))
  })
}

export async function callBi(parts: string[], query = ''): Promise<Response> {
  try {
    const destination = biDestination(parts, query)
    if (!destination) return biError(parts[0] === 'candidates' && parts.length === 2 ? 400 : 404)
    const signal = AbortSignal.timeout(18_000)
    const authorization = await biDeadline(validatedToken, signal)
    if ('status' in authorization) return biError(authorization.status)
    const response = await fetch(destination, {
      headers: { Authorization: 'Bearer ' + authorization.token },
      cache: 'no-store', redirect: 'manual', signal,
    })
    if (!response.ok) {
      await response.body?.cancel()
      const status = [400, 401, 403, 404, 503].includes(response.status) ? response.status : 503
      return biError(status)
    }
    const headers = new Headers({ 'Cache-Control': BI_CACHE_CONTROL, 'X-Content-Type-Options': 'nosniff' })
    const csv = parts.length === 1 && parts[0] === 'export.csv'
    headers.set('Content-Type', csv ? 'text/csv; charset=utf-8' : 'application/json')
    if (csv) headers.set('Content-Disposition', response.headers.get('Content-Disposition')
      ?? 'attachment; filename="clusterjobs-bi.csv"')
    return new Response(response.body, { status: response.status, headers })
  } catch {
    return biError(503)
  }
}

const biAccess = cache(async (): Promise<200 | 401 | 403 | 503> => {
  const response = await callBi(['access'])
  if (response.status === 401 || response.status === 403) return response.status
  if (!response.ok) return 503
  try {
    const result = await response.json()
    return result?.data?.allowed === true ? 200 : 403
  } catch {
    return 503
  }
})

export async function requireBiPage(path: BiPagePath): Promise<200 | 403 | 503> {
  const status = await biAccess()
  if (status === 401) redirect(authPagePath('login', path))
  return status
}
