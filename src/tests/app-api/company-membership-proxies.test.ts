import { afterEach, describe, expect, it, vi } from "vitest"
import { authorizeApiAccountType } from "@/lib/auth/require-api-account-type"
import { GET as contextGet } from "@/app/api/empresa/contexto/route"
import { GET as privateGet } from "@/app/api/jobs/mine/[id]/route"
import { PATCH } from "@/app/api/jobs/[id]/responsavel/route"
import { PUT } from "@/app/api/jobs/[id]/route"

vi.mock("@/lib/auth/require-api-account-type", () => ({ authorizeApiAccountType: vi.fn() }))
const auth = vi.mocked(authorizeApiAccountType)
const params = { params: Promise.resolve({ id: "job-example" }) }

afterEach(() => vi.unstubAllGlobals())

describe("company private proxies", () => {
  it("forwards only authenticated requests and preserves private caching", async () => {
    auth.mockResolvedValue({ ok: true, accessToken: "test-token" })
    const fetchMock = vi.fn().mockImplementation(async () => Response.json({ data: {} }))
    vi.stubGlobal("fetch", fetchMock)
    const responses = [await contextGet(), await privateGet(new Request("http://localhost"), params),
      await PATCH(new Request("http://localhost", { method: "PATCH", body: JSON.stringify({ gestor_responsavel_sub: "manager-b" }) }), params),
      await PUT(new Request("http://localhost", { method: "PUT", body: JSON.stringify({ titulo: "Vaga atualizada" }) }), params)]
    expect(responses.every(response => response.headers.get("Cache-Control") === "private, no-store")).toBe(true)
    expect(fetchMock.mock.calls.every(call => call[1].headers.Authorization === "Bearer test-token")).toBe(true)
    expect(fetchMock.mock.calls[2][1].method).toBe("PATCH")
    expect(JSON.parse(fetchMock.mock.calls[3][1].body)).toEqual({ titulo: "Vaga atualizada" })
  })
  it("blocks all private routes before fetching without authorization", async () => {
    auth.mockResolvedValue({ ok: false, response: Response.json({}, { status: 403 }) as never })
    const fetchMock = vi.fn()
    vi.stubGlobal("fetch", fetchMock)
    expect((await contextGet()).status).toBe(403)
    expect((await privateGet(new Request("http://localhost"), params)).status).toBe(403)
    expect((await PATCH(new Request("http://localhost"), params)).status).toBe(403)
    expect((await PUT(new Request("http://localhost"), params)).status).toBe(403)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
