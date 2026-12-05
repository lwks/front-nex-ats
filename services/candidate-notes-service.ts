import { CANDIDATES_API_PROXY_URL } from "@/config"

type UpdateCandidateNotesResponse = {
  versao_anotacao?: number
  id?: string
  updatedAt?: string
  updated_at?: string
  anotacoes?: string
  anotacao?: string
  notes?: string
  note?: string
}

type UpdateCandidateNotesEnvelope = UpdateCandidateNotesResponse | { data?: UpdateCandidateNotesResponse }

export type CandidateNotesUpdateResult = {
  id?: string
  updatedAt?: string
  notes: string
  version?: number
}

function resolveNotes(payload: UpdateCandidateNotesResponse) {
  return (
    payload.anotacoes ??
    payload.anotacao ??
    payload.notes ??
    payload.note ??
    ""
  )
}

export async function updateCandidateNotes(
  candidateId: string,
  notes: string,
  version?: number,
): Promise<CandidateNotesUpdateResult> {
  const response = await fetch(`${CANDIDATES_API_PROXY_URL}/${encodeURIComponent(candidateId)}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      anotacoes: notes.trim(),
      ...(version !== undefined ? { versao_anotacao: version } : {}),
    }),
  })

  if (response.status === 409) throw new CandidateNoteConflictError("Os dados da candidatura ou da vaga mudaram. Seu rascunho foi preservado. Revise a versão atual antes de salvar novamente.")
  if (!response.ok) {
    const errorText = await response.text().catch(() => response.statusText)
    throw new Error(`API request failed (${response.status}): ${errorText}`)
  }

  const responsePayload = (await response.json()) as UpdateCandidateNotesEnvelope
  const payload = ("data" in responsePayload && responsePayload.data
    ? responsePayload.data
    : responsePayload) as UpdateCandidateNotesResponse

  return {
    id: payload.id,
    updatedAt: payload.updatedAt ?? payload.updated_at,
    notes: resolveNotes(payload),
    version: payload.versao_anotacao,
  }
}

export class CandidateNoteConflictError extends Error {}
