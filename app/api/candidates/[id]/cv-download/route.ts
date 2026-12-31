import { NextResponse } from 'next/server'
import { CANDIDATES_API_CREATE_URL } from '@/config'
import { authorizeApiAccountType } from '@/lib/auth/require-api-account-type'

export const dynamic = 'force-dynamic'

// This route is outside the global header rule (next.config.mjs), so every response sets its own.
const PROTECTION_HEADERS = { 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "frame-ancestors 'none'" }
const json = (body: unknown, status: number) => NextResponse.json(body, { status, headers: PROTECTION_HEADERS })

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const authorization = await authorizeApiAccountType('COMPANY')
  if (!authorization.ok) {
    // The shared helper builds the 401/403; add this route's own headers to it.
    for (const [key, value] of Object.entries(PROTECTION_HEADERS)) authorization.response.headers.set(key, value)
    return authorization.response
  }
  try {
    const { id } = await params
    const response = await fetch(`${CANDIDATES_API_CREATE_URL}/${encodeURIComponent(id)}/cv-download`, { headers: { Authorization: `Bearer ${authorization.accessToken}` }, cache: 'no-store' })
    if (new URL(_request.url).searchParams.get('view') === 'inline' && response.ok) {
      const payload = await response.json()
      const { downloadUrl, filename } = payload.data ?? {}
      if (typeof filename !== 'string' || !filename.toLowerCase().endsWith('.pdf')) {
        return json({ message: 'A visualização está disponível apenas para PDF. Use Baixar CV para arquivos Word.' }, 415)
      }
      const signedUrl = new URL(downloadUrl)
      if (signedUrl.protocol !== 'https:') throw new Error('Invalid CV URL')
      const file = await fetch(signedUrl, { cache: 'no-store', redirect: 'error' })
      if (!file.ok) return json({ message: 'Não foi possível abrir o currículo. Tente novamente.' }, 502)
      if (file.headers.get('content-type')?.split(';')[0].trim() !== 'application/pdf') {
        return json({ message: 'O arquivo não está em formato PDF.' }, 415)
      }
      return new NextResponse(file.body, { headers: {
        'Content-Type': 'application/pdf', 'Content-Disposition': 'inline',
        'Cache-Control': 'private, no-store', ...PROTECTION_HEADERS, // no object-src, so the PDF viewer can render
      } })
    }
    return new NextResponse(await response.text(), { status: response.status, headers: { 'Content-Type': response.headers.get('Content-Type') ?? 'application/json', ...PROTECTION_HEADERS } })
  } catch {
    return json({ message: 'Não foi possível preparar o download do CV.' }, 500)
  }
}
