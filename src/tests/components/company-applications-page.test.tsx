import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"

import {
  CandidateLinkedin,
  COMPANY_APPLICATIONS_PAGE_SIZE,
  CompanyApplicationsView,
  deriveCompanyApplicationsState,
  filterCompanyJobs,
  getCompanyApplicationsCandidateHelperText,
  normalizeCompanyJob,
  type CompanyApplicationsJob,
} from "@/components/company-applications-page"

function createJob(id: string, title = `Vaga ${id}`): CompanyApplicationsJob {
  return {
    id,
    jobGuid: `${id}-guid`,
    title,
    company: "ClusterHR",
    location: "Sao Paulo/SP",
    region: "Sudeste",
    state: "SP",
    technicalSkills: ["Python", "SQL"],
    workType: "CLT",
    description: "Descricao da vaga",
    applyHref: `/candidaturas?vagaGuid=${id}-guid`,
    isExternal: false,
    companyDetails: {},
    areas: [],
    teams: ["Produto"],
    team: "Produto",
    createdBy: "Recruiter 1",
    createdAt: "2026-07-29",
    salaryRange: "A combinar",
    reportUrl: "https://report.example.com",
  }
}

describe("company job filters", () => {
  it("identifies candidate counts filtered by a selector", () => {
    expect(getCompanyApplicationsCandidateHelperText("ready", "", true)).toBe("Candidatos nas vagas filtradas")
    expect(getCompanyApplicationsCandidateHelperText("error", "", true)).toBe("Contagem indisponivel")
  })
  it("preserves a matching selection across pages and replaces an excluded selection", () => {
    const jobs = Array.from({ length: 7 }, (_, index) => ({ ...createJob(String(index)), areas: [index === 6 ? "4" : "3"] }))
    const retained = deriveCompanyApplicationsState(filterCompanyJobs(jobs, { area: "3" }), "", jobs[4].jobGuid!, {}, 1)
    expect(retained.resolvedSelectedJobGuid).toBe(jobs[4].jobGuid)
    const replaced = deriveCompanyApplicationsState(filterCompanyJobs(jobs, { area: "4" }), "", jobs[4].jobGuid!, {}, 2)
    expect(replaced.resolvedSelectedJobGuid).toBe(jobs[6].jobGuid)
    expect(replaced.resolvedCurrentPage).toBe(1)
  })
  it("combines dimensions and preserves legacy vacancies", () => {
    const first = { ...createJob("one"), areas: ["3"], teams: ["DevOps", "QA"], responsibleSub: "a", recruiterSub: "r" }
    const second = { ...createJob("two"), areas: ["3"], teams: ["QA"], responsibleSub: "b", recruiterSub: "r" }
    const jobs = [first, second, createJob("legacy")]
    expect(filterCompanyJobs(jobs, {})).toHaveLength(3)
    expect(filterCompanyJobs(jobs, { area: "3" })).toHaveLength(2)
    expect(filterCompanyJobs(jobs, { team: "DevOps" })).toEqual([first])
    expect(filterCompanyJobs(jobs, { manager: "b" })).toEqual([second])
    expect(filterCompanyJobs(jobs, { recruiter: "r" })).toHaveLength(2)
    expect(filterCompanyJobs(jobs, { area: "3", team: "QA", manager: "a", recruiter: "r" })).toEqual([first])
    expect(filterCompanyJobs(jobs, { manager: "missing" })).toEqual([])
  })
})

describe("CompanyApplicationsView", () => {
  it("normalizes the current job payload, including teams and internal salary", () => {
    const job = normalizeCompanyJob({
      guid_id: "job-current",
      owner_sub: "company-1",
      titulo: "Analista QA",
      area: [3],
      time: ["Quality Assurance (QA)", "DevOps"],
      exibir_salario: false,
      orcamento: { valor_inicial: 8000, valor_final: 12000 },
    }, 0)

    expect(job?.team).toBe("Quality Assurance (QA), DevOps")
    expect(job?.ownerSub).toBe("company-1")
    expect(job?.salaryRange).toContain("R$")
    expect(job?.salaryRange).toContain("8.000")
    expect(job?.salaryRange).toContain("12.000")
  })

  it("renders the ATS shell with search and metrics", () => {
    const jobs = [createJob("job-1", "Pessoa Desenvolvedora"), createJob("job-2", "Analista de Dados")]

    const html = renderToStaticMarkup(
      createElement(CompanyApplicationsView, {
        jobs,
        filteredJobs: jobs,
        visibleJobs: jobs,
        searchQuery: "",
        filters: {},
        onFilterChange: vi.fn(),
        onClearFilters: vi.fn(),
        selectedJobGuid: jobs[0].jobGuid ?? "",
        currentPage: 1,
        pageCount: 1,
        currentJob: jobs[0],
        filteredCandidateTotal: 7,
        candidateCounts: {
          totalCandidates: 7,
          byJobId: {
            "job-1": 4,
            "job-2": 3,
          },
          status: "ready",
        },
        isLoadingJobs: false,
        jobsError: null,
        onSearchChange: vi.fn(),
        onJobSelect: vi.fn(),
        onPageChange: vi.fn(),
        board: <div>Board carregado</div>,
      }),
    )

    expect(html).toContain("Pipeline de candidaturas")
    expect(html).toContain("Buscar vagas")
    expect(html).toContain("Candidatos")
    expect(html).toContain("Vagas abertas")
    expect(html).toContain("Nova vaga")
    expect(html).toContain('href="/jobs/create"')
    expect(html).toContain("Pessoa Desenvolvedora")
    expect(html).toContain("Time:")
    expect(html).toContain("Criado por:")
    expect(html).toContain("Data:")
    expect(html).toContain("Salário:")
    expect(html).toContain("Relatório:")
    expect(html).not.toContain("Detalhes da vaga")
    expect(html).toContain('href="/empresa/candidaturas"')
    expect(html).toContain("Board carregado")
  })

  it("renders empty and error states", () => {
    const errorHtml = renderToStaticMarkup(
      <CompanyApplicationsView
        jobs={[]}
        filteredJobs={[]}
        visibleJobs={[]}
        filters={{}}
        onFilterChange={vi.fn()}
        onClearFilters={vi.fn()}
        searchQuery=""
        selectedJobGuid=""
        currentPage={1}
        pageCount={1}
        currentJob={null}
        filteredCandidateTotal={0}
        candidateCounts={{ totalCandidates: 0, byJobId: {}, status: "error" }}
        isLoadingJobs={false}
        jobsError="Falha ao carregar vagas."
        onSearchChange={vi.fn()}
        onJobSelect={vi.fn()}
        onPageChange={vi.fn()}
      />,
    )

    const emptyHtml = renderToStaticMarkup(
      <CompanyApplicationsView
        jobs={[]}
        filteredJobs={[]}
        visibleJobs={[]}
        filters={{}}
        onFilterChange={vi.fn()}
        onClearFilters={vi.fn()}
        searchQuery=""
        selectedJobGuid=""
        currentPage={1}
        pageCount={1}
        currentJob={null}
        filteredCandidateTotal={0}
        candidateCounts={{ totalCandidates: 0, byJobId: {}, status: "idle" }}
        isLoadingJobs={false}
        jobsError={null}
        onSearchChange={vi.fn()}
        onJobSelect={vi.fn()}
        onPageChange={vi.fn()}
      />,
    )

    const noResultsHtml = renderToStaticMarkup(
      <CompanyApplicationsView
        jobs={[createJob("job-1")]}
        filteredJobs={[]}
        visibleJobs={[]}
        filters={{}}
        onFilterChange={vi.fn()}
        onClearFilters={vi.fn()}
        searchQuery="inexistente"
        selectedJobGuid=""
        currentPage={1}
        pageCount={1}
        currentJob={null}
        filteredCandidateTotal={0}
        candidateCounts={{ totalCandidates: 0, byJobId: {}, status: "ready" }}
        isLoadingJobs={false}
        jobsError={null}
        onSearchChange={vi.fn()}
        onJobSelect={vi.fn()}
        onPageChange={vi.fn()}
      />,
    )

    expect(errorHtml).toContain("Falha ao carregar vagas.")
    expect(emptyHtml).toContain("Nenhuma vaga disponivel no momento para acompanhar candidaturas.")
    expect(noResultsHtml).toContain("Nenhuma vaga encontrada para os filtros selecionados.")
  })
})

describe("deriveCompanyApplicationsState", () => {
  it("selects the first available job by default and sums only filtered candidates", () => {
    const jobs = [
      createJob("job-1", "Pessoa Desenvolvedora"),
      createJob("job-2", "Analista de Dados"),
      createJob("job-3", "UX Designer"),
    ]

    const state = deriveCompanyApplicationsState(
      jobs,
      "dados",
      "",
      {
        "job-1": 5,
        "job-2": 2,
        "job-3": 8,
      },
      1,
    )

    expect(state.filteredJobs.map((job) => job.id)).toEqual(["job-2"])
    expect(state.filteredCandidateTotal).toBe(2)
    expect(state.resolvedSelectedJobGuid).toBe("job-2-guid")
  })

  it("reselects the first filtered job when the current selection leaves the search result", () => {
    const jobs = [
      createJob("job-1", "Pessoa Desenvolvedora"),
      createJob("job-2", "Analista de Dados"),
    ]

    const state = deriveCompanyApplicationsState(
      jobs,
      "dados",
      "job-1-guid",
      {
        "job-1": 5,
        "job-2": 2,
      },
      1,
    )

    expect(state.filteredJobs.map((job) => job.id)).toEqual(["job-2"])
    expect(state.resolvedSelectedJobGuid).toBe("job-2-guid")
  })

  it("paginates filtered jobs in groups of five", () => {
    const jobs = Array.from({ length: COMPANY_APPLICATIONS_PAGE_SIZE + 2 }, (_, index) =>
      createJob(`job-${index + 1}`, `Vaga ${index + 1}`),
    )

    const state = deriveCompanyApplicationsState(
      jobs,
      "",
      "",
      Object.fromEntries(jobs.map((job) => [job.id, 1])),
      2,
    )

    expect(state.pageCount).toBe(2)
    expect(state.resolvedCurrentPage).toBe(2)
    expect(state.visibleJobs.map((job) => job.id)).toEqual(["job-6", "job-7"])
    expect(state.resolvedSelectedJobGuid).toBe("job-1-guid")
  })
})

describe("CandidateLinkedin", () => {
  it("renders an https profile as an external link", () => {
    const html = renderToStaticMarkup(<CandidateLinkedin url="https://linkedin.com/in/x" />)
    expect(html).toContain('<a href="https://linkedin.com/in/x"')
    expect(html).toContain('target="_blank"')
  })

  it.each(["javascript:alert(1)", "data:text/html,<script>alert(1)</script>", "http://linkedin.com/in/x", "linkedin.com/in/x", "not a url"])("renders %s as plain text without a link", url => {
    const html = renderToStaticMarkup(<CandidateLinkedin url={url} />)
    expect(html).not.toContain("<a")
    expect(html).not.toContain("href")
    expect(html).toContain("<p")
  })

  it("shows a placeholder when the profile is missing", () => {
    expect(renderToStaticMarkup(<CandidateLinkedin url={undefined} />)).toContain("Nao informado")
  })
})
