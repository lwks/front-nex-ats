import { NextResponse } from 'next/server';

type NextResponseInit = ConstructorParameters<typeof NextResponse>[1];

// The browser only calls these routes from the app's own origin, so no cross-origin access is granted.
export const CORS_HEADERS: Record<string, string> = {}

export function corsOptionsResponse() {
  return new NextResponse(null, {
    status: 204,
    headers: CORS_HEADERS,
  })
}

export function corsResponse(body: BodyInit | null, init?: NextResponseInit) {
  return new NextResponse(body, {
    ...init,
    headers: {
      ...CORS_HEADERS,
      ...(init?.headers ?? {}),
    },
  })
}
