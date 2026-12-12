import { NextResponse } from "next/server"
import { JOBS_API_URL } from "@/config"
import { authorizeApiAccountType } from "@/lib/auth/require-api-account-type"
export const dynamic = "force-dynamic"
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await authorizeApiAccountType("COMPANY")
  if (!auth.ok) return auth.response
  try {
    const { id } = await context.params
    const before = new URL(request.url).searchParams.get("before")
    const response = await fetch(`${JOBS_API_URL}/${encodeURIComponent(id)}/responsaveis/historico${before ? `?before=${encodeURIComponent(before)}` : ""}`, { headers: { Authorization: `Bearer ${auth.accessToken}` }, cache: "no-store" })
    return new NextResponse(await response.text(), { status: response.status, headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store" } })
  } catch { return NextResponse.json({ message: "Não foi possível consultar o histórico." }, { status: 503 }) }
}
