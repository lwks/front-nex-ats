"use client"
import { hardcodedAreaOptions } from "@/services/areas-service"
import { useCompanyContext } from "@/components/company-access-boundary"

import { CompanyJobResponsible } from "@/components/company-job-responsible"
import { CandidateNoteConflictError } from "@/services/candidate-notes-service"
import Link from "next/link"
import type { ChangeEventHandler, ReactNode } from "react"
import { useEffect, useMemo, useRef, useState } from "react"
import { Briefcase, ChevronLeft, ChevronRight, MapPin, Plus, Search, Users } from "lucide-react"

import {
  type Application,
  ApplicationBoardFromApi,
  type ApplicationStatus,
  type ApplicationColumn,
} from "@/components/application-board"
import { AtsSidebar } from "@/components/ats-sidebar"
import {
  type JobCard,
  deriveCandidateMetrics,
  filterJobs,
  getCandidateTotalForJobs,
  getPageCount,
  getPaginatedJobs,
} from "@/components/job-listings-client"
import { updateCandidateNotes } from "@/services/candidate-notes-service"
import { updateCandidateStatus } from "@/services/candidate-status-service"
import { mapApiStatusToBoardStatus } from "@/lib/application-status"
import { shouldClearCandidateNoteFeedback } from "@/lib/candidate-note-feedback"
import { fetchCandidatesByJobGuids } from "@/services/candidates-by-job-guids-service"
import { getCandidateCvDownloadUrl } from "@/services/cv-download-service"
import { CandidateNotificationDialog } from "@/components/candidate-notification-dialog"
import { closeCompanyJob, reopenCompanyJob } from "@/services/company-jobs-service"
import { ReopenJobDialog } from '@/components/reopen-job-dialog'
import { CompanyJobHistory } from '@/components/company-job-history'

type ApiJob = Record<string, unknown>

type CandidateCountState = {
  totalCandidates: number
  byJobId: Record<string, number>
  status: "idle" | "loading" | "ready" | "error"
}

export type CompanyApplicationsJob = JobCard & {
  ownerSub?: string
  responsibleSub?: string
  responsibleName?: string
  recruiterName?: string
  recruiterSub?: string
  areas: string[]
  teams: string[]
  hasRecruiter?: boolean
  responsibleVersion?: number
  companyId?: string
  permissions?: { editar?: boolean; encerrar?: boolean; reabrir?: boolean; excluir?: boolean; trocarResponsavel?: boolean; baixarCv?: boolean; operarPipeline?: boolean; enviarEmail?: boolean }
  team: string
  createdBy: string
  createdAt: string
  salaryRange: string
  reportUrl: string
  status?: string
  closeReason?: string
  cycle?: number
}

export type CompanyApplicationsViewProps = {
  accountLabel?: string
  jobs: CompanyApplicationsJob[]
  filteredJobs: CompanyApplicationsJob[]
  visibleJobs: CompanyApplicationsJob[]
  searchQuery: string
  filters: Record<string, string>
  onFilterChange: (key: string, value: string) => void
  onClearFilters: () => void
  selectedJobGuid: string
  currentPage: number
  pageCount: number
  currentJob: CompanyApplicationsJob | null
  filteredCandidateTotal: number
  candidateCounts: CandidateCountState
  isLoadingJobs: boolean
  jobsError: string | null
  onSearchChange: ChangeEventHandler<HTMLInputElement>
  onJobSelect: (jobGuid: string) => void
  onResponsibleChanged?: (job: Record<string, unknown>) => void
  onPageChange: (page: number) => void
  board?: ReactNode
  jobStatusFilter?: "open" | "closed" | "all"
  onJobStatusFilterChange?: (value: "open" | "closed" | "all") => void
  onCloseJob?: () => void
  onReopenJob?: () => void
  isClosingJob?: boolean
  closeReasonDraft?: string
  onCloseReasonChange?: (value: string) => void
  closeJobFeedback?: string | null
}

export const COMPANY_APPLICATIONS_PAGE_SIZE = 5

const boardColumns: ApplicationColumn[] = [
  { id: "novos", titulo: "Novos" },
  { id: "entrevista-rh", titulo: "Entrevista RH" },
  { id: "entrevista-tecnica", titulo: "Entrevista Tecnica" },
  { id: "proposta", titulo: "Proposta" },
  { id: "contratado", titulo: "Contratado" },
  { id: "rejeitado", titulo: "Rejeitado" },
]

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object"
}

function pickString(...values: Array<unknown>) {
  for (const value of values) {
    if (typeof value === "string") {
      const trimmed = value.trim()
      if (trimmed.length > 0) {
        return trimmed
      }
    }

    if (typeof value === "number" && !Number.isNaN(value)) {
      return String(value)
    }
  }

  return undefined
}

function pickNumber(...values: Array<unknown>) {
  for (const value of values) {
    if (typeof value === "number" && Number.isFinite(value)) return value
    if (typeof value === "string" && value.trim()) {
      const parsed = Number(value.replace(/\./g, "").replace(",", "."))
      if (Number.isFinite(parsed)) return parsed
    }
  }
  return undefined
}

function formatCompanySalary(item: ApiJob) {
  const explicitSalary = pickString(item.salaryRange, item.faixa_salarial, item.salario, item.salary)
  if (explicitSalary) return explicitSalary

  const budget = isRecord(item.orcamento) ? item.orcamento : null
  const initial = pickNumber(budget?.valor_inicial)
  const final = pickNumber(budget?.valor_final)
  const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })

  if (initial !== undefined && final !== undefined) return `${currency.format(initial)} - ${currency.format(final)}`
  if (initial !== undefined) return `A partir de ${currency.format(initial)}`
  if (final !== undefined) return `Até ${currency.format(final)}`
  return "Nao informado"
}

function pickStringArray(...values: Array<unknown>) {
  for (const value of values) {
    if (Array.isArray(value)) {
      const items = value
        .flatMap((item) => pickString(item)?.split(/[,;\n]/) ?? [])
        .map((item) => item.trim())
        .filter((item): item is string => Boolean(item))

      if (items.length > 0) {
        return items
      }
    }

    if (typeof value === "string") {
      const items = value
        .split(/[,;\n]/)
        .map((item) => item.trim())
        .filter((item) => item.length > 0)

      if (items.length > 0) {
        return items
      }
    }
  }

  return []
}

function isZipLocation(value?: string) {
  if (!value) {
    return false
  }

  const digitsOnly = value.replace(/\D/g, "")
  return digitsOnly.length === 8 && digitsOnly === value
}

function extractJobItems(payload: unknown): ApiJob[] {
  if (Array.isArray(payload)) {
    return payload.filter((item): item is ApiJob => isRecord(item))
  }

  if (!isRecord(payload)) {
    return []
  }

  const container = payload as Record<string, unknown>
  const keys = ["items", "results", "data", "vagas", "jobs", "content"]

  for (const key of keys) {
    const value = container[key]
    if (Array.isArray(value)) {
      return value.filter((item): item is ApiJob => isRecord(item))
    }
  }

  for (const value of Object.values(container)) {
    if (isRecord(value) || Array.isArray(value)) {
      const nested = extractJobItems(value)
      if (nested.length > 0) {
        return nested
      }
    }
  }

  return []
}

export function normalizeCompanyJob(item: ApiJob, index: number): CompanyApplicationsJob | null {
  const idSource =
    pickString(item.id, item.slug, item.codigo, item.uuid, item.guid_id, item.pk) ?? `vaga-${index}`
  const jobGuid = pickString(item.guid_id, item.guid_vaga, item.uuid, item.id, item.codigo)
  const title = pickString(item.titulo, item.title, item.nome)

  if (!jobGuid || !title) {
    return null
  }

  const city = pickString(item.cidade, item.city)
  const state = pickString(item.estado, item.uf, item.state)
  const region = pickString(item.regiao, item.region)
  const cityState = city && state ? `${city}/${state}` : city ?? state
  const rawLocation = pickString(item.localizacao, item.location)
  const resolvedLocation =
    cityState ?? (rawLocation && !isZipLocation(rawLocation) ? rawLocation : undefined)
  const applyHref = `/candidaturas?vagaGuid=${encodeURIComponent(jobGuid)}`

  return {
    id: idSource,
    ownerSub: pickString(item.owner_sub),
    companyId: pickString(item.empresa_id),
    responsibleSub: pickString(item.gestor_responsavel_sub),
    responsibleName: pickString(item.gestor_responsavel_nome),
    recruiterName: pickString(item.recrutador_responsavel_nome),
    recruiterSub: pickString(item.recrutador_responsavel_sub),
    areas: pickStringArray(item.area),
    teams: pickStringArray(item.time, item.team),
    hasRecruiter: Boolean(pickString(item.recrutador_responsavel_sub)),
    responsibleVersion: Number(item.versao_responsaveis ?? 0),
    permissions: item.permissoes as CompanyApplicationsJob["permissions"],
    jobGuid,
    title,
    company:
      pickString(item.company, item.empresa, item.nome_empresa, item.companyId) ??
      "Empresa confidencial",
    location: resolvedLocation ?? "Localizacao nao informada",
    region,
    state,
    technicalSkills: pickStringArray(
      item.skills,
      item.habilidades,
      item.habilidades_tecnicas,
      item.technicalSkills,
      item.tecnologias,
      item.stack,
    ),
    workType:
      pickString(
        item.workType,
        item.tipoTrabalho,
        item.modalidade,
        item.tipoContratacao,
        item.tipo_contratacao,
        item.modelo_trabalho,
        item.regime,
        item.jornada,
        item.nivel,
      ) ?? "Tipo de contratacao nao informado",
    description:
      pickString(item.descricao, item.description, item.resumo, item.summary) ??
      "Descricao indisponivel no momento.",
    applyHref,
    isExternal: false,
    companyDetails: {
      segment: pickString(item.segmento, item.segment, item.setor, item.sector),
      industry: pickString(item.ramo_atuacao, item.ramoAtuacao, item.industry, item.area_atuacao),
      website: pickString(item.site, item.website),
      companyWebsite: pickString(item.site_empresa, item.siteEmpresa, item.companyWebsite),
      contactEmail: pickString(item.email, item.contactEmail, item.email_contato, item.contato_email),
    },
    team: pickStringArray(item.time, item.team).join(", ") || pickString(item.area, item.departamento) || "Nao informado",
    createdBy: pickString(item.createdBy, item.criado_por, item.company, item.empresa) ?? "Nao informado",
    createdAt: pickString(item.createdAt, item.created_at, item.data_criacao) ?? "Nao informado",
    salaryRange: formatCompanySalary(item),
    reportUrl: pickString(item.reportUrl, item.report_url, item.relatorio_url) ?? "Nao informado",
    status: pickString(item.status) ?? "Aberto",
    closeReason: pickString(item.motivo_encerramento),
    cycle: typeof item.ciclo_atual === 'number' ? item.ciclo_atual : 1,
  }
}

function fallback(value?: string | null) {
  if (!value) return "Nao informado"
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : "Nao informado"
}

export function resolveSelectedCompanyJobGuid(
  jobs: Array<Pick<CompanyApplicationsJob, "jobGuid">>,
  selectedJobGuid: string,
) {
  if (jobs.length === 0) {
    return ""
  }

  const selectedExists = jobs.some((job) => job.jobGuid === selectedJobGuid)
  if (selectedExists) {
    return selectedJobGuid
  }

  return jobs[0]?.jobGuid ?? ""
}

export function filterCompanyJobs(jobs: CompanyApplicationsJob[], filters: Record<string, string>) {
  return jobs.filter(job => (!filters.area || job.areas.includes(filters.area)) &&
    (!filters.team || job.teams.includes(filters.team)) &&
    (!filters.manager || job.responsibleSub === filters.manager) &&
    (!filters.recruiter || job.recruiterSub === filters.recruiter))
}

export function deriveCompanyApplicationsState(
  jobs: CompanyApplicationsJob[],
  searchQuery: string,
  selectedJobGuid: string,
  byJobId: Record<string, number>,
  currentPage: number,
) {
  const filteredJobs = filterJobs(jobs, searchQuery) as CompanyApplicationsJob[]
  const pageCount = getPageCount(filteredJobs.length, COMPANY_APPLICATIONS_PAGE_SIZE)
  const safePage = Math.min(Math.max(currentPage, 1), pageCount)

  return {
    filteredJobs,
    visibleJobs: getPaginatedJobs(filteredJobs, safePage, COMPANY_APPLICATIONS_PAGE_SIZE) as CompanyApplicationsJob[],
    filteredCandidateTotal: getCandidateTotalForJobs(filteredJobs, byJobId),
    resolvedSelectedJobGuid: resolveSelectedCompanyJobGuid(filteredJobs, selectedJobGuid),
    pageCount,
    resolvedCurrentPage: safePage,
  }
}

export function getCompanyApplicationsCandidateHelperText(
  status: CandidateCountState["status"],
  searchQuery: string,
  hasFilters = false,
) {
  if (status === "loading") {
    return "Atualizando contagem..."
  }

  if (status === "error") {
    return "Contagem indisponivel"
  }

  return searchQuery.trim() || hasFilters ? "Candidatos nas vagas filtradas" : "Candidatos nas vagas listadas"
}

function MetricCard({
  icon: Icon,
  label,
  value,
  helper,
}: {
  icon: typeof Users
  label: string
  value: number
  helper: string
}) {
  return (
    <div className="rounded-lg border-2 border-gray-200 bg-white p-5 shadow-sm">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-orange-50 text-[#FF6B00]">
        <Icon className="size-5" />
      </div>
      <p className="text-2xl font-bold text-black">{value}</p>
      <p className="mt-1 text-sm font-semibold text-gray-700">{label}</p>
      <p className="mt-1 text-xs text-gray-500">{helper}</p>
    </div>
  )
}

export function CompanyApplicationsView({
  accountLabel,
  jobs,
  filteredJobs,
  visibleJobs,
  searchQuery,
  filters,
  onFilterChange,
  onClearFilters,
  selectedJobGuid,
  currentPage,
  pageCount,
  currentJob,
  filteredCandidateTotal,
  candidateCounts,
  isLoadingJobs,
  jobsError,
  onSearchChange,
  onJobSelect,
  onPageChange,
  onResponsibleChanged,
  board,
  jobStatusFilter = "open",
  onJobStatusFilterChange = () => undefined,
  onCloseJob = () => undefined,
  onReopenJob = () => undefined,
  isClosingJob = false,
  closeReasonDraft = "",
  onCloseReasonChange = () => undefined,
  closeJobFeedback = null,
}: CompanyApplicationsViewProps) {
  const context = useCompanyContext()
  const hasJobs = jobs.length > 0
  const hasSearchResults = filteredJobs.length > 0

  return (
    <div className="flex min-h-screen bg-gray-50 text-black">
      <AtsSidebar activeItem="ats" />

      <main className="min-w-0 flex-1">
        <header className="border-b border-gray-200 bg-white p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-widest text-[#FF6B00]">ATS</p>
              <h1 className="mt-1 text-2xl font-semibold text-black">Pipeline de candidaturas</h1>
              <p className="mt-1 text-sm text-gray-600">
                Acompanhe candidatos por vaga com notas e visao detalhada do processo.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-sm"><Link href="/jobs/list" className="font-semibold text-orange-700 hover:underline">Vagas</Link><span className="max-w-52 truncate font-medium text-slate-700" aria-label="Conta da empresa">{accountLabel || 'Conta da empresa'}</span><a href="/api/auth/logout" className="text-orange-700 hover:underline">Sair</a></div>
          </div>
        </header>

        <div className="space-y-6 p-4 sm:p-6">
          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              icon={Users}
              label="Candidatos"
              value={filteredCandidateTotal}
              helper={getCompanyApplicationsCandidateHelperText(candidateCounts.status, searchQuery, Object.values(filters).some(Boolean))}
            />
            <MetricCard
              icon={Briefcase}
              label="Vagas abertas"
              value={filteredJobs.filter((job) => job.status !== "Encerrada").length}
              helper="Vagas nos resultados"
            />
            <MetricCard
              icon={Briefcase}
              label="Vaga selecionada"
              value={currentJob ? 1 : 0}
              helper={currentJob?.title ?? "Aguardando vaga disponivel"}
            />
            {context?.permissoes.criarVagas !== false ? <div className="flex flex-col justify-between rounded-lg border-2 border-[#FF6B00] bg-orange-50 p-5 shadow-sm">
              <div>
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-[#FF6B00] text-white">
                  <Plus className="size-5" />
                </div>
                <p className="text-lg font-bold text-black">Nova vaga</p>
                <p className="mt-1 text-sm text-gray-600">Abra uma nova oportunidade para sua empresa.</p>
              </div>
              <Link
                href="/jobs/create"
                className="mt-4 inline-flex w-fit items-center rounded-md bg-[#FF6B00] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#e66000]"
              >
                Nova vaga
              </Link>
            </div> : null}
          </section>

          <div className="space-y-4">
          <section className="min-w-0 rounded-lg border-2 border-gray-200 bg-white p-4 shadow-sm">
            <div className="grid gap-3">
              <div className="relative">
                <label htmlFor="company-applications-search" className="mb-2 block text-sm font-semibold text-gray-700">
                  Buscar vagas
                </label>
                <Search className="absolute left-3 top-[calc(50%+0.7rem)] size-4 -translate-y-1/2 text-gray-400" />
                <input
                  id="company-applications-search"
                  type="text"
                  value={searchQuery}
                  onChange={onSearchChange}
                  onInput={onSearchChange}
                  placeholder="Buscar por vaga, descricao, local ou skills..."
                  className="w-full rounded-lg border-2 border-gray-200 bg-white py-2 pl-10 pr-4 text-sm text-gray-700 outline-none transition focus:border-[#FF6B00] focus:ring-2 focus:ring-orange-100"
                  disabled={!hasJobs && isLoadingJobs}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {([['area', 'Área'], ['team', 'Time'], ['manager', 'Hiring Manager'], ['recruiter', 'Recruiter']] as const).map(([key, label]) => {
                  const options = new Map<string, string>()
                  jobs.forEach(job => {
                    if (key === 'area') job.areas.forEach(value => options.set(value, hardcodedAreaOptions.find(area => area.value === value)?.label ?? value))
                    if (key === 'team') job.teams.forEach(value => options.set(value, value))
                    if (key === 'manager' && job.responsibleSub) options.set(job.responsibleSub, job.responsibleName || 'Nome indisponível')
                    if (key === 'recruiter' && job.recruiterSub) options.set(job.recruiterSub, job.recruiterName || 'Nome indisponível')
                  })
                  return <label key={key} className="block text-sm font-semibold text-gray-700">{label}<select value={filters[key]} onChange={event => onFilterChange(key, event.target.value)} className="mt-2 w-full rounded-lg border-2 border-gray-200 bg-white p-2 font-normal"><option value="">Todos</option>{Array.from(options).sort((a, b) => a[1].localeCompare(b[1], 'pt-BR')).map(([value, name]) => <option key={value} value={value}>{name}{(key === 'manager' || key === 'recruiter') && Array.from(options.values()).filter(item => item === name).length > 1 ? ` (${value})` : ''}</option>)}</select></label>
                })}
              </div>
              <button type="button" onClick={onClearFilters} className="w-fit text-sm font-semibold text-orange-700 underline">Limpar busca e filtros</button>
              <div className="flex flex-wrap gap-2" aria-label="Filtrar vagas por situação">
                {([ ["open", "Abertas"], ["closed", "Encerradas"], ["all", "Todas"] ] as const).map(([value, label]) => (
                  <button key={value} type="button" aria-pressed={jobStatusFilter === value}
                    onClick={() => onJobStatusFilterChange(value)}
                    className={`rounded-full border px-4 py-2 text-sm font-semibold ${jobStatusFilter === value ? "border-[#FF6B00] bg-orange-50 text-[#C44E00]" : "border-gray-300 text-gray-600"}`}>
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {isLoadingJobs ? (
              <p className="mt-3 text-sm font-medium text-gray-600">Carregando vagas...</p>
            ) : null}

            {!isLoadingJobs && hasJobs ? (
              <p className="mt-3 text-sm font-medium text-gray-600">
                {filteredJobs.length} vaga{filteredJobs.length === 1 ? "" : "s"} encontrada{filteredJobs.length === 1 ? "" : "s"}.
              </p>
            ) : null}

            {hasSearchResults ? (
              <div className="mt-4 space-y-4">
                <div className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
                  {visibleJobs.map((job) => {
                    const isActive = job.jobGuid === selectedJobGuid
                    return (
                      <button
                        key={job.jobGuid}
                        type="button"
                        onClick={() => onJobSelect(job.jobGuid ?? "")}
                        className={`rounded-lg border-2 p-4 text-left shadow-sm transition ${
                          isActive
                            ? "border-[#FF6B00] bg-orange-50"
                            : "border-gray-200 bg-white hover:border-[#FF6B00]"
                        }`}
                        aria-pressed={isActive}
                      >
                        <p className="text-sm font-semibold text-[#FF6B00]">{job.company}</p>
                        <p className="mt-1 text-base font-semibold text-black">{job.title}</p>
                        <span className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${job.status === "Encerrada" ? "bg-gray-100 text-gray-700" : "bg-green-50 text-green-700"}`}>{job.status}</span>
                        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-gray-600">
                          <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" />{job.location}</span>
                          <span className="inline-flex items-center gap-1"><Briefcase className="size-3.5" />{job.workType}</span>
                        </div>
                        <div className="mt-4 grid gap-2 text-xs text-gray-600 sm:grid-cols-2">
                          <span><strong>Time:</strong> {job.team}</span><span><strong>Criado por:</strong> {job.createdBy}</span>
                          <span><strong>Data:</strong> {job.createdAt}</span><span><strong>Salário:</strong> {job.salaryRange}</span>
                        </div>
                        <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-gray-600">{job.description}</p>
                        <p className="mt-3 truncate text-xs font-medium text-gray-500">Relatório: {job.reportUrl}</p>
                      </button>
                    )
                  })}
                </div>

                {pageCount > 1 ? (
                  <div className="flex items-center justify-between rounded-lg border-2 border-gray-200 bg-white p-3">
                    <button
                      type="button"
                      onClick={() => onPageChange(currentPage - 1)}
                      disabled={currentPage === 1}
                      className="inline-flex items-center gap-2 rounded-lg border-2 border-gray-300 px-4 py-2 text-sm font-semibold text-gray-600 transition hover:border-[#FF6B00] hover:text-[#FF6B00] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <ChevronLeft className="size-4" />
                      Anterior
                    </button>
                    <span className="text-sm font-semibold text-gray-700">
                      Pagina {currentPage} de {pageCount}
                    </span>
                    <button
                      type="button"
                      onClick={() => onPageChange(currentPage + 1)}
                      disabled={currentPage === pageCount}
                      className="inline-flex items-center gap-2 rounded-lg border-2 border-gray-300 px-4 py-2 text-sm font-semibold text-gray-600 transition hover:border-[#FF6B00] hover:text-[#FF6B00] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Proxima
                      <ChevronRight className="size-4" />
                    </button>
                  </div>
                ) : null}
              </div>
            ) : null}
          </section>

          {currentJob && hasSearchResults ? (
            <section className="min-w-0 rounded-lg border-2 border-gray-200 bg-white p-4 shadow-sm">
              <CompanyJobResponsible key={`${currentJob.jobGuid}-${currentJob.responsibleVersion}`} job={currentJob} onChanged={onResponsibleChanged} />
              <div className="mt-4">
              {currentJob.status !== "Encerrada" ? (
                <div className="mb-4 flex flex-wrap items-end justify-between gap-3 border-b border-gray-200 pb-4">
                  <div className="min-w-60 flex-1">
                    <label htmlFor="close-job-reason" className="mb-1 block text-sm font-semibold text-gray-700">Motivo do encerramento (opcional)</label>
                    <input id="close-job-reason" maxLength={1000} value={closeReasonDraft} onChange={(event) => onCloseReasonChange(event.currentTarget.value)} className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm" placeholder="Registre o motivo, se desejar" />
                  </div>
                  <button type="button" onClick={onCloseJob} disabled={isClosingJob || currentJob.permissions?.encerrar === false} className="rounded-md bg-red-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{isClosingJob ? "Encerrando..." : "Encerrar vaga"}</button>
                </div>
              ) : (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-4 rounded-md bg-gray-50 p-4 text-sm text-gray-700"><div><strong>Vaga encerrada.</strong>{currentJob.closeReason ? <p className="mt-1">Motivo: {currentJob.closeReason}</p> : <p className="mt-1">Nenhum motivo informado.</p>}</div><button type="button" onClick={onReopenJob} disabled={currentJob.permissions?.reabrir === false} className="rounded-lg bg-orange-600 px-4 py-2 font-semibold text-white">Reabrir vaga</button></div>
              )}
              <p className="mb-3 text-sm text-slate-500">Ciclo atual: {currentJob.cycle ?? 1}</p>
              {currentJob.status === "Encerrada" ? <p role="status" className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">Esta vaga está encerrada. A movimentação de candidatos está bloqueada. Reabra para receber novas candidaturas. Participantes de ciclos anteriores permanecem somente para consulta.</p> : null}
              {closeJobFeedback ? <p role="status" className="mb-3 text-sm text-slate-700">{closeJobFeedback}</p> : null}
              </div>
            </section>
          ) : null}
          </div>

          {jobsError ? (
            <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive">
              {jobsError}
            </div>
          ) : null}

          {!jobsError && !isLoadingJobs && !hasJobs ? (
            <div className="rounded-lg border-2 border-dashed border-gray-200 bg-white p-10 text-center text-sm text-gray-600">
              Nenhuma vaga disponivel no momento para acompanhar candidaturas.
            </div>
          ) : null}

          {!jobsError && hasJobs && !hasSearchResults ? (
            <div className="rounded-lg border-2 border-dashed border-gray-200 bg-white p-10 text-center text-sm text-gray-600">
              Nenhuma vaga encontrada para os filtros selecionados.
            </div>
          ) : null}

          {currentJob && hasSearchResults ? (
            <section className="rounded-lg border-2 border-gray-200 bg-white p-4 shadow-sm">
              {board}
              <CompanyJobHistory key={`history-${currentJob.jobGuid}-${currentJob.status}-${currentJob.cycle}`} jobGuid={currentJob.jobGuid ?? ''} />
            </section>
          ) : null}
        </div>
      </main>
    </div>
  )
}

/** Only https URLs become links; anything else (javascript:, data:, http:, invalid) is shown as plain text. */
export function CandidateLinkedin({ url }: { url?: string | null }) {
  if (!url) return <p className="text-sm font-medium text-gray-700">Nao informado</p>
  let isHttps = false
  try { isHttps = new URL(url).protocol === "https:" } catch { isHttps = false }
  if (!isHttps) return <p className="break-all text-sm font-medium text-gray-700">{url}</p>
  return (
    <a href={url} target="_blank" rel="noreferrer" className="break-all text-sm font-medium text-blue-700 underline decoration-blue-300 underline-offset-2 hover:text-blue-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
      {url}
    </a>
  )
}

export function CompanyApplicationsPage({ companyUserId, accountLabel }: { companyUserId: string; accountLabel?: string }) {
  const [notificationTarget, setNotificationTarget] = useState<{ jobId: string; jobTitle: string; cycle: number; candidateId?: string; close: boolean } | null>(null)
  const [reopenTarget, setReopenTarget] = useState<CompanyApplicationsJob | null>(null)
  const [candidateSequence, setCandidateSequence] = useState<Application[]>([])
  const modalContentRef = useRef<HTMLDivElement>(null)
  const [selectedCandidate, setSelectedCandidate] = useState<Application | null>(null)
  const [selectedJobGuid, setSelectedJobGuid] = useState("")
  const [searchQuery, setSearchQuery] = useState("")
  const [filters, setFilters] = useState<Record<string, string>>({ area: "", team: "", manager: "", recruiter: "" })
  const [currentPage, setCurrentPage] = useState(1)
  const [jobs, setJobs] = useState<CompanyApplicationsJob[]>([])
  const [isLoadingJobs, setIsLoadingJobs] = useState(false)
  const [jobsError, setJobsError] = useState<string | null>(null)
  const [candidateOverrides, setCandidateOverrides] = useState<Record<string, Partial<Application>>>({})
  const [candidateNotesDraft, setCandidateNotesDraft] = useState("")
  const [conflictingNote, setConflictingNote] = useState<string | null>(null)
  const [reviewedConflict, setReviewedConflict] = useState(false)
  const [isSavingCandidateNote, setIsSavingCandidateNote] = useState(false)
  const [candidateNoteFeedback, setCandidateNoteFeedback] = useState<{
    type: "success" | "error"
    message: string
  } | null>(null)
  const [cvDownloadError, setCvDownloadError] = useState<string | null>(null)
  const [isDownloadingCv, setIsDownloadingCv] = useState(false)
  const [isAdvancingCandidate, setIsAdvancingCandidate] = useState(false)
  const [candidateStatusConflict, setCandidateStatusConflict] = useState(false)
  const advancingCandidateRef = useRef(false)
  const [candidateStatusError, setCandidateStatusError] = useState<string | null>(null)
  const previousSelectedCandidateId = useRef<string | null>(null)
  const [candidateCounts, setCandidateCounts] = useState<CandidateCountState>({
    totalCandidates: 0,
    byJobId: {},
    status: "idle",
  })
  const [jobStatusFilter, setJobStatusFilter] = useState<"open" | "closed" | "all">("open")
  const [closeReasonDraft, setCloseReasonDraft] = useState("")
  const [isClosingJob, setIsClosingJob] = useState(false)
  const [closeJobFeedback, setCloseJobFeedback] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    async function loadJobs() {
      setIsLoadingJobs(true)
      setJobsError(null)

      try {
        const response = await fetch("/api/jobs/mine", { cache: "no-store" })
        if (!response.ok) {
          throw new Error(`Falha ao buscar vagas (${response.status}).`)
        }

        const payload: unknown = await response.json()
        const normalizedJobs = extractJobItems(payload)
          .map((item, index) => normalizeCompanyJob(item, index))
          .filter((job): job is CompanyApplicationsJob => job !== null)

        if (active) {
          setJobs(normalizedJobs)
        }
      } catch (error) {
        if (active) {
          setJobs([])
          setJobsError(
            error instanceof Error ? error.message : "Nao foi possivel carregar as vagas no momento.",
          )
        }
      } finally {
        if (active) {
          setIsLoadingJobs(false)
        }
      }
    }

    void loadJobs()

    return () => {
      active = false
    }
  }, [])

  const filteredByStatusJobs = useMemo(() => jobs.filter((job) => jobStatusFilter === "all"
    || (jobStatusFilter === "closed" ? job.status === "Encerrada" : job.status !== "Encerrada")), [jobs, jobStatusFilter])

  useEffect(() => {
    const jobGuids = jobs
      .map((job) => job.jobGuid?.trim())
      .filter((guid): guid is string => Boolean(guid))

    if (jobGuids.length === 0) {
      setCandidateCounts({ totalCandidates: 0, byJobId: {}, status: "idle" })
      return
    }

    let active = true
    setCandidateCounts((previous) => ({ ...previous, status: "loading" }))

    fetchCandidatesByJobGuids(jobGuids)
      .then((payload) => {
        if (!active) {
          return
        }

        setCandidateCounts({
          ...deriveCandidateMetrics(payload, jobs),
          status: "ready",
        })
      })
      .catch((fetchError) => {
        console.error("Erro ao buscar contagem de candidatos:", fetchError)
        if (!active) {
          return
        }

        setCandidateCounts({ totalCandidates: 0, byJobId: {}, status: "error" })
      })

    return () => {
      active = false
    }
  }, [jobs])



  const {
    filteredJobs,
    visibleJobs,
    filteredCandidateTotal,
    resolvedSelectedJobGuid,
    pageCount,
    resolvedCurrentPage,
  } = useMemo(
    () =>
      deriveCompanyApplicationsState(
        filterCompanyJobs(filteredByStatusJobs, filters),
        searchQuery,
        selectedJobGuid,
        candidateCounts.byJobId,
        currentPage,
      ),
    [filteredByStatusJobs, searchQuery, selectedJobGuid, candidateCounts.byJobId, currentPage, filters],
  )

  useEffect(() => {
    const index = filteredJobs.findIndex(job => job.jobGuid === resolvedSelectedJobGuid)
    setCurrentPage(index < 0 ? 1 : Math.floor(index / COMPANY_APPLICATIONS_PAGE_SIZE) + 1)
  // Recalculate only when filter criteria change, preserving manual pagination.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, filters, jobStatusFilter])

  useEffect(() => {
    if (resolvedSelectedJobGuid !== selectedJobGuid) {
      setSelectedCandidate(null)
      setCandidateSequence([])
    }
    if (resolvedSelectedJobGuid !== selectedJobGuid) {
      setSelectedJobGuid(resolvedSelectedJobGuid)
    }
  }, [resolvedSelectedJobGuid, selectedJobGuid])

  useEffect(() => {
    if (resolvedCurrentPage !== currentPage) {
      setCurrentPage(resolvedCurrentPage)
    }
  }, [resolvedCurrentPage, currentPage])

  const currentJob = useMemo(
    () => filteredByStatusJobs.find((job) => job.jobGuid === resolvedSelectedJobGuid) ?? null,
    [filteredByStatusJobs, resolvedSelectedJobGuid],
  )

  useEffect(() => { setCloseReasonDraft(""); setCloseJobFeedback(null) }, [currentJob?.jobGuid])

  const handleCloseJob = async () => {
    if (!currentJob?.jobGuid) return
    setIsClosingJob(true)
    setCloseJobFeedback(null)
    try {
      const updated = await closeCompanyJob(currentJob.jobGuid, closeReasonDraft, currentJob.cycle ?? 1)
      const closedJob = { ...currentJob, permissions: updated.permissoes ?? { ...currentJob.permissions, editar: false, encerrar: false, reabrir: true, operarPipeline: false }, status: "Encerrada", cycle: updated.ciclo_atual ?? currentJob.cycle ?? 1, closeReason: updated.motivo_encerramento ?? closeReasonDraft }
      setJobs((previous) => previous.map((job) => job.jobGuid === currentJob.jobGuid ? closedJob : job))
      setSelectedCandidate(null)
      setCandidateOverrides({})
      setJobStatusFilter("closed")
      setCloseJobFeedback("Vaga encerrada com sucesso.")
    } catch (error) {
      setCloseJobFeedback(error instanceof Error ? error.message : "Não foi possível encerrar a vaga.")
      throw error
    } finally { setIsClosingJob(false) }
  }

  const handleReopenJob = async () => {
    if (!reopenTarget?.jobGuid) return
    const updated = await reopenCompanyJob(reopenTarget.jobGuid, reopenTarget.cycle ?? 1)
    setJobs(previous => previous.map(job => job.jobGuid === reopenTarget.jobGuid
      ? { ...job, permissions: updated.permissoes ?? { ...job.permissions, editar: true, encerrar: true, reabrir: false, operarPipeline: true }, status: 'Aberto', cycle: updated.ciclo_atual, closeReason: undefined } : job))
    setJobStatusFilter('open')
    setSelectedJobGuid(reopenTarget.jobGuid)
    setSelectedCandidate(null)
    setCandidateOverrides({})
    setCloseJobFeedback('Vaga reaberta com sucesso. Um novo ciclo de candidaturas foi iniciado.')
  }

  const hydratedSelectedCandidate = useMemo(() => {
    if (!selectedCandidate) {
      return null
    }

    return {
      ...selectedCandidate,
      ...(candidateOverrides[selectedCandidate.id] ?? {}),
    }
  }, [candidateOverrides, selectedCandidate])

  useEffect(() => {
    const currentCandidateId = hydratedSelectedCandidate?.id ?? null
    setCvDownloadError(null)
    setConflictingNote(null)
    setReviewedConflict(false)
    modalContentRef.current?.scrollTo?.(0, 0)
    setCandidateNotesDraft(hydratedSelectedCandidate?.notes ?? "")
    if (shouldClearCandidateNoteFeedback(previousSelectedCandidateId.current, currentCandidateId)) {
      setCandidateNoteFeedback(null)
    }
    previousSelectedCandidateId.current = currentCandidateId
  }, [hydratedSelectedCandidate?.id, hydratedSelectedCandidate?.notes])

  useEffect(() => {
    setCandidateStatusError(null)
    setCandidateStatusConflict(false)
  }, [hydratedSelectedCandidate?.id])

  const handleSaveCandidateNote = async () => {
    if (!hydratedSelectedCandidate || currentJob?.permissions?.operarPipeline === false || hydratedSelectedCandidate.somenteLeitura || currentJob?.status === 'Encerrada') {
      return
    }

    if (!hydratedSelectedCandidate.recordId) {
      setCandidateNoteFeedback({
        type: "error",
        message: "Nao foi possivel identificar o candidato para salvar a anotacao.",
      })
      return
    }

    if (conflictingNote !== null && !reviewedConflict) return
    setIsSavingCandidateNote(true)
    setCandidateNoteFeedback(null)

    try {
      const result = await updateCandidateNotes(
        hydratedSelectedCandidate.recordId,
        candidateNotesDraft,
        currentJob?.companyId ? hydratedSelectedCandidate.versaoAnotacao ?? 0 : undefined,
      )

      const nextFields: Partial<Application> = {
        recordId: result.id ?? hydratedSelectedCandidate.recordId,
        notes: result.notes,
        versaoAnotacao: result.version,
        atualizadoEm: result.updatedAt ?? hydratedSelectedCandidate.atualizadoEm,
      }

      setCandidateOverrides((previous) => ({
        ...previous,
        [hydratedSelectedCandidate.id]: {
          ...(previous[hydratedSelectedCandidate.id] ?? {}),
          ...nextFields,
        },
      }))

      setSelectedCandidate((previous) =>
        previous && previous.id === hydratedSelectedCandidate.id
          ? { ...previous, ...nextFields }
          : previous,
      )

      setCandidateNoteFeedback({
        type: "success",
        message: "Anotacao salva com sucesso.",
      })
    } catch (error) {
      if (error instanceof CandidateNoteConflictError) {
        const response = await fetch(`/api/candidates/${encodeURIComponent(hydratedSelectedCandidate.recordId)}`, { cache: "no-store" }).catch(() => null)
        if (response?.ok) {
          const payload = await response.json()
          setConflictingNote(payload.data.anotacoes ?? "")
          setReviewedConflict(false)
          setCandidateOverrides(previous => ({ ...previous, [hydratedSelectedCandidate.id]: { ...previous[hydratedSelectedCandidate.id], versaoAnotacao: payload.data.versao_anotacao ?? 0 } }))
        }
      }
      setCandidateNoteFeedback({
        type: "error",
        message: error instanceof Error ? error.message : "Nao foi possivel salvar a anotacao.",
      })
    } finally {
      setIsSavingCandidateNote(false)
    }
  }

  const handleDownloadCv = async () => {
    if (!hydratedSelectedCandidate || !companyUserId || !(currentJob?.permissions?.baixarCv ?? currentJob?.ownerSub === companyUserId)) return
    setIsDownloadingCv(true)
    setCvDownloadError(null)
    try {
      const downloadUrl = await getCandidateCvDownloadUrl(hydratedSelectedCandidate.recordId ?? hydratedSelectedCandidate.id)
      window.location.assign(downloadUrl)
    } catch (error) {
      setCvDownloadError(error instanceof Error ? error.message : 'Não foi possível baixar o currículo.')
    } finally { setIsDownloadingCv(false) }
  }

  const handleCandidateStatusChange = async (application: Application, status: ApplicationStatus, sourceStatus?: ApplicationStatus) => {
    if (currentJob?.permissions?.operarPipeline === false || currentJob?.status === 'Encerrada' || application.somenteLeitura) throw new Error('Esta candidatura está disponível somente para consulta.')
    if (!application.recordId) {
      throw new Error("Nao foi possivel identificar o candidato para atualizar a etapa.")
    }

    const result = await updateCandidateStatus(application.recordId, status, sourceStatus)
    const nextFields: Partial<Application> = {
      recordId: result.id ?? application.recordId,
      status: mapApiStatusToBoardStatus(result.status),
      atualizadoEm: result.updatedAt ?? application.atualizadoEm,
    }

    setCandidateOverrides((previous) => ({
      ...previous,
      [application.id]: {
        ...(previous[application.id] ?? {}),
        ...nextFields,
      },
    }))

    setSelectedCandidate((previous) =>
      previous && previous.id === application.id ? { ...previous, ...nextFields } : previous,
    )
  }

  const currentStageIndex = boardColumns.findIndex(column => column.id === hydratedSelectedCandidate?.status)
  const nextStage = currentStageIndex >= 0 && currentStageIndex < boardColumns.findIndex(column => column.id === "contratado") ? boardColumns[currentStageIndex + 1] : undefined
  const canAdvanceCandidate = Boolean(nextStage && currentJob?.permissions?.operarPipeline !== false && currentJob?.status !== "Encerrada" && !hydratedSelectedCandidate?.somenteLeitura)

  const handleAdvanceCandidate = async () => {
    if (!canAdvanceCandidate || !hydratedSelectedCandidate || !nextStage || advancingCandidateRef.current) return
    advancingCandidateRef.current = true
    setIsAdvancingCandidate(true)
    setCandidateStatusError(null)
    try {
      await handleCandidateStatusChange(hydratedSelectedCandidate, nextStage.id, mapApiStatusToBoardStatus(hydratedSelectedCandidate.status))
    } catch (error) {
      if (error && typeof error === "object" && "status" in error && error.status === 409) setCandidateStatusConflict(true)
      setCandidateStatusError(error instanceof Error ? error.message : "Não foi possível avançar a candidatura.")
    } finally {
      advancingCandidateRef.current = false
      setIsAdvancingCandidate(false)
    }
  }

  const selectedCandidateIndex = candidateSequence.findIndex(candidate => candidate.id === selectedCandidate?.id)
  const nextCandidate = selectedCandidateIndex >= 0 ? candidateSequence[selectedCandidateIndex + 1] : undefined

  const board = currentJob ? (
    <ApplicationBoardFromApi
      key={`${currentJob.jobGuid}-${currentJob.status}-${currentJob.cycle}`}
      guidVaga={currentJob.jobGuid ?? ""}
      colunas={boardColumns}
      draggable={currentJob.status !== "Encerrada" && currentJob.permissions?.operarPipeline !== false}
      applicationOverrides={candidateOverrides}
      onStatusChange={currentJob.status === "Encerrada" || currentJob.permissions?.operarPipeline === false ? undefined : handleCandidateStatusChange}
      onApplicationSelect={(application, candidates) => { setCandidateSequence(candidates); setSelectedCandidate(application) }}
    />
  ) : null

  return (
    <>
      <CompanyApplicationsView
        accountLabel={accountLabel}
        jobs={jobs}
        filteredJobs={filteredJobs}
        visibleJobs={visibleJobs}
        searchQuery={searchQuery}
        filters={filters}
        onFilterChange={(key, value) => setFilters(previous => ({ ...previous, [key]: value }))}
        onClearFilters={() => { setSearchQuery(""); setFilters({ area: "", team: "", manager: "", recruiter: "" }) }}
        selectedJobGuid={resolvedSelectedJobGuid}
        currentPage={resolvedCurrentPage}
        pageCount={pageCount}
        currentJob={currentJob}
        filteredCandidateTotal={filteredCandidateTotal}
        candidateCounts={candidateCounts}
        isLoadingJobs={isLoadingJobs}
        jobsError={jobsError}
        onSearchChange={(event) => setSearchQuery(event.currentTarget.value)}
        onJobSelect={(jobGuid) => {
          setSelectedJobGuid(jobGuid)
          setSelectedCandidate(null)
        }}
        onResponsibleChanged={updated => { const normalized = normalizeCompanyJob(updated, 0); if (normalized) setJobs(previous => previous.map(job => job.jobGuid === normalized.jobGuid ? normalized : job)) }}
        onPageChange={setCurrentPage}
        board={board}
        jobStatusFilter={jobStatusFilter}
        onJobStatusFilterChange={setJobStatusFilter}
        onCloseJob={() => { if (currentJob?.jobGuid) setNotificationTarget({ jobId: currentJob.jobGuid, jobTitle: currentJob.title, cycle: currentJob.cycle ?? 1, close: true }) }}
        onReopenJob={() => { if (currentJob) setReopenTarget(currentJob) }}
        isClosingJob={isClosingJob}
        closeReasonDraft={closeReasonDraft}
        onCloseReasonChange={setCloseReasonDraft}
        closeJobFeedback={closeJobFeedback}
      />

      {reopenTarget ? <ReopenJobDialog title={reopenTarget.title} onConfirm={handleReopenJob} onClose={() => setReopenTarget(null)} /> : null}
      {notificationTarget ? <CandidateNotificationDialog
        jobId={notificationTarget.jobId} jobTitle={notificationTarget.jobTitle} candidateId={notificationTarget.candidateId}
        cycle={notificationTarget.cycle}
        closeJob={notificationTarget.close ? handleCloseJob : undefined} onClose={() => setNotificationTarget(null)}
      /> : null}
      {hydratedSelectedCandidate ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div ref={modalContentRef} role="dialog" aria-modal="true" aria-label="Informações do candidato" className="max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-2xl border-2 border-gray-200 bg-white p-6 shadow-xl sm:p-8">
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-widest text-[#FF6B00]">ATS</p>
                <h2 className="mt-1 text-2xl font-semibold text-black">
                  {fallback(hydratedSelectedCandidate.nome)}
                </h2>
                <p className="text-sm text-gray-600">{fallback(hydratedSelectedCandidate.cargo)}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={currentJob?.permissions?.enviarEmail === false} onClick={() => { if (currentJob?.jobGuid && currentJob.permissions?.enviarEmail !== false) setNotificationTarget({ jobId: currentJob.jobGuid, jobTitle: currentJob.title, cycle: hydratedSelectedCandidate.ciclo ?? 1, candidateId: hydratedSelectedCandidate.recordId ?? hydratedSelectedCandidate.id, close: false }) }} className="rounded-lg border-2 border-orange-300 px-3 py-1 text-xs font-semibold">Enviar e-mail</button>
              <button type="button" disabled={!nextCandidate || isSavingCandidateNote || isAdvancingCandidate} onClick={() => { if (nextCandidate) setSelectedCandidate(nextCandidate) }} className="rounded-lg border-2 border-gray-300 px-3 py-1 text-xs font-semibold disabled:opacity-50">Próximo candidato</button>
              <button
                type="button"
                onClick={() => setSelectedCandidate(null)}
                disabled={isAdvancingCandidate}
                className="rounded-lg border-2 border-gray-300 px-3 py-1 text-xs font-semibold text-gray-600 transition hover:border-[#FF6B00] hover:text-[#FF6B00]"
              >
                Fechar
              </button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2 space-y-3">
                <div className="flex flex-wrap items-start gap-3">
                  <a href={`/empresa/candidaturas/${encodeURIComponent(hydratedSelectedCandidate.recordId ?? hydratedSelectedCandidate.id)}`} className="rounded-lg bg-[#FF6B00] px-5 py-3 text-sm font-semibold text-white">Ver mais detalhes</a>
                  {hydratedSelectedCandidate.hasCv && (currentJob?.permissions?.baixarCv ?? currentJob?.ownerSub === companyUserId) ? (
                    <div>
                      <div className="flex flex-wrap gap-3">
                        <button type="button" onClick={handleDownloadCv} disabled={isDownloadingCv} className="rounded-lg bg-[#FF6B00] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
                          {isDownloadingCv ? 'Preparando download...' : 'Baixar CV'}
                        </button>
                        {hydratedSelectedCandidate.cvFilename?.toLowerCase().endsWith('.pdf') ? (
                          <a href={`/api/candidates/${encodeURIComponent(hydratedSelectedCandidate.recordId ?? hydratedSelectedCandidate.id)}/cv-download?view=inline`} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-orange-600 px-4 py-2 text-sm font-semibold text-orange-700">
                            Visualizar CV
                          </a>
                        ) : null}
                      </div>
                      {!hydratedSelectedCandidate.cvFilename?.toLowerCase().endsWith('.pdf') ? (
                        <p className="mt-2 text-sm text-gray-600">Este currículo está em formato Word e não pode ser visualizado no navegador. Use Baixar CV para abrir o arquivo.</p>
                      ) : null}
                      {cvDownloadError ? <p role="alert" className="mt-2 text-sm text-red-700">{cvDownloadError}</p> : null}
                    </div>
                  ) : null}
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <p className="text-sm font-medium">Etapa atual · {boardColumns[currentStageIndex]?.titulo}</p>
                  {canAdvanceCandidate && nextStage ? <button type="button" onClick={handleAdvanceCandidate} disabled={isAdvancingCandidate || isSavingCandidateNote || candidateStatusConflict} className="rounded-lg bg-[#FF6B00] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
                    {isAdvancingCandidate ? "Avançando..." : `Avançar para ${nextStage.titulo}`}
                  </button> : null}
                </div>
                {candidateStatusError ? <p role="alert" className="text-sm text-red-700">{candidateStatusError}</p> : null}
              </div>
              <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Email</p>
                {hydratedSelectedCandidate.email ? (
                  <a href={`mailto:${hydratedSelectedCandidate.email}`} className="break-all text-sm font-medium text-blue-700 underline decoration-blue-300 underline-offset-2 hover:text-blue-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                    {hydratedSelectedCandidate.email}
                  </a>
                ) : <p className="text-sm font-medium text-gray-700">Nao informado</p>}
              </div>
              <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Telefone</p>
                <p className="text-sm font-medium text-gray-700">{fallback(hydratedSelectedCandidate.telefone)}</p>
              </div>
              <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Modelo de trabalho</p>
                <p className="text-sm font-medium text-gray-700">{fallback(hydratedSelectedCandidate.modeloTrabalho)}</p>
              </div>
              <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Senioridade</p>
                <p className="text-sm font-medium text-gray-700">{fallback(hydratedSelectedCandidate.senioridade)}</p>
              </div>
              <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Experiencia</p>
                <p className="text-sm font-medium text-gray-700">{fallback(hydratedSelectedCandidate.experiencia)}</p>
              </div>
              <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">LinkedIn</p>
                <CandidateLinkedin url={hydratedSelectedCandidate.linkedinUrl} />
              </div>
              <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Localizacao</p>
                <p className="text-sm font-medium text-gray-700">{fallback([hydratedSelectedCandidate.cidade, hydratedSelectedCandidate.estado].filter(Boolean).join("/"))}</p>
              </div>
            </div>

            <section className="mt-6 rounded-lg border border-gray-200 bg-gray-50 p-4 sm:p-5">
              <h3 className="text-sm font-semibold text-gray-900">Experiencia profissional</h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  ["Empresa atual", hydratedSelectedCandidate.empresaAtual],
                  ["Setor atual", hydratedSelectedCandidate.setorAtual],
                  ["Time atual", hydratedSelectedCandidate.timeAtual],
                  ["Salario atual", hydratedSelectedCandidate.salarioAtual],
                  ["Beneficios", hydratedSelectedCandidate.beneficiosAtuais?.join(", ")],
                  ["Industrias de interesse", hydratedSelectedCandidate.industriaInteresse?.join(", ")],
                ].map(([label, value]) => (
                  <div key={label}>
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</p>
                    <p className="mt-1 whitespace-pre-wrap break-words text-sm text-gray-700">{fallback(value)}</p>
                  </div>
                ))}
              </div>
            </section>

            {hydratedSelectedCandidate.skills?.length ? <div className="mt-6 rounded-lg border border-gray-200 bg-gray-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Skills</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {(hydratedSelectedCandidate.skills?.length
                  ? hydratedSelectedCandidate.skills
                  : []
                ).map((skill) => (
                  <span
                    key={skill}
                    className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-gray-700 ring-1 ring-gray-200"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div> : null}

            <section className="mt-6 rounded-lg border border-gray-200 bg-gray-50 p-4 sm:p-5">
              <h3 className="text-sm font-semibold text-gray-900">Preferencias profissionais</h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  ["Pretensao salarial", hydratedSelectedCandidate.pretensaoSalarial],
                  ["Tipos de contratacao", hydratedSelectedCandidate.tipoContratacao?.join(", ")],
                  ["Areas", hydratedSelectedCandidate.areaPreferencia?.join(", ")],
                  ["Setores", hydratedSelectedCandidate.setoresPreferencia?.join(", ")],
                  ["Times", hydratedSelectedCandidate.timesPreferencia?.join(", ")],
                  ["Senioridades", hydratedSelectedCandidate.senioridadePreferencia?.join(", ")],
                  ["Disponibilidade para viagens", hydratedSelectedCandidate.viagemTrabalho],
                  ["Idiomas", hydratedSelectedCandidate.idiomas?.join(", ")],
                ].map(([label, value]) => (
                  <div key={label}>
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</p>
                    <p className="mt-1 whitespace-pre-wrap break-words text-sm text-gray-700">{fallback(value)}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="mt-6 grid gap-4 lg:grid-cols-2">
              <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 sm:p-5">
                <h3 className="text-sm font-semibold text-gray-900">Sobre o candidato</h3>
                <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-gray-700">{fallback(hydratedSelectedCandidate.sobreVoce)}</p>
              </div>
              <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 sm:p-5">
                <h3 className="text-sm font-semibold text-gray-900">Mensagem para a empresa</h3>
                <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-gray-700">{fallback(hydratedSelectedCandidate.mensagemEmpresa)}</p>
              </div>
            </section>

            {hydratedSelectedCandidate.historico?.map(event => <p key={`${event.tipo}-${event.ciclo}`} className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">{event.mensagem}</p>)}
            <div className="mt-6 rounded-lg border border-gray-200 bg-gray-50 p-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Anotacoes do recruiter</p>
                  <p className="mt-1 text-sm text-gray-600">
                    {currentJob?.permissions?.operarPipeline === false || hydratedSelectedCandidate.somenteLeitura || currentJob?.status === 'Encerrada'
                      ? 'Anotação interna preservada neste ciclo. Disponível somente para consulta.'
                      : 'Esse texto fica vinculado ao candidato desta vaga e pode ser atualizado depois.'}
                  </p>
                </div>
                {hydratedSelectedCandidate.atualizadoEm ? (
                  <span className="text-xs text-gray-500">
                    Atualizado em {hydratedSelectedCandidate.atualizadoEm}
                  </span>
                ) : null}
              </div>

              <textarea
                value={candidateNotesDraft}
                onChange={(event) => setCandidateNotesDraft(event.target.value)}
                disabled={currentJob?.permissions?.operarPipeline === false || isAdvancingCandidate || currentJob?.status === "Encerrada" || hydratedSelectedCandidate.somenteLeitura}
                rows={5}
                placeholder="Registre observacoes sobre entrevista, proximos passos, riscos ou destaque do perfil."
                className="mt-4 w-full rounded-lg border-2 border-gray-200 bg-white px-4 py-3 text-sm text-gray-700 outline-none transition focus:border-[#FF6B00] focus:ring-2 focus:ring-orange-100"
              />

              {conflictingNote !== null ? <div className="rounded border border-amber-300 bg-amber-50 p-3 text-sm"><p className="font-semibold">Anotação atual</p><p className="whitespace-pre-wrap">{conflictingNote || "Sem anotação"}</p><label className="mt-3 flex items-center gap-2"><input type="checkbox" checked={reviewedConflict} onChange={event => setReviewedConflict(event.target.checked)} />Revisei a anotação atual e quero salvar meu rascunho.</label></div> : null}
              {candidateNoteFeedback ? (
                <div
                  className={`mt-3 rounded-lg px-4 py-3 text-sm ${
                    candidateNoteFeedback.type === "success"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-red-50 text-red-700"
                  }`}
                >
                  {candidateNoteFeedback.message}
                </div>
              ) : null}

              <div className="mt-4 flex justify-end">
                {currentJob?.permissions?.operarPipeline !== false && currentJob?.status !== "Encerrada" && !hydratedSelectedCandidate.somenteLeitura ? <button
                  type="button"
                  onClick={() => void handleSaveCandidateNote()}
                  disabled={(conflictingNote !== null && !reviewedConflict) || isSavingCandidateNote || isAdvancingCandidate}
                  className="rounded-lg bg-[#FF6B00] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#e66000] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSavingCandidateNote ? "Salvando..." : "Salvar anotacao"}
                </button> : <span className="text-sm text-gray-600">Somente consulta: ciclo encerrado.</span>}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}
