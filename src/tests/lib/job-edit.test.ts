import { describe, expect, it } from "vitest"
import { buildJobUpdates, jobToForm } from "@/lib/job-edit"

describe("editing existing jobs", () => {
  const job = { guid_id: "legacy-job", titulo: "Vaga antiga", descricao: "Descrição original da oportunidade com mais de trinta caracteres", publicada_em: "2020-01-01", owner_sub: "author", orcamento: { valor_inicial: 1000, valor_final: 2000 } }
  it("sends only a changed title and preserves missing legacy catalog fields", () => {
    const original = jobToForm(job)
    expect(buildJobUpdates({ ...original, titulo: "Novo título" }, original, job)).toEqual({ titulo: "Novo título" })
  })
  it("rejects an invalid changed salary range", () => {
    const original = jobToForm(job)
    expect(() => buildJobUpdates({ ...original, valor_inicial: "3000" }, original, job)).toThrow("faixa salarial")
  })
  it("leaves publication and responsibility out of an unchanged form", () => {
    const original = jobToForm(job)
    expect(buildJobUpdates(original, original, job)).toEqual({})
  })
})
