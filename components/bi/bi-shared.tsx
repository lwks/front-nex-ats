import type { ReactNode } from 'react'

export const panel = 'min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6'
export const input = 'min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900'
export const button = 'inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50'
export const primaryButton = `${button} border-orange-700 bg-orange-700 text-white hover:bg-orange-800`
const formatter = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })
const clock = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' })

export const formatBiNumber = (value: number) => formatter.format(value)

export function CollectionTime({ value, label = 'Última atualização' }: { value: string; label?: string }) {
  const date = new Date(value)
  if (!Number.isFinite(date.valueOf())) return null
  return <p className="text-sm text-slate-600">{label}: <time dateTime={value}>{clock.format(date)} (Brasília)</time></p>
}

export function BiAlert({ children }: { children: ReactNode }) {
  return <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">{children}</p>
}

export function BiAccessState({ status }: { status: 403 | 503 }) {
  return <section className={`${panel} space-y-3`}>
    <h1 className="text-2xl font-semibold">{status === 403 ? 'Acesso ao BI não permitido' : 'BI indisponível'}</h1>
    <p className="text-slate-600">{status === 403 ? 'Esta conta não tem permissão para consultar o BI.' : 'Não foi possível verificar o acesso. Tente novamente em instantes.'}</p>
  </section>
}
