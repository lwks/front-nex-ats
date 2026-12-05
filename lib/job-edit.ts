import type { JobFormState } from "@/lib/job-form"

const list = (value: unknown): string[] => Array.isArray(value) ? value.map(String) : []
const text = (value: unknown): string => typeof value === "string" ? value : ""
const currency = (value: unknown): string => typeof value === "number" ? String(value).replace(".", ",") : ""

export function jobToForm(job: Record<string, unknown>): JobFormState {
  const budget = job.orcamento as Record<string, unknown> | undefined
  return {
    titulo: text(job.titulo), descricao: text(job.descricao), area: list(job.area), time: list(job.time),
    senioridade: list(job.senioridade), setor: list(job.setor), cidade: text(job.cidade), estado: text(job.estado),
    modelo_trabalho: text(job.modelo_trabalho), formato_contratacao: text(job.formato_contratacao),
    experiencia: text(job.experiencia), beneficios: list(job.beneficios), hardSkills: list(job.skills),
    softSkills: list(job.soft_skills), valor_inicial: currency(budget?.valor_inicial),
    valor_final: currency(budget?.valor_final), exibir_salario: job.exibir_salario === true,
  }
}

export function buildJobUpdates(form: JobFormState, original: JobFormState, job: Record<string, unknown>) {
  const updates: Record<string, unknown> = {}
  for (const key of Object.keys(original) as Array<keyof JobFormState>) {
    if (JSON.stringify(form[key]) === JSON.stringify(original[key])) continue
    if (key === "valor_inicial" || key === "valor_final" || key === "incluirRecrutador") continue
    const field = key === "hardSkills" ? "skills" : key === "softSkills" ? "soft_skills" : key
    updates[field] = key === "area" ? form.area.map(Number) : form[key]
  }
  if ("titulo" in updates && form.titulo.trim().length < 5) throw new Error("O título deve ter pelo menos 5 caracteres.")
  if ("descricao" in updates && form.descricao.replace(/<[^>]*>/g, " ").trim().length < 30) throw new Error("A descrição deve ter pelo menos 30 caracteres.")
  if (form.valor_inicial !== original.valor_inicial || form.valor_final !== original.valor_final) {
    const parse = (value: string) => Number(value.replace(/\./g, "").replace(",", "."))
    const min = parse(form.valor_inicial)
    const max = parse(form.valor_final)
    if (!Number.isFinite(min) || !Number.isFinite(max) || min < 0 || max < min) throw new Error("Revise a faixa salarial.")
    updates.orcamento = { ...(job.orcamento as object), valor_inicial: min, valor_final: max }
  }
  return updates
}
