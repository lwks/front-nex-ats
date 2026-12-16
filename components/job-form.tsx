"use client"

import { jobToForm, buildJobUpdates } from "@/lib/job-edit"
import { useCompanyContext } from "@/components/company-access-boundary"
import { useRouter } from "next/navigation"
import { FormEvent, useEffect, useMemo, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { MultiSelect } from "@/components/ui/multi-select"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { JOBS_API_PROXY_URL } from "@/config"
import {
  defaultCurrentBenefitOptions,
  defaultExperienceOptions,
  defaultSeniorityOptions,
  defaultSoftSkillOptions,
  getTeamOptionsForAreas,
  MAX_AREA_SELECTIONS,
  MAX_PREFERENCE_SECTOR_SELECTIONS,
  MAX_PREFERENCE_SENIORITY_SELECTIONS,
  MAX_TEAM_SELECTIONS,
  topSectorOptions,
} from "@/lib/onboarding-options"
import { cn } from "@/lib/utils"
import { buildJobPayload, MAX_JOB_SKILL_SELECTIONS, MIN_DESCRIPTION_LENGTH, type JobFormState } from "@/lib/job-form"
import { useAreaOptions } from "@/hooks/use-area-options"
import { getHardSkillOptionsForAreas } from "@/services/hard-skills-service"
import {
  fetchCurrentBenefitOptions,
  fetchExperienceOptions,
  fetchSeniorityOptions,
  fetchSoftSkillOptions,
} from "@/services/onboarding-options-service"

const MIN_TITLE_LENGTH = 5
const BRL_NUMBER_FORMATTER = new Intl.NumberFormat("pt-BR")
const CONTRACT_FORMAT_OPTIONS = [
  { value: "pj", label: "PJ" },
  { value: "integral", label: "Integral" },
  { value: "temporario", label: "Temporario" },
  { value: "meio_periodo", label: "Meio periodo" },
]
const WORK_TYPE_OPTIONS = [
  { value: "remote", label: "Remoto" },
  { value: "hibrido", label: "Hibrido" },
  { value: "presencial", label: "Presencial" },
]

function createDefaultFormState(): JobFormState {
  return {
    titulo: "",
    descricao: "",
    area: [],
    time: [],
    senioridade: [],
    setor: [],
    cidade: "",
    estado: "",
    modelo_trabalho: "",
    formato_contratacao: "",
    experiencia: "",
    beneficios: [],
    hardSkills: [],
    softSkills: [],
    valor_inicial: "",
    valor_final: "",
    incluirRecrutador: false,
    exibir_salario: false,
  }
}

function formatCurrencyInput(rawValue: string): string {
  const digitsOnly = rawValue.replace(/\D/g, "")
  return digitsOnly ? BRL_NUMBER_FORMATTER.format(Number(digitsOnly)) : ""
}

function generateGuid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID()
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

type ToastState = { type: "success" | "error"; message: string } | null

export function JobForm({ editJob }: { editJob?: Record<string, unknown> }) {
  const router = useRouter()
  const companyContext = useCompanyContext()
  const [jobOptions, setJobOptions] = useState<{ gestores: Array<{ sub: string; nome: string }>; recrutadores: Array<{ sub: string; nome: string }> } | null>(null)
  const [optionsError, setOptionsError] = useState("")
  const [saved, setSaved] = useState(false)
  useEffect(() => {
    if (!editJob || companyContext?.modo !== "EMPRESA") return
    const controller = new AbortController()
    fetch(`/api/jobs/${encodeURIComponent(String(editJob.guid_id ?? editJob.id))}/responsaveis/opcoes`, { cache: "no-store", signal: controller.signal })
      .then(async response => {
        const payload = await response.json()
        if (!response.ok) throw new Error(payload.message || "Não foi possível carregar os responsáveis.")
        setJobOptions(payload.data)
      }).catch(error => { if (!controller.signal.aborted) setOptionsError(error.message) })
    return () => controller.abort()
  }, [editJob, companyContext?.modo])
  const responsibleOptions = editJob ? jobOptions : companyContext
  const [responsibleSub, setResponsibleSub] = useState(String(editJob?.gestor_responsavel_sub ?? ""))
  const [recruiterSub, setRecruiterSub] = useState(String(editJob?.recrutador_responsavel_sub ?? ""))
  const [form, setForm] = useState<JobFormState>(() => editJob ? jobToForm(editJob) : createDefaultFormState())
  const [toast, setToast] = useState<ToastState>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [seniorityOptions, setSeniorityOptions] = useState(defaultSeniorityOptions)
  const [experienceOptions, setExperienceOptions] = useState(defaultExperienceOptions)
  const [benefitOptions, setBenefitOptions] = useState(defaultCurrentBenefitOptions)
  const [softSkillOptions, setSoftSkillOptions] = useState(defaultSoftSkillOptions)
  const areaOptions = useAreaOptions()
  const descriptionRef = useRef<HTMLTextAreaElement | null>(null)

  useEffect(() => {
    let mounted = true
    Promise.all([
      fetchSeniorityOptions(),
      fetchExperienceOptions(),
      fetchCurrentBenefitOptions(),
      fetchSoftSkillOptions(),
    ]).then(([seniorities, experiences, benefits, softSkills]) => {
      if (!mounted) return
      setSeniorityOptions(seniorities)
      setExperienceOptions(experiences)
      setBenefitOptions(benefits)
      setSoftSkillOptions(softSkills)
    }).catch((loadError) => console.error("Failed to load job create options", loadError))
    return () => { mounted = false }
  }, [])

  const teamOptions = useMemo(() => getTeamOptionsForAreas(form.area, areaOptions), [form.area, areaOptions])
  const hardSkillOptions = useMemo(() => getHardSkillOptionsForAreas(form.area, areaOptions), [form.area, areaOptions])

  const update = <K extends keyof JobFormState>(field: K, value: JobFormState[K]) => {
    setForm((current) => ({ ...current, [field]: value }))
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setToast(null)
    let payload: Record<string, unknown>
    try {
      if (companyContext?.modo === "EMPRESA" && (!responsibleSub || !recruiterSub)) throw new Error("Selecione Hiring Manager e Recruiter.")
      payload = editJob ? buildJobUpdates(form, jobToForm(editJob), editJob) : buildJobPayload(form, generateGuid(), new Date().toISOString().split("T")[0], areaOptions)
    } catch (validationError) {
      setToast({ type: "error", message: validationError instanceof Error ? validationError.message : "Revise os campos obrigatorios." })
      return
    }
    setIsSubmitting(true)
    try {
      const response = await fetch(editJob ? `${JOBS_API_PROXY_URL}/${encodeURIComponent(String(editJob.guid_id ?? editJob.id))}` : JOBS_API_PROXY_URL, {
        method: editJob ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, ...(companyContext?.modo === "EMPRESA" ? {
          papeis_responsaveis: ["gestor", "recrutador"], gestor_responsavel_sub: responsibleSub,
          recrutador_responsavel_sub: recruiterSub, ...(editJob ? { versao_responsaveis: editJob.versao_responsaveis ?? 0 } : {}),
        } : {}) }),
      })
      if (!response.ok) {
        let message = "Nao foi possivel criar a vaga. Tente novamente."
        try {
          const result = await response.json() as Record<string, unknown>
          const apiMessage = result.message ?? result.error ?? result.detail
          if (typeof apiMessage === "string" && apiMessage.trim()) message = apiMessage.trim()
        } catch { /* The default message covers empty and non-JSON responses. */ }
        throw new Error(message)
      }
      if (editJob) {
        setSaved(true)
        router.replace("/empresa/candidaturas")
        router.refresh()
        return
      }
      setForm(createDefaultFormState())
      setToast({ type: "success", message: editJob ? "Vaga atualizada com sucesso." : "Vaga criada com sucesso." })
      setTimeout(() => router.push("/empresa/candidaturas"), 1200)
    } catch (submitError) {
      setToast({ type: "error", message: submitError instanceof Error ? submitError.message : "Erro inesperado ao criar a vaga." })
    } finally {
      setIsSubmitting(false)
    }
  }

  const areaChange = (areas: string[]) => {
    const allowedSkills = new Set(getHardSkillOptionsForAreas(areas, areaOptions).map((option) => option.value))
    setForm((current) => ({
      ...current,
      area: areas,
      time: current.time.filter((team) => getTeamOptionsForAreas(areas, areaOptions).some((option) => option.value === team)),
      hardSkills: current.hardSkills.filter((skill) => allowedSkills.has(skill)),
    }))
  }

  const fieldClass = "w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"

  if (saved) return <p role="status" className="p-8">Vaga atualizada com sucesso.</p>
  if (editJob && optionsError) return <p role="alert" className="p-8">{optionsError}</p>
  if (editJob && companyContext?.modo === "EMPRESA" && !jobOptions) return <p role="status" className="p-8">Carregando responsáveis...</p>
  if (!editJob && companyContext?.permissoes.criarVagas === false) return <p role="alert" className="p-8">Somente Hiring Managers podem criar vagas.</p>
  return (
    <div className="bg-background px-4 py-12">
      {isSubmitting ? <div className="fixed inset-0 z-40 flex items-center justify-center bg-background/80 backdrop-blur-sm"><p className="rounded-lg border bg-card px-6 py-5 shadow-xl">Criando vaga...</p></div> : null}
      {toast ? <div role="alert" className={cn("fixed left-1/2 top-6 z-50 -translate-x-1/2 rounded-full px-6 py-3 text-sm font-semibold shadow-lg", toast.type === "success" ? "bg-emerald-500 text-white" : "bg-destructive text-destructive-foreground")}>{toast.message}</div> : null}
      <section className="mx-auto max-w-4xl rounded-3xl border border-border bg-card px-6 py-8 shadow-sm md:px-10">
        <header className="mb-8">
          <p className="text-sm font-medium uppercase tracking-widest text-primary">Cadastro de vaga</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">{editJob ? "Editar vaga" : "Abertura de nova vaga"}</h1>
          <p className="mt-4 text-base text-muted-foreground">Preencha os campos abaixo para cadastrar uma nova oportunidade.</p>
        </header>
        <form onSubmit={handleSubmit} noValidate={Boolean(editJob)} className="space-y-8">
          {companyContext?.modo === "EMPRESA" ? <fieldset className="grid gap-4 rounded-lg border p-4 md:grid-cols-2">
            <legend className="px-2 text-sm font-semibold">Responsáveis pela vaga</legend>
            <div className="space-y-2"><Label htmlFor="gestor-responsavel">Hiring Manager</Label>
              <select id="gestor-responsavel" required className={fieldClass} value={responsibleSub} onChange={event => setResponsibleSub(event.target.value)}>
                <option value="" disabled>Selecione o Hiring Manager</option>
                {responsibleOptions?.gestores.map(person => <option key={person.sub} value={person.sub}>{person.nome}</option>)}
              </select>
            </div>
            <div className="space-y-2"><Label htmlFor="recrutador-responsavel">Recruiter</Label>
              <select id="recrutador-responsavel" required className={fieldClass} value={recruiterSub} onChange={event => setRecruiterSub(event.target.value)}>
                <option value="" disabled>Selecione o Recruiter</option>
                {responsibleOptions?.recrutadores?.map(person => <option key={person.sub} value={person.sub}>{person.nome}</option>)}
              </select>
            </div>
          </fieldset> : !editJob ? <fieldset className="space-y-3 rounded-lg border p-4">
            <legend className="px-2 text-sm font-semibold">Participação na vaga</legend><p className="text-sm">Gestor · obrigatório</p>
            <label htmlFor="incluir-recrutador" className="flex items-center gap-3 text-sm"><Checkbox id="incluir-recrutador" checked={form.incluirRecrutador === true} onCheckedChange={checked => update("incluirRecrutador", checked === true)} />Incluir Recrutador</label>
          </fieldset> : null}
          <section className="grid gap-6 md:grid-cols-2">
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="titulo">Titulo da vaga</Label>
              <Input id="titulo" value={form.titulo} minLength={MIN_TITLE_LENGTH} onChange={(event) => update("titulo", event.target.value)} required />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="descricao">Descricao</Label>
              <textarea ref={descriptionRef} id="descricao" value={form.descricao} onChange={(event) => update("descricao", event.target.value)} minLength={MIN_DESCRIPTION_LENGTH} required className={cn(fieldClass, "min-h-36 resize-y")} placeholder="Descreva as responsabilidades e requisitos da vaga" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="area">Area</Label>
              <MultiSelect id="area" maxSelections={MAX_AREA_SELECTIONS} options={areaOptions} placeholder="Selecione uma area" value={form.area} onChange={areaChange} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="time">Time</Label>
              <MultiSelect id="time" maxSelections={MAX_TEAM_SELECTIONS} options={teamOptions} disabled={teamOptions.length === 0} placeholder={form.area.length ? `Selecione ate ${MAX_TEAM_SELECTIONS} times` : "Selecione uma area primeiro"} value={form.time} onChange={(value) => update("time", value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="senioridade">Senioridade</Label>
              <MultiSelect id="senioridade" maxSelections={MAX_PREFERENCE_SENIORITY_SELECTIONS} options={seniorityOptions} placeholder={`Selecione ate ${MAX_PREFERENCE_SENIORITY_SELECTIONS} senioridades`} value={form.senioridade} onChange={(value) => update("senioridade", value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="setor">Setor</Label>
              <MultiSelect id="setor" maxSelections={MAX_PREFERENCE_SECTOR_SELECTIONS} options={topSectorOptions} placeholder={`Selecione ate ${MAX_PREFERENCE_SECTOR_SELECTIONS} setores`} value={form.setor} onChange={(value) => update("setor", value)} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="cidade">Cidade</Label>
              <Input id="cidade" value={form.cidade} onChange={(event) => update("cidade", event.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="estado">Estado</Label>
              <Input id="estado" value={form.estado} maxLength={2} onChange={(event) => update("estado", event.target.value.toUpperCase())} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="modelo_trabalho">Modelo de trabalho</Label>
              <Select value={form.modelo_trabalho} onValueChange={(value) => update("modelo_trabalho", value)} required>
                <SelectTrigger id="modelo_trabalho" className="w-full"><SelectValue placeholder="Selecione o modelo de trabalho" /></SelectTrigger>
                <SelectContent>{WORK_TYPE_OPTIONS.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="formato_contratacao">Formato de contratacao</Label>
              <Select value={form.formato_contratacao} onValueChange={(value) => update("formato_contratacao", value)} required>
                <SelectTrigger id="formato_contratacao" className="w-full"><SelectValue placeholder="Selecione o formato" /></SelectTrigger>
                <SelectContent>{CONTRACT_FORMAT_OPTIONS.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="experiencia">Experiencia profissional</Label>
              <Select value={form.experiencia} onValueChange={(value) => update("experiencia", value)} required>
                <SelectTrigger id="experiencia" className="w-full"><SelectValue placeholder="Selecione a experiencia" /></SelectTrigger>
                <SelectContent>{experienceOptions.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="beneficios">Beneficios</Label>
              <MultiSelect id="beneficios" options={benefitOptions} placeholder="Selecione os beneficios" value={form.beneficios} onChange={(value) => update("beneficios", value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="hardSkills">Hard Skills</Label>
              <MultiSelect id="hardSkills" maxSelections={MAX_JOB_SKILL_SELECTIONS} options={hardSkillOptions} disabled={hardSkillOptions.length === 0} placeholder={form.area.length ? `Selecione ate ${MAX_JOB_SKILL_SELECTIONS} hard skills` : "Selecione uma area primeiro"} value={form.hardSkills} onChange={(value) => update("hardSkills", value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="softSkills">Soft Skills</Label>
              <MultiSelect id="softSkills" maxSelections={MAX_JOB_SKILL_SELECTIONS} options={softSkillOptions} placeholder={`Selecione ate ${MAX_JOB_SKILL_SELECTIONS} soft skills`} value={form.softSkills} onChange={(value) => update("softSkills", value)} />
            </div>
          </section>

          <section className="grid gap-6 md:grid-cols-3">
            <div className="space-y-2"><Label htmlFor="valor_inicial">Valor inicial (R$)</Label><Input id="valor_inicial" inputMode="numeric" value={form.valor_inicial} onChange={(event) => update("valor_inicial", formatCurrencyInput(event.target.value))} required /></div>
            <div className="space-y-2"><Label htmlFor="valor_final">Valor final (R$)</Label><Input id="valor_final" inputMode="numeric" value={form.valor_final} onChange={(event) => update("valor_final", formatCurrencyInput(event.target.value))} required /></div>
            <label htmlFor="exibir_salario" className="flex items-center gap-3 self-end rounded-md border p-3 text-sm font-medium"><Checkbox id="exibir_salario" checked={form.exibir_salario} onCheckedChange={(checked) => update("exibir_salario", checked === true)} />Exibir faixa salarial</label>
          </section>
          <div className="flex justify-end"><Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Criando vaga..." : editJob ? "Salvar alterações" : "Criar vaga"}</Button></div>
        </form>
      </section>
    </div>
  )
}
