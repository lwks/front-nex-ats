'use client'

import { useEffect, useRef, useState } from 'react'
import { Download } from 'lucide-react'
import { biErrorMessage, fetchBiCsv, fetchBiReport, type BiReport, type BiReportFilters } from '@/services/bi-service'
import { BiAlert, CollectionTime, button, formatBiNumber, input, panel } from './bi-shared'

const initialFilters = { vacancy: '', status: '' }
const stageLabels: Record<string, string> = {
  novo: 'Novo', 'entrevista-rh': 'Entrevista RH', contratado: 'Contratado', rejeitado: 'Rejeitado',
}
const stageLabel = (stage: string) => stageLabels[stage] ?? (stage.charAt(0).toUpperCase() + stage.slice(1))

function Metrics({ items }: { items: [string, number | null][] }) {
  return <dl className="grid auto-rows-fr grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
    {items.map(([label, value]) => <div key={label} className="rounded-xl bg-slate-50 p-4">
      <dt className="text-sm font-medium text-slate-600">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold tabular-nums">{value === null ? '—' : formatBiNumber(value)}</dd>
    </div>)}
  </dl>
}

function Bars({ data, empty }: { data: { label: string; count: number }[]; empty: string }) {
  if (!data.some(({ count }) => count > 0)) return <p className="text-sm text-slate-600">{empty}</p>
  const max = data.reduce((peak, item) => Math.max(peak, item.count), 1)
  return <ul className="max-h-96 space-y-3 overflow-y-auto pr-2">
    {data.map(({ label, count }, index) => <li key={`${label}-${index}`} className="space-y-1">
      <div className="flex justify-between gap-2 text-sm"><span>{label}</span><span className="font-semibold tabular-nums">{formatBiNumber(count)}</span></div>
      <div aria-hidden="true" className="h-2 rounded-full bg-slate-100"><div className="h-full rounded-full bg-orange-600" style={{ width: `${count * 100 / max}%` }} /></div>
    </li>)}
  </ul>
}

function Platform({ report }: { report: BiReport }) {
  const { platform, quality } = report
  const { auth } = platform
  return <section className="space-y-4" aria-labelledby="bi-platform-heading">
    <div><h2 id="bi-platform-heading" className="text-xl font-semibold">Plataforma</h2><p className="text-sm text-slate-600">Indicadores globais, sem os filtros de recrutamento.</p></div>
    <div className={panel}><Metrics items={[
      ['Perfis cadastrados', platform.dynamodb_candidate_profiles], ['Registros em Usuários', platform.dynamodb_usuarios],
      ['Vagas cadastradas', platform.vacancies], ['Perfis sem candidatura vinculada', platform.profiles_without_application],
      ['Média de candidaturas por vaga', platform.applications_per_vacancy],
    ]} /></div>
    <div className="grid gap-4 xl:grid-cols-2">
      <section className={`${panel} space-y-3`}><h3 className="font-semibold">Contas e acesso</h3>
        {auth.available ? <>
          <CollectionTime value={auth.collected_at} label="Última atualização das contas" />
          <Metrics items={[
            ['Total de contas', auth.total], ['Contas confirmadas', auth.authenticated], ['Contas pendentes', auth.pending],
            ['Sem novo login há 7 dias', auth.inactive_7d], ['Nunca fizeram login', auth.never_signed_in],
          ]} />
        </> : <p className="text-sm text-slate-600">Indicadores de contas indisponíveis no momento.</p>}
      </section>
      <section className={`${panel} space-y-3`}><h3 className="font-semibold">Qualidade dos dados</h3>
        <Metrics items={[
          ['Candidaturas na base', quality.all_applications], ['Vinculadas a vagas', quality.linked_applications],
          ['Sem vaga válida', quality.orphan_applications], ['Sem identificador de candidato', quality.applications_without_candidate_sub],
        ]} />
      </section>
    </div>
  </section>
}

export function BiDashboard() {
  const [filters, setFilters] = useState<BiReportFilters>(initialFilters)
  const [report, setReport] = useState<BiReport | null>(null)
  const [pending, setPending] = useState(true)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState('')
  const requestRef = useRef<AbortController | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    requestRef.current = controller
    void fetchBiReport(filters, controller.signal).then(data => {
      if (!controller.signal.aborted) setReport(data)
    }).catch(reason => {
      if (!controller.signal.aborted) { setReport(null); setError(biErrorMessage(reason, 'Não foi possível carregar o relatório.')) }
    }).finally(() => {
      if (!controller.signal.aborted) setPending(false)
    })
    return () => controller.abort()
  }, [filters, reload])

  function changeFilters(next: BiReportFilters) {
    requestRef.current?.abort()
    setPending(true)
    setError('')
    setExportError('')
    setFilters(next)
  }

  function retry() {
    setPending(true)
    setError('')
    setReload(value => value + 1)
  }

  async function exportCsv() {
    setExporting(true)
    setExportError('')
    try {
      const url = URL.createObjectURL(await fetchBiCsv(filters))
      const link = document.createElement('a')
      link.href = url
      link.download = 'clusterjobs-bi.csv'
      document.body.append(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (reason) {
      setExportError(biErrorMessage(reason, 'Não foi possível exportar o CSV.'))
    } finally {
      setExporting(false)
    }
  }

  return <div className="space-y-6">
    <header className="space-y-2"><h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Dashboard de BI</h1>
      <p className="text-slate-600">Acompanhe candidaturas, vagas e indicadores da plataforma.</p>
      {report && !pending && <CollectionTime value={report.collected_at} />}
    </header>
    <section aria-label="Filtros de recrutamento" className={`${panel} grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-[2fr_1fr_auto_auto]`}>
      <label className="space-y-1 text-sm font-semibold">Vaga<select className={input} value={filters.vacancy} onChange={event => changeFilters({ ...filters, vacancy: event.target.value })}>
        <option value="">Todas as vagas</option>
        {report?.recruitment.vacancies.map(vacancy => <option key={vacancy.id} value={vacancy.id}>{vacancy.title}</option>)}
      </select></label>
      <label className="space-y-1 text-sm font-semibold">Etapa<select className={input} value={filters.status} onChange={event => changeFilters({ ...filters, status: event.target.value })}>
        <option value="">Todas as etapas</option>
        {report?.recruitment.stages.map(stage => <option key={stage.name} value={stage.name}>{stageLabel(stage.name)}</option>)}
      </select></label>
      <button className={button} type="button" disabled={!filters.vacancy && !filters.status} onClick={() => changeFilters({ ...initialFilters })}>Limpar filtros</button>
      <button className={`${button} gap-2`} type="button" disabled={pending || exporting || !report} onClick={() => void exportCsv()}><Download size={16} aria-hidden="true" />{exporting ? 'Exportando…' : 'Exportar CSV'}</button>
    </section>
    {exportError && <BiAlert>{exportError}</BiAlert>}
    {pending && <p role="status" className={panel}>Carregando relatório…</p>}
    {error && <div className="space-y-3"><BiAlert>{error}</BiAlert><button className={button} type="button" onClick={retry}>Tentar novamente</button></div>}
    {report && !pending && <>
      <section className="space-y-4" aria-labelledby="bi-recruitment-heading">
        <h2 id="bi-recruitment-heading" className="text-xl font-semibold">Recrutamento</h2>
        <div className={panel}><Metrics items={[
          ['Candidaturas', report.recruitment.applications], ['Candidatos únicos', report.recruitment.unique_candidates],
        ]} /></div>
        <div className="grid gap-4 lg:grid-cols-2">
          <section className={`${panel} space-y-4`}><h3 className="font-semibold">Candidaturas por dia (UTC)</h3>
            <Bars data={report.recruitment.daily_applications.map(day => ({ label: day.date.split('-').reverse().join('/'), count: day.count }))} empty="Nenhuma candidatura com data para estes filtros." />
          </section>
          <section className={`${panel} space-y-4`}><h3 className="font-semibold">Distribuição por etapa atual</h3>
            <Bars data={report.recruitment.stages.map(stage => ({ label: stageLabel(stage.name), count: stage.count }))} empty="Nenhuma candidatura para estes filtros." />
          </section>
        </div>
        <section className={`${panel} space-y-4`}><h3 className="font-semibold">Ranking de vagas</h3>
          {report.recruitment.vacancies.length ? <div className="max-h-96 overflow-auto"><table className="w-full text-left text-sm">
            <thead className="sticky top-0 bg-white"><tr><th scope="col" className="p-2">Vaga</th><th scope="col" className="p-2">Status da vaga</th><th scope="col" className="p-2 text-right">Candidaturas</th></tr></thead>
            <tbody>{report.recruitment.vacancies.filter(vacancy => !filters.vacancy || vacancy.id === filters.vacancy).map(vacancy => <tr key={vacancy.id} className="border-t border-slate-200"><th scope="row" className="p-2 font-medium">{vacancy.title}</th><td className="p-2">{vacancy.status || '—'}</td><td className="p-2 text-right tabular-nums">{formatBiNumber(vacancy.applications)}</td></tr>)}</tbody>
          </table></div> : <p className="text-sm text-slate-600">Nenhuma vaga disponível.</p>}
        </section>
      </section>
      <Platform report={report} />
      <section className={`${panel} space-y-3`}><h2 className="text-lg font-semibold">Como interpretar os dados</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600">{report.limitations.map(note => <li key={note}>{note}</li>)}</ul>
      </section>
    </>}
  </div>
}
