import { AtsHeaderMenu } from '@/components/ats-header-menu'
import Link from 'next/link'
import { Briefcase, LogIn, UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { BiAccessLink } from '@/components/bi-access-link'

export function PublicJobsHeader({ authenticatedUser = null, isCandidate = false, detail = false }: {
  authenticatedUser?: string | null
  isCandidate?: boolean
  detail?: boolean
}) {
  const boardHref = detail ? '/jobs/list' : '#vagas'
  return <header className="relative z-30 border-b border-black/5 bg-white/90 backdrop-blur">
    <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-6 flex-wrap px-4 py-4">
      <Link href="/jobs/list" className="flex items-center gap-3">
        <div className="flex size-11 items-center justify-center rounded-2xl bg-[#FF6B00] text-white shadow-[0_12px_30px_rgba(255,107,0,0.28)]"><Briefcase className="size-5" /></div>
        <div><p className="text-lg font-semibold tracking-tight">ClusterHR</p><p className="text-sm text-slate-500">Job Board</p></div>
      </Link>
      {authenticatedUser ? <BiAccessLink className="ml-auto text-sm font-semibold text-orange-700 hover:underline" /> : null}
      {authenticatedUser && isCandidate ? <div className="flex flex-wrap gap-3 text-sm font-semibold text-[#C44E00] md:hidden"><Link href="/meu-perfil">Meu perfil</Link><Link href="/minhas-candidaturas">Minhas candidaturas</Link></div> : null}
      {authenticatedUser && !isCandidate ? <div className="flex w-full items-center justify-between gap-3 border-t pt-3 md:hidden"><span className="truncate text-sm">{authenticatedUser} · Empresa</span><a href="/api/auth/logout" className="shrink-0 text-sm text-slate-500">Sair</a><AtsHeaderMenu /></div> : null}
      <div className="hidden items-center gap-6 md:flex">
        <nav className="flex items-center gap-6 text-sm font-medium text-slate-600">
          <Link href={boardHref} className="transition hover:text-[#FF6B00]">Vagas</Link>
          <Link href={detail ? '/jobs/list#como-funciona' : '#como-funciona'} className="transition hover:text-[#FF6B00]">Como funciona</Link>
          <Link href={detail ? '/jobs/list#contato' : '#contato'} className="transition hover:text-[#FF6B00]">Contato</Link>
        </nav>
        <div className="flex items-center gap-3">
          {authenticatedUser ? <>
            {!isCandidate ? <AtsHeaderMenu /> : null}
            {isCandidate ? <><Link href="/meu-perfil" className="text-sm font-semibold text-[#C44E00] hover:underline">Meu perfil</Link><Link href="/minhas-candidaturas" className="text-sm font-semibold text-[#C44E00] hover:underline">Minhas candidaturas</Link></> : null}
            <span className="max-w-48 truncate text-sm font-semibold text-slate-700" aria-label="Usuário conectado">{authenticatedUser}</span>
            <a href="/api/auth/logout" className="text-sm text-slate-500 hover:text-slate-900">Sair</a>
          </> : <>
            <Button asChild variant="outline" className="rounded-full border-[#FF6B00]/25 px-5 text-[#C44E00] hover:bg-[#FFF1E8] hover:text-[#C44E00]"><Link href="/?mode=register"><UserPlus className="size-4" />Criar conta</Link></Button>
            <Button asChild className="rounded-full bg-[#FF6B00] px-5 text-white hover:bg-[#E55F00]"><Link href="/?mode=login"><LogIn className="size-4" />Entrar no ATS</Link></Button>
          </>}
        </div>
      </div>
    </div>
  </header>
}
