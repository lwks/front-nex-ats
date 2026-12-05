import { NextResponse } from "next/server"
import { API_BASE_URL } from "@/config"
import { authorizeApiAccountType } from "@/lib/auth/require-api-account-type"

export const dynamic = "force-dynamic"

export async function GET() {
  const auth = await authorizeApiAccountType("COMPANY")
  if (!auth.ok) return auth.response
  try {
    const response = await fetch(`${API_BASE_URL}/empresa/contexto`, {
      headers: { Authorization: `Bearer ${auth.accessToken}` }, cache: "no-store",
    })
    return new NextResponse(await response.text(), { status: response.status,
      headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store" } })
  } catch {
    return NextResponse.json({ message: "Não foi possível consultar a empresa." }, { status: 503 })
  }
}
