import { NextResponse } from "next/server"
import { JOBS_API_URL } from "@/config"
import { authorizeApiAccountType } from "@/lib/auth/require-api-account-type"

export const dynamic = "force-dynamic"

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await authorizeApiAccountType("COMPANY")
  if (!auth.ok) return auth.response
  try {
    const { id } = await context.params
    const response = await fetch(`${JOBS_API_URL}/${encodeURIComponent(id)}/responsavel`, {
      method: "PATCH", headers: { Authorization: `Bearer ${auth.accessToken}`, "Content-Type": "application/json" }, cache: "no-store",
      body: JSON.stringify(await request.json()),
    })
    return new NextResponse(await response.text(), { status: response.status,
      headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store" } })
  } catch {
    return NextResponse.json({ message: "Não foi possível consultar ou atualizar a vaga." }, { status: 503 })
  }
}
