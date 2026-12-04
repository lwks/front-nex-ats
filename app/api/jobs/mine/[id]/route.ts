import { NextResponse } from "next/server"
import { JOBS_API_URL } from "@/config"
import { authorizeApiAccountType } from "@/lib/auth/require-api-account-type"

export const dynamic = "force-dynamic"

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await authorizeApiAccountType("COMPANY")
  if (!auth.ok) return auth.response
  try {
    const { id } = await context.params
    const response = await fetch(`${JOBS_API_URL}/mine/${encodeURIComponent(id)}`, {
      method: "GET", headers: { Authorization: `Bearer ${auth.accessToken}`, "Content-Type": "application/json" }, cache: "no-store",

    })
    return new NextResponse(await response.text(), { status: response.status,
      headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store" } })
  } catch {
    return NextResponse.json({ message: "Não foi possível consultar ou atualizar a vaga." }, { status: 503 })
  }
}
