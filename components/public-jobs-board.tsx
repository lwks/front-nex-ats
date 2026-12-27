"use client"

import Link from "next/link"
import { useCallback, useDeferredValue, useEffect, useMemo, useState } from "react"
import {
  Briefcase,
  Clock3,
  Filter,
  MapPin,
  Search,
  Sparkles,
  X,
} from "lucide-react"

import { filterJobBoardJobs, mergeJobBoardJobs, type JobBoardJob } from "@/lib/job-board"
import { sharedJobPath } from "@/lib/job-share"
import { cn } from "@/lib/utils"
import { fetchPublicJobsPage } from "@/services/public-jobs-service"
import { PublicJobsHeader } from "@/components/public-jobs-header"

const INITIAL_PAGE_LIMIT = 6
const EMPTY_INITIAL_JOBS: JobBoardJob[] = []
const HOW_IT_WORKS = [
  {
    number: "01",
    title: "Encontre uma vaga",
    description: "Pesquise oportunidades por cargo, empresa, habilidade ou localidade.",
  },
  {
    number: "02",
    title: "Confira os detalhes",
    description: "Abra uma vaga para conhecer as informações publicadas antes de se candidatar.",
  },
  {
    number: "03",
    title: "Envie sua candidatura",
    description: "Preencha seus dados e envie a candidatura. Anexar o currículo é opcional.",
  },
] as const

export type PublicJobsBoardViewProps = {
  jobStatus?: 'open' | 'closed'
  onJobStatusChange?: (status: 'open' | 'closed') => void
  authenticatedUser?: string | null
  isCandidate?: boolean
  isCompany?: boolean
  notice?: "select-job" | null
  jobs: JobBoardJob[]
  query: string
  onQueryChange: (value: string) => void
  selectedJob: JobBoardJob | null
  onOpenJob: (job: JobBoardJob) => void
  onCloseJob: () => void
  onLoadMore: () => void
  isLoading: boolean
  isLoadingMore: boolean
  error: string | null
  hasMore: boolean
}

export function hasInitialPublicJobs(initialJobs?: JobBoardJob[]) {
  return (initialJobs?.length ?? 0) > 0
}

export function PublicJobsBoard(props: {
  initialJobs?: JobBoardJob[]; initialLastKey?: string | null; authenticatedUser?: string | null;
  isCandidate?: boolean; isCompany?: boolean; notice?: "select-job" | null
}) {
  const [jobStatus, setJobStatus] = useState<'open' | 'closed'>('open')
  const [query, setQuery] = useState('')
  return <PublicJobsResults key={jobStatus} {...props}
    initialJobs={jobStatus === 'open' ? props.initialJobs : undefined}
    initialLastKey={jobStatus === 'open' ? props.initialLastKey : null}
    jobStatus={jobStatus} onJobStatusChange={setJobStatus} query={query} setQuery={setQuery} />
}

function PublicJobsResults({
  query, setQuery,
  jobStatus, onJobStatusChange,
  initialJobs,
  initialLastKey = null,
  authenticatedUser = null,
  isCandidate = false,
  isCompany = false,
  notice = null,
}: {
  jobStatus: 'open' | 'closed'
  query: string
  setQuery: (value: string) => void
  onJobStatusChange: (status: 'open' | 'closed') => void
  initialJobs?: JobBoardJob[]
  initialLastKey?: string | null
  authenticatedUser?: string | null
  isCandidate?: boolean
  isCompany?: boolean
  notice?: "select-job" | null
}) {
  const resolvedInitialJobs = initialJobs ?? EMPTY_INITIAL_JOBS
  const hasInitialJobs = hasInitialPublicJobs(resolvedInitialJobs)
  const [jobs, setJobs] = useState<JobBoardJob[]>(resolvedInitialJobs)
  const [selectedJob, setSelectedJob] = useState<JobBoardJob | null>(null)
  const [lastKey, setLastKey] = useState<string | null>(initialLastKey)
  const [isLoading, setIsLoading] = useState(!hasInitialJobs)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (hasInitialJobs) {
      return
    }

    const controller = new AbortController()

    setIsLoading(true)
    setError(null)

    fetchPublicJobsPage({ limit: INITIAL_PAGE_LIMIT, status: jobStatus, signal: controller.signal })
      .then((page) => {
        setJobs(page.jobs)
        setLastKey(page.lastKey)
      })
      .catch((fetchError) => {
        if (fetchError instanceof DOMException && fetchError.name === "AbortError") {
          return
        }

        console.error("Erro ao carregar vagas públicas:", fetchError)
        setError("Não foi possível carregar as vagas no momento. Tente novamente em instantes.")
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      })

    return () => controller.abort()
  }, [hasInitialJobs, jobStatus])

  const handleLoadMore = () => {
    if (!lastKey || isLoadingMore) {
      return
    }

    setIsLoadingMore(true)
    setError(null)

    fetchPublicJobsPage({ limit: INITIAL_PAGE_LIMIT, lastKey, status: jobStatus })
      .then((page) => {
        setJobs((currentJobs) => mergeJobBoardJobs(currentJobs, page.jobs))
        setLastKey(page.lastKey)
      })
      .catch((fetchError) => {
        console.error("Erro ao carregar mais vagas:", fetchError)
        setError("Não foi possível carregar mais vagas agora. Tente novamente em instantes.")
      })
      .finally(() => {
        setIsLoadingMore(false)
      })
  }

  const handleQueryChange = (value: string) => {
    setQuery(value)
  }

  return (
    <PublicJobsBoardView
      jobStatus={jobStatus}
      onJobStatusChange={onJobStatusChange}
      authenticatedUser={authenticatedUser}
      isCandidate={isCandidate}
      isCompany={isCompany}
      notice={notice}
      jobs={jobs}
      query={query}
      onQueryChange={handleQueryChange}
      selectedJob={selectedJob}
      onOpenJob={setSelectedJob}
      onCloseJob={() => setSelectedJob(null)}
      onLoadMore={handleLoadMore}
      isLoading={isLoading}
      isLoadingMore={isLoadingMore}
      error={error}
      hasMore={Boolean(lastKey)}
    />
  )
}

export function PublicJobsBoardView({
  jobStatus = 'open',
  onJobStatusChange,
  authenticatedUser = null,
  isCandidate = false,
  isCompany = false,
  notice = null,
  jobs,
  query,
  onQueryChange,
  selectedJob,
  onOpenJob,
  onCloseJob,
  onLoadMore,
  isLoading,
  isLoadingMore,
  error,
  hasMore,
}: PublicJobsBoardViewProps) {
  const deferredQuery = useDeferredValue(query)
  const visibleJobs = useMemo(() => jobs.filter(job => jobStatus === 'closed'
    ? job.status === 'Encerrada' : job.status !== 'Encerrada'), [jobs, jobStatus])
  const filteredJobs = useMemo(() => filterJobBoardJobs(visibleJobs, deferredQuery), [visibleJobs, deferredQuery])
  // A page can come back short or empty while the cursor still points to more results.
  const showPendingState = !isLoading && !error && visibleJobs.length === 0 && hasMore
  const showEmptyState = !isLoading && !error && visibleJobs.length === 0 && !hasMore
  const showSearchEmptyState = !isLoading && visibleJobs.length > 0 && filteredJobs.length === 0

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(255,107,0,0.16),_transparent_42%),linear-gradient(180deg,_#fff8f1_0%,_#ffffff_22%,_#fbfbfb_100%)] text-slate-950">
      <PublicJobsHeader authenticatedUser={authenticatedUser} isCandidate={isCandidate} />

      <section className="relative overflow-hidden border-b border-black/5">
        <div className="mx-auto grid w-full max-w-6xl gap-12 px-4 py-16 lg:grid-cols-[minmax(0,1.15fr)_minmax(320px,420px)] lg:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#FF6B00]/20 bg-[#FF6B00]/10 px-4 py-2 text-sm font-medium text-[#C44E00]">
              <Sparkles className="size-4" />
              Recrutamento mais claro, rápido e humano
            </div>
            <h1 className="mt-6 max-w-3xl text-4xl font-semibold tracking-tight text-slate-950 md:text-6xl">
              Encontre sua próxima oportunidade com a ClusterHR.
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">
              Explore vagas reais, veja os detalhes com clareza e siga direto para a candidatura sem fricção.
            </p>

            <div className="mt-8 flex flex-wrap gap-3 text-sm text-slate-600">
              <span className="rounded-full border border-slate-200 bg-white px-4 py-2">Empresas validadas</span>
              <span className="rounded-full border border-slate-200 bg-white px-4 py-2">Fluxo direto para candidatura</span>
              <span className="rounded-full border border-slate-200 bg-white px-4 py-2">Dados vindos da API real</span>
            </div>
          </div>

          <div className="rounded-[2rem] border border-black/5 bg-slate-950 p-6 text-white shadow-[0_30px_80px_rgba(15,23,42,0.18)]">
            <p className="text-sm uppercase tracking-[0.32em] text-orange-200">Busca de vagas</p>
            <h2 className="mt-3 text-2xl font-semibold">Descubra funções alinhadas ao seu perfil</h2>
            <p className="mt-3 text-sm leading-6 text-slate-300">
              Pesquise por cargo, empresa, skill ou localização e refine os resultados em tempo real.
            </p>

            <div className="mt-6 space-y-3 rounded-[1.5rem] bg-white p-3 text-slate-900">
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3">
                <Search className="size-4 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(event) => onQueryChange(event.currentTarget.value)}
                  placeholder="Cargo, empresa, skill ou localidade"
                  className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex items-center gap-3 rounded-2xl border border-dashed border-slate-200 px-4 py-3 text-sm text-slate-500">
                  <MapPin className="size-4 text-slate-400" />
                  Brasil remoto e híbrido
                </div>
                <a
                  href="#vagas"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-orange-200 px-4 py-3 text-sm font-medium text-orange-700 hover:bg-orange-50"
                >
                  <Filter className="size-4" />
                  Filtrar por status
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-slate-950 py-10 text-white" id="como-funciona">
        <div className="mx-auto w-full max-w-6xl px-4">
          <div className="mb-8 text-center">
            <h2 id="como-funciona-title" className="text-2xl font-semibold">Como funciona</h2>
            <p className="mt-2 text-sm text-slate-300">Três passos para se candidatar a uma oportunidade.</p>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {HOW_IT_WORKS.map((step) => (
              <div key={step.number} className="rounded-2xl border border-white/10 bg-white/5 p-6">
                <p className="text-sm font-semibold text-[#FF6B00]">Passo {step.number}</p>
                <h3 className="mt-3 text-lg font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-300">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <main id="vagas" className="mx-auto w-full max-w-6xl px-4 py-12">
        {notice === "select-job" ? (
          <div className="mb-8 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-950" role="status">
            Para enviar uma candidatura, escolha primeiro uma vaga na lista abaixo.
          </div>
        ) : null}
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[#FF6B00]">Vagas em destaque</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">{jobStatus === 'closed' ? 'Vagas encerradas' : 'Oportunidades abertas agora'}</h2>
            <p className="mt-2 text-sm text-slate-600">
              {filteredJobs.length} vaga{filteredJobs.length === 1 ? "" : "s"} encontrada{filteredJobs.length === 1 ? "" : "s"}
              {query.trim() ? " para a sua busca." : "."}
            </p>
          </div>
          <div className="flex gap-2" role="group" aria-label="Status das vagas">
            {([['open', 'Abertas'], ['closed', 'Encerradas']] as const).map(([status, label]) => (
              <button key={status} type="button" aria-pressed={jobStatus === status}
                onClick={() => onJobStatusChange?.(status)}
                className={cn('rounded-full border px-5 py-2 text-sm font-semibold', jobStatus === status
                  ? 'border-orange-600 bg-orange-50 text-orange-800' : 'border-slate-300 bg-white text-slate-600')}>{label}</button>
            ))}
          </div>
        </div>

        {error ? (
          <div className="mt-8 rounded-3xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
            {error}
          </div>
        ) : null}

        {isLoading ? (
          <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }, (_, index) => (
              <div
                key={`job-skeleton-${index}`}
                className="min-h-[280px] animate-pulse rounded-[1.75rem] border border-slate-200 bg-white/80 p-6"
              >
                <div className="h-5 w-2/3 rounded-full bg-slate-200" />
                <div className="mt-3 h-4 w-1/3 rounded-full bg-slate-200" />
                <div className="mt-8 h-4 w-full rounded-full bg-slate-100" />
                <div className="mt-2 h-4 w-5/6 rounded-full bg-slate-100" />
                <div className="mt-8 h-10 w-32 rounded-full bg-slate-200" />
              </div>
            ))}
          </div>
        ) : null}

        {showPendingState ? (
          <div className="mt-8 rounded-[2rem] border border-dashed border-slate-300 bg-white px-8 py-16 text-center" role="status">
            <h3 className="text-xl font-semibold text-slate-950">Ainda há resultados para consultar</h3>
            <p className="mt-3 text-sm text-slate-600">Carregue mais vagas para continuar a busca.</p>
          </div>
        ) : null}

        {showEmptyState ? (
          <div className="mt-8 rounded-[2rem] border border-dashed border-slate-300 bg-white px-8 py-16 text-center">
            <h3 className="text-xl font-semibold text-slate-950">{jobStatus === 'closed' ? 'Nenhuma vaga encerrada encontrada' : 'Nenhuma vaga disponível no momento'}</h3>
            <p className="mt-3 text-sm text-slate-600">{jobStatus === 'closed' ? 'Consulte Abertas para encontrar oportunidades disponíveis.' : 'Volte em breve para acompanhar novas oportunidades publicadas.'}</p>
          </div>
        ) : null}

        {showSearchEmptyState ? (
          <div className="mt-8 rounded-[2rem] border border-dashed border-slate-300 bg-white px-8 py-16 text-center">
            <h3 className="text-xl font-semibold text-slate-950">Nenhum resultado para essa busca</h3>
            <p className="mt-3 text-sm text-slate-600">Tente combinar menos termos ou buscar por cidade, skill ou empresa.</p>
          </div>
        ) : null}

        {filteredJobs.length > 0 ? (
          <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredJobs.map((job) => (
              <article
                key={job.id}
                className="group flex h-full flex-col rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-[0_20px_45px_rgba(15,23,42,0.06)] transition hover:-translate-y-1 hover:shadow-[0_28px_55px_rgba(15,23,42,0.1)]"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex size-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
                    <Briefcase className="size-7" />
                  </div>
                  <span className="rounded-full bg-[#FFF1E8] px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#C44E00]">
                    {job.salary}
                  </span>
                </div>

                <div className="mt-6">
                  <h3 className="text-2xl font-semibold tracking-tight text-slate-950">{job.title}</h3>
                  <p className="mt-2 text-sm font-medium text-slate-600">{job.company}</p>
                  {job.status === "Encerrada" ? <span className="mt-3 inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">Encerrada</span> : null}
                </div>

                <div className="mt-5 flex flex-wrap gap-3 text-sm text-slate-600">
                  <span className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-2">
                    <MapPin className="size-4" />
                    {job.location}
                  </span>
                  <span className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-2">
                    <Briefcase className="size-4" />
                    {job.workType}
                  </span>
                  <span className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-2">
                    <Clock3 className="size-4" />
                    {job.contractType}
                  </span>
                </div>

                <p className="mt-5 line-clamp-4 text-sm leading-7 text-slate-600">{job.description}</p>

                <div className="mt-5 flex flex-wrap gap-2">
                  {(job.skills.length > 0 ? job.skills.slice(0, 4) : ["Informações em atualização"]).map((skill) => (
                    <span
                      key={`${job.id}-${skill}`}
                      className="rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600"
                    >
                      {skill}
                    </span>
                  ))}
                </div>

                <div className="mt-auto flex items-center justify-between gap-3 pt-8">
                  <button
                    type="button"
                    onClick={() => onOpenJob(job)}
                    className="inline-flex items-center justify-center rounded-full bg-[#FF6B00] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#E55F00]"
                  >
                    Ver detalhes
                  </button>
                  {isCompany ? <span className="text-sm font-semibold text-slate-500">Somente visualização</span> : job.status === "Encerrada" ? <span className="text-sm font-semibold text-slate-500">Candidaturas encerradas</span> : <Link href={job.applyHref} className="text-sm font-semibold text-slate-700 transition group-hover:text-[#FF6B00]">Ir para candidatura</Link>}
                </div>
              </article>
            ))}
          </div>
        ) : null}

        {hasMore && !isLoading ? (
          <div className="mt-10 flex justify-center">
            <button
              type="button"
              onClick={onLoadMore}
              disabled={isLoadingMore}
              className={cn(
                "rounded-full border-2 border-[#FF6B00] px-8 py-3 text-sm font-semibold text-[#FF6B00] transition",
                isLoadingMore ? "cursor-wait opacity-70" : "hover:bg-[#FF6B00] hover:text-white",
              )}
            >
              {isLoadingMore ? "Carregando..." : "Carregar mais vagas"}
            </button>
          </div>
        ) : null}
      </main>

      <footer id="contato" className="border-t border-black/5 bg-slate-950 py-12 text-white">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-2xl bg-[#FF6B00] text-white">
                <Briefcase className="size-5" />
              </div>
              <div>
                <p className="font-semibold">ClusterHR</p>
                <p className="text-sm text-slate-400">Job Board</p>
              </div>
            </div>
            <p className="mt-4 max-w-sm text-sm leading-7 text-slate-400">
              Conectando talentos e empresas com uma experiência mais objetiva desde a descoberta até a candidatura.
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.28em] text-orange-200">Acesso rápido</p>
            <div className="mt-4 space-y-3 text-sm text-slate-400">
              <Link href="/jobs/list" className="block transition hover:text-[#FF6B00]">Todas as vagas</Link>
              <Link href="/?mode=register" className="block transition hover:text-[#FF6B00]">Criar conta</Link>
              <Link href="/?mode=login" className="block transition hover:text-[#FF6B00]">Entrar no ATS</Link>
            </div>
          </div>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.28em] text-orange-200">Contato</p>
            <div className="mt-4 space-y-3 text-sm text-slate-400">
              <a href="mailto:contato@clusterjobs.com.br" className="block transition hover:text-white">contato@clusterjobs.com.br</a>
              <a href="tel:+5511973559089" className="block transition hover:text-white">11 97355-9089</a>
              <p>São Paulo, Brasil</p>
            </div>
          </div>
        </div>
      </footer>

      <PublicJobDetailsModal job={selectedJob} onClose={onCloseJob} isCompany={isCompany} />
    </div>
  )
}

export function PublicJobDetailsModal({
  job,
  onClose,
  isCompany = false,
}: {
  job: JobBoardJob | null
  onClose: () => void
  isCompany?: boolean
}) {
  const [copyStatus, setCopyStatus] = useState<"copying" | "success" | "error">("copying")
  const [shareOpen, setShareOpen] = useState(false)
  const [shareUrl, setShareUrl] = useState("")
  const closeJob = useCallback(() => { setShareOpen(false); onClose() }, [onClose])
  useEffect(() => {
    if (!job) {
      return
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (shareOpen) setShareOpen(false)
        else closeJob()
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [job, closeJob, shareOpen])

  if (!job) {
    return null
  }

  const detailSections = [
    { title: "Responsabilidades", items: job.responsibilities },
    { title: "Requisitos", items: job.requirements },
    { title: "Benefícios", items: job.benefits },
  ].filter((section) => section.items.length > 0)
  const sharePath = sharedJobPath(job.guid ?? job.id, job.title)

  async function copyLink(url: string) {
    try {
      await navigator.clipboard.writeText(url)
      setCopyStatus("success")
    } catch {
      setCopyStatus("error")
    }
  }

  async function shareJob() {
    if (!sharePath) return
    const url = `${window.location.origin}${sharePath}`
    setShareUrl(url)
    setCopyStatus("copying")
    setShareOpen(true)
    await copyLink(url)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4 py-8 backdrop-blur-sm"
      onClick={closeJob}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-[2rem] bg-white shadow-[0_35px_90px_rgba(15,23,42,0.24)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-6 border-b border-slate-200 px-6 py-5">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.26em] text-[#FF6B00]">{job.company}</p>
            <h3 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">{job.title}</h3>
            {job.status === "Encerrada" ? <span className="mt-3 inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">Encerrada</span> : null}
            <div className="mt-4 flex flex-wrap gap-3 text-sm text-slate-600">
              <span className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-2">
                <MapPin className="size-4" />
                {job.location}
              </span>
              <span className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-2">
                <Briefcase className="size-4" />
                {job.workType}
              </span>
              <span className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-2">
                <Clock3 className="size-4" />
                {job.contractType}
              </span>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {sharePath ? <Link href={sharePath} className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600">+ Detalhes</Link> : null}
            <button type="button" onClick={shareJob} disabled={!sharePath} className="rounded-full bg-orange-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-orange-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 disabled:opacity-50">Compartilhar</button>
            <button type="button" onClick={closeJob} className="rounded-full border border-slate-200 p-2 text-slate-500" aria-label="Fechar detalhes da vaga"><X className="size-5" /></button>
          </div>
        </div>
        <div className="overflow-y-auto px-6 py-6">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(260px,0.8fr)]">
            <div>
              <div className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
                <p className="text-sm font-semibold uppercase tracking-[0.24em] text-slate-500">Faixa salarial</p>
                <p className="mt-3 text-2xl font-semibold tracking-tight text-[#FF6B00]">{job.salary}</p>
              </div>

              <section className="mt-6">
                <h4 className="text-lg font-semibold text-slate-950">Descrição da vaga</h4>
                <p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-600">{job.description}</p>
              </section>

              {detailSections.map((section) => (
                <section key={section.title} className="mt-6">
                  <h4 className="text-lg font-semibold text-slate-950">{section.title}</h4>
                  <ul className="mt-3 space-y-3 text-sm text-slate-600">
                    {section.items.map((item) => (
                      <li key={`${section.title}-${item}`} className="flex gap-3">
                        <span className="mt-2 size-2 rounded-full bg-[#FF6B00]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>

            <aside className="rounded-[1.5rem] border border-slate-200 bg-white p-5 shadow-[0_18px_40px_rgba(15,23,42,0.06)]">
              <h4 className="text-lg font-semibold text-slate-950">Resumo rápido</h4>
              <div className="mt-5 space-y-4 text-sm text-slate-600">
                <div>
                  <p className="font-semibold text-slate-950">Empresa</p>
                  <p className="mt-1">{job.company}</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-950">Localização</p>
                  <p className="mt-1">{job.location}</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-950">Modelo</p>
                  <p className="mt-1">{job.workType}</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-950">Contrato</p>
                  <p className="mt-1">{job.contractType}</p>
                </div>
                {job.skills.length > 0 ? (
                  <div>
                    <p className="font-semibold text-slate-950">Skills</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {job.skills.map((skill) => (
                        <span
                          key={`modal-skill-${skill}`}
                          className="rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="mt-8 flex flex-col gap-3">
                {isCompany ? <p className="rounded-full bg-slate-100 px-5 py-3 text-center text-sm font-semibold text-slate-600">Somente visualização</p> : job.status === "Encerrada" ? <p className="rounded-full bg-slate-100 px-5 py-3 text-center text-sm font-semibold text-slate-600">Esta vaga não aceita mais candidaturas.</p> : <Link
                  href={job.applyHref}
                  className="inline-flex items-center justify-center rounded-full bg-[#FF6B00] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#E55F00]"
                >
                  Candidatar-se agora
                </Link>}
                <button
                  type="button"
                  onClick={closeJob}
                  className="inline-flex items-center justify-center rounded-full border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Voltar para a lista
                </button>
              </div>
            </aside>
          </div>
        </div>
      </div>
      {shareOpen ? (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 px-4"
          onClick={(event) => { event.stopPropagation(); setShareOpen(false) }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Compartilhar vaga"
            className={`relative w-full rounded-2xl bg-white px-6 py-8 text-center shadow-2xl ${copyStatus === "error" ? "max-w-sm" : "max-w-xs"}`}
            onClick={(event) => event.stopPropagation()}
          >
            <button type="button" onClick={() => setShareOpen(false)} aria-label="Fechar compartilhamento" className="absolute right-3 top-3 rounded-full p-2 text-slate-500 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-orange-600"><X className="size-4" /></button>
            {copyStatus === "success" ? <>
              <div aria-hidden="true" className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-100 text-2xl font-bold text-emerald-700">✓</div>
              <p role="status" className="mt-4 text-lg font-semibold text-slate-950">Link copiado</p>
            </> : copyStatus === "copying" ? <p role="status" className="text-base font-medium text-slate-700">Copiando link...</p> : <>
              <p role="alert" className="text-lg font-semibold text-slate-950">Não foi possível copiar</p>
              <p className="mt-2 text-sm text-slate-600">Tente novamente ou copie o endereço abaixo.</p>
              <label htmlFor="shared-job-url" className="sr-only">URL da vaga</label>
              <input id="shared-job-url" readOnly value={shareUrl} onFocus={(event) => event.target.select()} className="mt-4 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus-visible:outline-2 focus-visible:outline-orange-600" />
              <button type="button" onClick={() => copyLink(shareUrl)} className="mt-4 rounded-full bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900">Tentar copiar novamente</button>
            </>}
          </div>
        </div>
      ) : null}
    </div>
  )
}
