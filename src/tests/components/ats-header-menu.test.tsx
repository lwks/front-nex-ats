import { describe, expect, it } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"
import { PublicJobsHeader } from "@/components/public-jobs-header"
describe("Company ATS menu", () => {
  it("offers pipeline and reports on mobile and desktop for companies", () => {
    const html = renderToStaticMarkup(<PublicJobsHeader authenticatedUser="Pessoa Empresa" />)
    expect(html.match(/aria-label="Menu ATS"/g)).toHaveLength(2)
    expect(html).toContain('href="/empresa/candidaturas"')
    expect(html).toContain('href="/empresa/relatorio"')
  })
  it("does not offer company actions to candidates or visitors", () => {
    for (const props of [{}, { authenticatedUser: "Candidato", isCandidate: true }]) expect(renderToStaticMarkup(<PublicJobsHeader {...props} />)).not.toContain('aria-label="Menu ATS"')
  })
})
