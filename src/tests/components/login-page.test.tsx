import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { LoginPage } from '@/components/login-page'

const navigation = vi.hoisted(() => ({ params: new URLSearchParams() }))

vi.mock('next/navigation', () => ({ useSearchParams: () => navigation.params }))
vi.mock('@/lib/auth/supabase-browser', () => ({ createSupabaseBrowserClient: () => null }))

const consentPath = `/oauth/consent?authorization_id=${'a'.repeat(32)}`
const connectText = 'Entre para conectar sua conta ao ClusterJobs'

function render(next?: string) {
  navigation.params = new URLSearchParams({ mode: 'login', ...(next ? { next } : {}) })
  return renderToStaticMarkup(<LoginPage />)
}

describe('texto da tela de login', () => {
  beforeEach(() => vi.stubGlobal('React', React))

  it('não cita um conector específico ao entrar para autorizar uma conexão', () => {
    const page = render(consentPath)
    expect(page).toContain(connectText)
    expect(page).not.toContain('ClusterJobs Vagas')
    expect(page).not.toContain('ClusterJobs Empresas')
  })

  it('usa o texto padrão sem destino ou com uma autorização inválida', () => {
    for (const next of [undefined, '/oauth/consent?authorization_id=invalido']) {
      const page = render(next)
      expect(page).toContain('Entre na sua conta')
      expect(page).not.toContain(connectText)
    }
  })
})
