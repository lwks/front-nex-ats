"use client"

import Link from "next/link"
import { ChartNoAxesCombined, ChevronDown, Columns3, LayoutGrid } from "lucide-react"

export function AtsHeaderMenu() {
  return <details className="group relative shrink-0" onKeyDown={event => {
    if (event.key === "Escape") { event.currentTarget.open = false; event.currentTarget.querySelector("summary")?.focus() }
  }}>
    <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-full bg-[#FF6B00] px-5 py-3 text-sm font-semibold text-white [&::-webkit-details-marker]:hidden">
      <LayoutGrid className="size-4" aria-hidden="true" />ATS<ChevronDown className="size-4 group-open:rotate-180" aria-hidden="true" />
    </summary>
    <nav aria-label="Menu ATS" className="absolute right-0 top-full z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-2 text-slate-900 shadow-xl">
      <Link href="/empresa/candidaturas" className="flex min-h-16 items-center gap-3 rounded-lg p-3 hover:bg-orange-50" onClick={event => event.currentTarget.closest("details")?.removeAttribute("open")}>
        <Columns3 className="size-5 shrink-0 text-orange-700" aria-hidden="true" /><span><span className="block text-sm font-semibold">Pipeline de candidaturas</span><span className="block text-xs text-slate-500">Acompanhar processos seletivos</span></span>
      </Link>
      <Link href="/empresa/relatorio" className="flex min-h-16 items-center gap-3 rounded-lg border-t border-slate-100 p-3 hover:bg-orange-50" onClick={event => event.currentTarget.closest("details")?.removeAttribute("open")}>
        <ChartNoAxesCombined className="size-5 shrink-0 text-orange-700" aria-hidden="true" /><span><span className="block text-sm font-semibold">Relatórios</span><span className="block text-xs text-slate-500">Consultar indicadores</span></span>
      </Link>
    </nav>
  </details>
}
