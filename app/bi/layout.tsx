import type { ReactNode } from 'react'
import Link from 'next/link'
import { headers } from 'next/headers'
import { requireBiPage } from '@/lib/bi-server'
import { biPagePath } from '@/lib/auth/supabase'

export default async function BiLayout({ children }: { children: ReactNode }) {
  const path = biPagePath((await headers()).get('x-ats-bi-path')) ?? '/bi'
  const status = await requireBiPage(path)
  if (status !== 200) {
    return <main className="mx-auto max-w-5xl space-y-4 px-4 py-10">
      <h1 className="text-2xl font-semibold">{status === 403 ? 'Acesso ao BI não permitido' : 'BI temporariamente indisponível'}</h1>
      <p role="alert">{status === 403
        ? 'Sua conta não possui acesso ao BI.'
        : 'Não foi possível verificar o acesso ao BI. Tente novamente.'}</p>
      <Link className="font-semibold text-orange-700 underline" href="/jobs/list">Voltar para vagas</Link>
    </main>
  }

  return <>
    <header className="border-b bg-white">
      <nav aria-label="Navegação BI" className="mx-auto flex max-w-7xl flex-wrap items-center gap-4 px-4 py-4 text-sm font-semibold text-slate-700">
        <Link className="hover:text-orange-700" href="/bi" prefetch={false}>Dashboards</Link>
        <Link className="hover:text-orange-700" href="/bi/candidatos" prefetch={false}>Candidatos</Link>
        <Link className="ml-auto hover:text-orange-700" href="/jobs/list">Voltar para vagas</Link>
        <a className="hover:text-orange-700" href="/api/auth/logout">Sair</a>
      </nav>
    </header>
    {children}
  </>
}
