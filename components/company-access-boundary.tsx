"use client"

import { createContext, useContext, useEffect, useState, type ReactNode } from "react"

export type CompanyContext = {
  modo: "LEGADO" | "EMPRESA"
  empresa: { id: string; nome: string } | null
  papel: "GESTOR" | "RECRUTADOR" | null
  permissoes: { operarVagas: boolean; criarVagas?: boolean; acessarVagas?: boolean }
  recrutadores?: Array<{ sub: string; nome: string }>
  gestores: Array<{ sub: string; nome: string }>
}

const Context = createContext<CompanyContext | null>(null)
export const useCompanyContext = () => useContext(Context)

export function CompanyAccessBoundary({ children }: { children: ReactNode }) {
  const [context, setContext] = useState<CompanyContext | null>(null)
  const [error, setError] = useState("")
  useEffect(() => {
    const controller = new AbortController()
    fetch("/api/empresa/contexto", { cache: "no-store", signal: controller.signal })
      .then(async response => {
        const payload = await response.json()
        if (!response.ok) throw new Error(payload.message || "Não foi possível consultar o acesso da empresa.")
        setContext(payload.data)
      })
      .catch(error => { if (!controller.signal.aborted) setError(error.message) })
    return () => controller.abort()
  }, [])
  if (error) return <div className="space-y-4 p-8"><p role="alert">{error}</p><div className="flex gap-4"><button type="button" onClick={() => window.location.reload()} className="text-orange-700 underline">Tentar novamente</button><a href="/api/auth/logout" className="text-orange-700 underline">Sair</a></div></div>
  if (!context) return <p role="status" className="p-8">Carregando acesso da empresa...</p>
  if (!(context.permissoes.acessarVagas ?? context.permissoes.operarVagas)) return <div className="p-8"><p role="alert">Seu perfil não possui acesso às vagas e candidaturas da empresa.</p><a href="/api/auth/logout" className="mt-4 inline-block text-orange-700 underline">Sair</a></div>
  return <Context.Provider value={context}>{children}</Context.Provider>
}
