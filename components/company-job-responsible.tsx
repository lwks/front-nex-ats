"use client"

import Link from "next/link"
import { useState } from "react"
import { useCompanyContext } from "@/components/company-access-boundary"

export function CompanyJobResponsible({ job, onChanged }: { onChanged?: (job: Record<string, unknown>) => void; job: { jobGuid?: string; responsibleSub?: string; responsibleName?: string; permissions?: { editar?: boolean; trocarResponsavel?: boolean } } }) {
  const context = useCompanyContext()
  const [responsible, setResponsible] = useState(job.responsibleSub ?? "")
  const [savedName, setSavedName] = useState(job.responsibleName)
  const [message, setMessage] = useState("")
  const [saving, setSaving] = useState(false)
  async function save() {
    setSaving(true)
    setMessage("")
    try {
      const response = await fetch(`/api/jobs/${encodeURIComponent(job.jobGuid ?? "")}/responsavel`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gestor_responsavel_sub: responsible }),
      })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.message || "Não foi possível trocar o responsável.")
      onChanged?.(payload.data)
      setSavedName(payload.data.gestor_responsavel_nome ?? context?.gestores.find(gestor => gestor.sub === responsible)?.nome)
      setMessage("Responsável atualizado.")
    } catch (error) { setMessage(error instanceof Error ? error.message : "Falha ao atualizar responsável.") }
    finally { setSaving(false) }
  }
  return <div className="mb-4 flex flex-wrap items-center gap-3">
    {savedName ? <p className="text-sm">Gestor responsável · {savedName}</p> : null}
    {job.permissions?.editar ? <Link href={`/empresa/vagas/${encodeURIComponent(job.jobGuid ?? "")}/editar`} className="text-sm font-semibold text-orange-700 underline">Editar vaga</Link> : null}
    {job.permissions?.trocarResponsavel && context ? <>
      <label htmlFor="trocar-responsavel" className="text-sm">Gestor responsável</label>
      <select id="trocar-responsavel" value={responsible} onChange={event => setResponsible(event.target.value)} disabled={saving} className="rounded border px-3 py-2 text-sm">
        <option value="" disabled>Selecione um Gestor</option>
        {context.gestores.map(gestor => <option key={gestor.sub} value={gestor.sub}>{gestor.nome}</option>)}
      </select>
      <button type="button" disabled={saving || !responsible} onClick={save} className="rounded bg-orange-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">{saving ? "Salvando..." : "Trocar responsável"}</button>
    </> : null}
    {message ? <p role="status" className="text-sm">{message}</p> : null}
  </div>
}
