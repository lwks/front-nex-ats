import { CANDIDATES_BY_JOB_GUIDS_API_PROXY_URL } from "@/config"

export async function fetchCandidatesByJobGuid(guidVaga: string, scope: 'pipeline' | 'history' = 'pipeline'): Promise<unknown> {
  return fetchCandidatesByJobGuids([guidVaga], scope)
}

export async function fetchCandidatesByJobGuids(guidVagas: string[], scope: 'pipeline' | 'history' = 'pipeline'): Promise<unknown> {
  const normalizedGuids = guidVagas
    .map((guid) => guid.trim())
    .filter((guid) => guid.length > 0)

  if (normalizedGuids.length === 0) {
    throw new Error("O parâmetro guid_vaga é obrigatório.")
  }

  const uniqueGuids = Array.from(new Set(normalizedGuids))
  if (uniqueGuids.length > 20) {
    const items = new Map<string, Record<string, unknown>>()
    for (let index = 0; index < uniqueGuids.length; index += 20) {
      const payload = await fetchCandidatesByJobGuids(uniqueGuids.slice(index, index + 20), scope) as { data: { items: Array<Record<string, unknown>> } }
      if (!Array.isArray(payload.data?.items)) throw new Error("A API retornou uma lista de candidaturas inválida.")
      for (const candidate of payload.data.items) items.set(String(candidate.guid_id ?? candidate.id), candidate)
    }
    return { data: { items: Array.from(items.values()) } }
  }

  const params = new URLSearchParams()
  uniqueGuids.forEach((guid) => params.append("guid_vaga", guid))
  if (scope !== 'pipeline') params.set('scope', scope)

  const response = await fetch(`${CANDIDATES_BY_JOB_GUIDS_API_PROXY_URL}?${params.toString()}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
    cache: "no-store",
  })

  if (!response.ok) {
    const errorText = await response.text().catch(() => response.statusText)
    throw new Error(`API request failed (${response.status}): ${errorText}`)
  }

  return response.json()
}
