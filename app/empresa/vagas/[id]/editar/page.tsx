"use client"

import { use, useEffect, useState } from "react"
import { JobForm } from "@/components/job-form"
import { CompanyPageShell } from "@/components/company-page-shell"

export default function EditJobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const [job, setJob] = useState<Record<string, unknown> | null>(null)
  const [error, setError] = useState("")
  useEffect(() => {
    const controller = new AbortController()
    fetch(`/api/jobs/mine/${encodeURIComponent(id)}`, { cache: "no-store", signal: controller.signal })
      .then(async response => {
        const payload = await response.json()
        if (!response.ok) throw new Error(payload.message || "Não foi possível carregar a vaga.")
        if (!payload.data.permissoes?.editar) throw new Error("Esta vaga está disponível somente para consulta.")
        setJob(payload.data)
      })
      .catch(error => { if (!controller.signal.aborted) setError(error.message) })
    return () => controller.abort()
  }, [id])
  return <CompanyPageShell title="Editar vaga" description="Atualize os dados da oportunidade." accountLabel="Empresa">
    {error ? <p role="alert" className="p-8">{error}</p> : job ? <JobForm key={id} editJob={job} /> : <p role="status" className="p-8">Carregando vaga...</p>}
  </CompanyPageShell>
}
