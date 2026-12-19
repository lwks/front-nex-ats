export type BiReportFilters = { vacancy: string; status: string }

type CountItem = { name: string; count: number }
type BiAuthMetrics = { available: false; collected_at: null } | {
  available: true; collected_at: string; total: number; authenticated: number; pending: number
  inactive_7d: number; never_signed_in: number
}

export type BiReport = {
  collected_at: string
  filters: BiReportFilters
  recruitment: {
    applications: number; unique_candidates: number; stages: CountItem[]
    vacancies: { id: string; title: string; status: string; applications: number }[]
    daily_applications: { date: string; count: number }[]
  }
  platform: {
    dynamodb_candidate_profiles: number; dynamodb_usuarios: number; vacancies: number
    applications_per_vacancy: number | null; profiles_without_application: number; auth: BiAuthMetrics
  }
  quality: {
    all_applications: number; linked_applications: number; orphan_applications: number
    applications_without_candidate_sub: number
  }
  limitations: string[]
}

export const candidateFacets = {
  city: 'Cidade', seniority: 'Senioridade', model: 'Modelo de trabalho', contract: 'Contratação',
  sector: 'Setor', area: 'Área', team: 'Time',
} as const
export const skillFacets = { hardSkill: 'Competências técnicas', softSkill: 'Competências comportamentais' } as const
export type SingleFacet = keyof typeof candidateFacets
export type SkillFacet = keyof typeof skillFacets
export type BiCandidateFilters = Partial<Record<SingleFacet | 'text', string> & Record<SkillFacet, string[]>>
export type BiFilterOptions = {
  total: number; options: Record<SingleFacet | SkillFacet, string[]>; collected_at: string
}
export type BiCandidateCard = {
  id: string; name: string; city: string; state: string; seniority: string; experience: string
  currentCompany: string; currentSector: string; teams: string[]; workModels: string[]; contracts: string[]
  skills: string[]; adherence: { percentage: number; matched: number; total: number } | null
}
export type BiCandidatePage = {
  total: number; page: number; pageSize: number; pages: number; items: BiCandidateCard[]; collected_at: string
}

export type ProfileValue = string | number | boolean | null | ProfileValue[] | { [key: string]: ProfileValue }
export type BiProfile = Record<string, ProfileValue | undefined>

export class BiRequestError extends Error {
  constructor(readonly status: number) {
    super('Solicitação de BI indisponível.')
  }
}

export function biErrorMessage(error: unknown, fallback: string) {
  const status = error instanceof BiRequestError ? error.status : undefined
  switch (status) {
    case 400: return 'Revise os filtros da consulta e tente novamente.'
    case 401: return 'Sua sessão expirou. Entre novamente para acessar o BI.'
    case 403: return 'Acesso ao BI não permitido.'
    case 404: return 'Os dados solicitados não foram encontrados.'
    case 503: return 'BI indisponível no momento. Tente novamente.'
    default: return fallback
  }
}

async function biResponse(path: string, signal?: AbortSignal) {
  const response = await fetch(`/api/bi/${path}`, { signal, cache: 'no-store' })
  if (!response.ok) throw new BiRequestError(response.status)
  return response
}

async function biData<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await biResponse(path, signal)
  const body: { data?: T } = await response.json()
  if (!body?.data) throw new BiRequestError(503)
  return body.data
}

function reportPath(endpoint: 'report' | 'export.csv', filters: BiReportFilters) {
  const query = new URLSearchParams()
  if (filters.vacancy) query.set('vacancy', filters.vacancy)
  if (filters.status) query.set('status', filters.status)
  return query.size ? `${endpoint}?${query}` : endpoint
}

export function fetchBiReport(filters: BiReportFilters, signal: AbortSignal) {
  return biData<BiReport>(reportPath('report', filters), signal)
}

export async function fetchBiCsv(filters: BiReportFilters) {
  return (await biResponse(reportPath('export.csv', filters))).blob()
}

export function fetchBiFilterOptions(signal: AbortSignal) {
  return biData<BiFilterOptions>('filters', signal)
}

export function fetchBiCandidates(filters: BiCandidateFilters, page: number, signal: AbortSignal) {
  const query = new URLSearchParams({ page: String(page) })
  if (filters.text?.trim()) query.set('text', filters.text.trim())
  for (const key of Object.keys(candidateFacets) as SingleFacet[]) {
    if (filters[key]) query.set(key, filters[key])
  }
  for (const key of Object.keys(skillFacets) as SkillFacet[]) {
    for (const value of filters[key] ?? []) query.append(key, value)
  }
  return biData<BiCandidatePage>(`candidates?${query}`, signal)
}

export function fetchBiProfile(id: string, signal: AbortSignal) {
  return biData<{ profile: BiProfile; collected_at: string }>(`candidates/${encodeURIComponent(id)}`, signal)
}
