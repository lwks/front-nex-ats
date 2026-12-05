import { NextResponse } from "next/server"
import { authorizeApiAccountType } from "@/lib/auth/require-api-account-type"
import { JOBS_API_URL } from "@/config"
import { CORS_HEADERS, corsOptionsResponse } from "../../cors"

export async function OPTIONS() { return corsOptionsResponse() }

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params
    const response = await fetch(`${JOBS_API_URL}/${encodeURIComponent(id)}`, { cache: "no-store" })
    return new NextResponse(await response.text(), {
      status: response.status,
      headers: { ...CORS_HEADERS, "Content-Type": response.headers.get("Content-Type") ?? "application/json" },
    })
  } catch {
    return NextResponse.json({ message: "Não foi possível consultar a vaga." }, { status: 500, headers: CORS_HEADERS })
  }
}

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await authorizeApiAccountType("COMPANY")
  if (!auth.ok) return auth.response
  try {
    const { id } = await context.params
    const response = await fetch(`${JOBS_API_URL}/${encodeURIComponent(id)}`, {
      method: "PUT", headers: { Authorization: `Bearer ${auth.accessToken}`, "Content-Type": "application/json" }, cache: "no-store",
      body: JSON.stringify(await request.json()),
    })
    return new NextResponse(await response.text(), { status: response.status,
      headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store" } })
  } catch {
    return NextResponse.json({ message: "Não foi possível consultar ou atualizar a vaga." }, { status: 503 })
  }
}
