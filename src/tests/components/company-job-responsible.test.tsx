import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { CompanyJobResponsible } from "@/components/company-job-responsible"
import { normalizeCompanyJob } from "@/components/company-applications-page"

describe("current recruiter in pipeline job information", () => {
  it.each([
    { recrutador_responsavel_sub: "fictional", recrutador_responsavel_nome: "Ana Local", expected: "Ana Local" },
    { recrutador_responsavel_sub: "fictional", recrutador_responsavel_nome: null, expected: "Nome indisponível" },
    { expected: "Não atribuído" },
  ])("shows $expected from the private job payload", ({ expected, ...assignment }) => {
    const job = normalizeCompanyJob({ guid_id: "job", titulo: "Vaga fictícia", ...assignment }, 0)!
    const html = renderToStaticMarkup(createElement(CompanyJobResponsible, { job }))
    expect(html).toContain(expected)
    expect(html).not.toContain("fictional")
    expect(html).not.toContain("Editar vaga")
  })
})
