'use client'

import { useEffect, useRef, useState } from 'react'
import {
  biErrorMessage, candidateFacets, fetchBiCandidates, fetchBiFilterOptions, skillFacets,
  type BiCandidateCard, type BiCandidateFilters, type BiCandidatePage, type BiFilterOptions, type SingleFacet, type SkillFacet,
} from '@/services/bi-service'
import { BiAlert, CollectionTime, button, formatBiNumber, input, panel, primaryButton } from './bi-shared'
import { areaLabel, BiProfileDialog } from './bi-profile'

function CandidateCard({ candidate, open }: { candidate: BiCandidateCard; open: (trigger: HTMLButtonElement) => void }) {
  const facts = [
    ['Experiência', candidate.experience], ['Empresa atual', candidate.currentCompany], ['Setor atual', candidate.currentSector],
    ['Times', candidate.teams.join(', ')], ['Modelo de trabalho', candidate.workModels.join(', ')], ['Contratação', candidate.contracts.join(', ')],
  ]
  return <article className={`${panel} flex flex-col gap-4`}>
    <div className="space-y-1"><h3 className="break-words text-lg font-semibold">{candidate.name}</h3>
      <p className="text-sm text-slate-600">{[candidate.city, candidate.state, candidate.seniority].filter(Boolean).join(' · ') || 'Localização e senioridade não informadas'}</p>
    </div>
    {candidate.adherence && <p className="rounded-lg bg-orange-50 px-3 py-2 text-sm text-orange-900">{candidate.adherence.percentage}% de aderência aos filtros ({candidate.adherence.matched}/{candidate.adherence.total})</p>}
    <dl className="grid grid-cols-2 gap-3 text-sm">{facts.filter(([, value]) => value).map(([label, value]) => <div key={label} className="min-w-0"><dt className="font-medium text-slate-600">{label}</dt><dd className="break-words">{value}</dd></div>)}</dl>
    {!!candidate.skills.length && <ul aria-label="Competências" className="flex flex-wrap gap-2">{candidate.skills.map((skill, index) => <li key={`${skill}-${index}`} className="break-all rounded-full bg-slate-100 px-3 py-1 text-xs font-medium">{skill}</li>)}</ul>}
    <button type="button" className={`${button} mt-auto self-start`} onClick={event => open(event.currentTarget)}>Expandir perfil</button>
  </article>
}

const singles = Object.entries(candidateFacets) as [SingleFacet, string][]
const skills = Object.entries(skillFacets) as [SkillFacet, string][]

export function BiCandidates() {
  const [filters, setFilters] = useState<BiCandidateFilters>({})
  const [options, setOptions] = useState<BiFilterOptions | null>(null)
  const [optionsError, setOptionsError] = useState('')
  const [result, setResult] = useState<BiCandidatePage | null>(null)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [reload, setReload] = useState(0)
  const [selected, setSelected] = useState<BiCandidateCard | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const requestRef = useRef<AbortController | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    void fetchBiFilterOptions(controller.signal).then(data => {
      if (!controller.signal.aborted) setOptions(data)
    }).catch(reason => {
      if (!controller.signal.aborted) setOptionsError(biErrorMessage(reason, 'Não foi possível carregar as opções de filtro.'))
    })
    return () => controller.abort()
  }, [reload])

  useEffect(() => {
    const controller = new AbortController()
    requestRef.current = controller
    const timer = window.setTimeout(() => {
      void fetchBiCandidates(filters, page, controller.signal).then(data => {
        if (!controller.signal.aborted) setResult(data)
      }).catch(reason => {
        if (!controller.signal.aborted) { setResult(null); setError(biErrorMessage(reason, 'Não foi possível consultar os candidatos.')) }
      }).finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    }, 250)
    return () => { controller.abort(); window.clearTimeout(timer) }
  }, [filters, page, reload])

  function prepareSearch() {
    requestRef.current?.abort()
    setLoading(true)
    setError('')
  }

  function applyFilters(next: BiCandidateFilters) {
    prepareSearch()
    setFilters(next)
    setPage(1)
  }

  function changePage(next: number) {
    prepareSearch()
    setPage(next)
  }

  function retry() {
    prepareSearch()
    setOptionsError('')
    setReload(value => value + 1)
  }

  return <div className="space-y-6">
    <header className="space-y-2"><h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Busca de candidatos</h1>
      <p className="text-slate-600">Encontre perfis por experiência, habilidades e preferências.</p>
    </header>
    <section aria-labelledby="bi-candidates-filters" className={`${panel} space-y-4`}>
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 id="bi-candidates-filters" className="text-lg font-semibold">Filtrar candidatos</h2>
        <button className={button} type="button" onClick={() => applyFilters({})}>Limpar filtros</button></div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="space-y-1 text-sm font-semibold">Buscar candidatos<input className={input} type="search" value={filters.text ?? ''} maxLength={100} placeholder="Nome ou habilidade" onChange={event => applyFilters({ ...filters, text: event.target.value })} /></label>
        {singles.map(([key, label]) => <label className="space-y-1 text-sm font-semibold" key={key}>{label}
          <select className={input} value={filters[key] ?? ''} disabled={!options} onChange={event => applyFilters({ ...filters, [key]: event.target.value })}>
            <option value="">Qualquer opção</option>
            {options?.options[key]?.map(value => <option key={value} value={value}>{key === 'area' ? areaLabel(value) : value}</option>)}
          </select>
        </label>)}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">{skills.map(([key, label]) => <details key={key} className="min-w-0 rounded-lg border border-slate-300 p-3 text-sm">
        <summary className="cursor-pointer font-semibold">{label}{!!filters[key]?.length && ` (${filters[key].length})`}</summary>
        <fieldset className="mt-2 max-h-48 space-y-2 overflow-auto" aria-label={label}>
          {options?.options[key]?.length ? options.options[key].map(skill => {
            const current = filters[key] ?? []
            const checked = current.includes(skill)
            return <label key={skill} className="flex gap-2 break-words"><input type="checkbox" className="accent-orange-700" checked={checked} disabled={!checked && current.length >= 20} onChange={() => applyFilters({ ...filters, [key]: checked ? current.filter(value => value !== skill) : [...current, skill] })} />{skill}</label>
          }) : <p className="text-slate-600">{options ? 'Nenhuma opção disponível.' : 'Opções ainda indisponíveis.'}</p>}
        </fieldset>
      </details>)}</div>
      <p className="text-sm text-slate-600">Ao selecionar várias competências de um tipo, basta uma delas coincidir. Os cards mostram a aderência a todos os filtros ativos.</p>
      {optionsError && <div className="space-y-2"><BiAlert>{optionsError}</BiAlert><button type="button" className={button} onClick={retry}>Recarregar opções</button></div>}
    </section>
    <section aria-labelledby="bi-candidates-results" className="space-y-4">
      <div><h2 id="bi-candidates-results" className="text-xl font-semibold">Candidatos disponíveis</h2>
        {result && !loading && <><p aria-live="polite" className="text-sm text-slate-600">{formatBiNumber(result.total)} {result.total === 1 ? 'candidato encontrado' : 'candidatos encontrados'}</p><CollectionTime value={result.collected_at} /></>}
      </div>
      {loading && <p role="status" className={panel}>Buscando candidatos…</p>}
      {error && <div className="space-y-3"><BiAlert>{error}</BiAlert><button type="button" className={button} onClick={retry}>Tentar novamente</button></div>}
      {result && !loading && <>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {result.items.map(candidate => <CandidateCard key={candidate.id} candidate={candidate} open={trigger => { triggerRef.current = trigger; setSelected(candidate) }} />)}
        </div>
        {!result.items.length && <p className={panel}>{result.total ? 'Nenhum candidato nesta página.' : 'Nenhum candidato encontrado para estes filtros.'}</p>}
        {(result.pages > 1 || page > 1) && <nav aria-label="Paginação de candidatos" className="flex flex-wrap items-center justify-between gap-2">
          <button type="button" className={button} disabled={page <= 1} onClick={() => changePage(Math.min(page - 1, result.pages))}>Página anterior</button>
          <span className="text-sm text-slate-600">Página {formatBiNumber(page)} de {formatBiNumber(result.pages)}</span>
          <button type="button" className={primaryButton} disabled={page >= result.pages} onClick={() => changePage(page + 1)}>Próxima página</button>
        </nav>}
      </>}
    </section>
    {selected && <BiProfileDialog key={selected.id} candidate={selected} close={() => { setSelected(null); requestAnimationFrame(() => triggerRef.current?.focus()) }} />}
  </div>
}
