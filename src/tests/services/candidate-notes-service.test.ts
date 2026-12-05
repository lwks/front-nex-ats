import { describe, expect, it, vi } from "vitest"

import { updateCandidateNotes } from "@/services/candidate-notes-service"

describe("updateCandidateNotes", () => {
  it("sends the recruiter note to the candidate proxy route", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        id: "candidate-1",
        anotacoes: "Perfil forte para a proxima etapa",
        updatedAt: "2026-07-28T12:00:00.000Z",
      }),
    })
    vi.stubGlobal("fetch", fetchMock)

    const result = await updateCandidateNotes("candidate-1", " Perfil forte para a proxima etapa ")

    expect(fetchMock).toHaveBeenCalledWith("/api/candidates/candidate-1", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ anotacoes: "Perfil forte para a proxima etapa" }),
    })
    expect(result).toEqual({
      id: "candidate-1",
      notes: "Perfil forte para a proxima etapa",
      updatedAt: "2026-07-28T12:00:00.000Z",
    })
  })

  it("reads the saved note from the backend data envelope", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: { id: "candidate-2", anotacoes: "Nota persistida", updatedAt: "2026-10-23T12:00:00.000Z" },
      }),
    }))

    await expect(updateCandidateNotes("candidate-2", "Nota persistida")).resolves.toEqual({
      id: "candidate-2",
      notes: "Nota persistida",
      updatedAt: "2026-10-23T12:00:00.000Z",
    })
  })

  it("sends and reads the revision for a shared note", async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ data: { anotacoes: "Atualizada", versao_anotacao: 3 } }))
    vi.stubGlobal("fetch", fetchMock)
    expect((await updateCandidateNotes("candidate-1", "Atualizada", 2)).version).toBe(3)
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).versao_anotacao).toBe(2)
  })

  it("throws when the upstream update fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 409,
        statusText: "Conflict",
        text: async () => "candidate locked",
      }),
    )

    await expect(updateCandidateNotes("candidate-1", "nota")).rejects.toThrow(
      "Os dados da candidatura ou da vaga mudaram",
    )
  })
})
