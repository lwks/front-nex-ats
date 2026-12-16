"use client"
import Link from "next/link"
import { useEffect, useState } from "react"
type Person = { nome: string | null }
type Event = { versao: number; autor_nome: string; data: string; anterior: { hiringManager: Person; recruiter: Person }; novo: { hiringManager: Person; recruiter: Person } }
export function CompanyJobResponsible({ job }: { onChanged?: (job: Record<string, unknown>) => void; job: { jobGuid?: string; title?: string; responsibleSub?: string; responsibleName?: string; recruiterName?: string; hasRecruiter?: boolean; responsibleVersion?: number; permissions?: { editar?: boolean; trocarResponsavel?: boolean } } }) {
  const [events, setEvents] = useState<Event[]>([])
  const [cursor, setCursor] = useState<number | null>(null)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    fetch(`/api/jobs/${encodeURIComponent(job.jobGuid ?? "")}/responsaveis/historico`, { cache: "no-store", signal: controller.signal })
      .then(async response => { const payload = await response.json(); if (!response.ok) throw new Error(payload.message || "Falha ao consultar histórico."); setEvents(payload.data.items); setCursor(payload.data.nextCursor) })
      .catch(error => { if (!controller.signal.aborted) setError(error.message) })
    return () => controller.abort()
  }, [job.jobGuid, job.responsibleVersion])
  async function more() {
    setLoading(true); setError("")
    try {
      const response = await fetch(`/api/jobs/${encodeURIComponent(job.jobGuid ?? "")}/responsaveis/historico?before=${cursor}`, { cache: "no-store" })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.message || "Falha ao consultar histórico.")
      setEvents(previous => [...previous, ...payload.data.items]); setCursor(payload.data.nextCursor)
    } catch (error) { setError(error instanceof Error ? error.message : "Falha ao consultar histórico.") }
    finally { setLoading(false) }
  }
  return <div className="text-sm">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h2 className="font-semibold">Informações da vaga</h2><p className="mt-1 font-semibold text-gray-800">{job.title}</p></div>
      {job.permissions?.editar ? <Link href={`/empresa/vagas/${encodeURIComponent(job.jobGuid ?? "")}/editar`} className="font-semibold text-orange-700 underline">Editar vaga</Link> : null}
    </div>
    <div className="mt-3 grid gap-3 sm:grid-cols-2">
      <p className="min-w-0 break-words"><strong>Hiring Manager:</strong> {job.responsibleName || "Responsável original da vaga"}</p>
      <p className="min-w-0 break-words"><strong>Recruiter:</strong> {job.recruiterName || (job.hasRecruiter ? "Nome indisponível" : "Não atribuído")}</p>
    </div>
    <details className="mt-3 border-t pt-3">
      <summary className="cursor-pointer font-semibold">Histórico de responsáveis</summary>
      <div className="mt-2 space-y-2">
      {!events.length && !error ? <p>Nenhuma troca registrada.</p> : null}
      {events.map(event => <div key={event.versao} className="border-t py-2">
        <p>{new Date(event.data).toLocaleString("pt-BR")} · {event.autor_nome}</p>
        <p>Hiring Manager: {event.anterior.hiringManager.nome || "Não informado"} → {event.novo.hiringManager.nome}</p>
        <p>Recruiter: {event.anterior.recruiter.nome || "Não atribuído"} → {event.novo.recruiter.nome}</p>
      </div>)}
      {error ? <p role="alert">{error}</p> : null}
      {cursor ? <button type="button" disabled={loading} onClick={() => void more()} className="text-orange-700 underline">{loading ? "Carregando..." : "Ver mais trocas"}</button> : null}
      </div>
    </details>
  </div>
}
