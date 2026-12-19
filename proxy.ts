import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { biPagePath, supabaseConfig } from './lib/auth/supabase'

export async function proxy(request: NextRequest) {
  const next = () => {
    const path = biPagePath(request.nextUrl.pathname)
    if (path || request.headers.has('x-ats-bi-path')) {
      const headers = new Headers(request.headers)
      if (path) headers.set('x-ats-bi-path', path)
      else headers.delete('x-ats-bi-path')
      return NextResponse.next({ request: { headers } })
    }
    return NextResponse.next({ request })
  }
  const config = supabaseConfig()
  if (!config) return next()
  let response = next()
  const client = createServerClient(config.url, config.publishableKey, {
    cookies: {
      getAll() { return request.cookies.getAll() },
      setAll(items) {
        items.forEach(({ name, value }) => request.cookies.set(name, value))
        response = next()
        items.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
      },
    },
  })
  await client.auth.getClaims()
  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
