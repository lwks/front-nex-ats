import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { authReturnPath, destinationAfterSignIn, isDirectSupabaseSession } from '@/lib/auth/supabase'
import { getMcpCallback, getMcpConsentConfig } from '@/lib/auth/mcp-consent'
import McpConsentPage, { metadata } from '@/app/oauth/consent/page'
import { submitMcpConsent } from '@/app/oauth/consent/actions'

const auth = vi.hoisted(() => ({
  redirect: vi.fn((path: string) => { throw new Error(`REDIRECT:${path}`) }),
  headers: vi.fn(),
  user: vi.fn(),
  details: vi.fn(),
  approve: vi.fn(),
  deny: vi.fn(),
  grants: vi.fn(),
}))
vi.mock('next/navigation', () => ({ redirect: auth.redirect }))
vi.mock('next/headers', () => ({ headers: auth.headers }))
vi.mock('@/lib/auth/supabase-server', () => ({
  getMcpConsentUser: auth.user,
  createSupabaseServerClient: async () => ({ auth: { oauth: {
    getAuthorizationDetails: auth.details,
    approveAuthorization: auth.approve,
    denyAuthorization: auth.deny,
    listGrants: auth.grants,
  } } }),
}))

const origin = 'https://clusterjobs.example'
const callback = 'https://client.example/return'
const clientId = '11111111-1111-4111-8111-111111111111'
const authorizationId = '0123456789abcdefghijklmnopqrstuv'
const consentPath = `/oauth/consent?authorization_id=${authorizationId}`
const user = { id: 'user-1' }
const details = {
  authorization_id: authorizationId, redirect_uri: callback, client: { id: clientId },
  user, scope: 'openid offline_access',
}

function form(decision = 'approve') {
  const data = new FormData()
  data.set('authorization_id', authorizationId)
  data.set('decision', decision)
  return data
}

describe('ClusterJobs MCP OAuth consent', () => {
  beforeEach(() => {
    auth.approve.mockReset()
    auth.deny.mockReset()
    auth.details.mockReset()
    auth.grants.mockReset()
    auth.user.mockResolvedValue(user)
    auth.headers.mockResolvedValue(new Headers({ origin }))
    auth.details.mockResolvedValue({ data: details, error: null })
    vi.stubEnv('MCP_OAUTH_CONSENT_ORIGIN', origin)
    vi.stubEnv('MCP_OAUTH_CLIENTS', JSON.stringify({ [clientId]: { name: 'Cliente de teste', redirectUris: [callback] } }))
  })

  afterEach(() => vi.unstubAllEnvs())

  it('preserva apenas o retorno estrito do consentimento no login', async () => {
    expect(authReturnPath(consentPath)).toBe(consentPath)
    expect(destinationAfterSignIn('COMPANY', consentPath)).toBe(consentPath)
    expect(authReturnPath(`${consentPath}&next=//outro.example`)).toBeNull()
    expect(authReturnPath(`//outro.example${consentPath}`)).toBeNull()
    expect(authReturnPath(`/oauth/consent?authorization_id=${clientId}`)).toBeNull()
    auth.user.mockResolvedValue(null)
    await expect(McpConsentPage({ searchParams: Promise.resolve({ authorization_id: authorizationId }) }))
      .rejects.toThrow(`REDIRECT:/?mode=login&next=${encodeURIComponent(consentPath)}`)
    expect(auth.details).not.toHaveBeenCalled()
  })

  it('separa credenciais delegadas da sessão direta', () => {
    expect(isDirectSupabaseSession({ sub: user.id } as never)).toBe(true)
    expect(isDirectSupabaseSession({ sub: user.id, client_id: clientId } as never)).toBe(false)
    expect(isDirectSupabaseSession({ sub: user.id, clusterjobs_mcp_access: true } as never)).toBe(false)
  })

  it('aprova a solicitação verificada e devolve somente ao callback cadastrado', async () => {
    auth.approve.mockResolvedValue({ data: { redirect_url: `${callback}?code=allowed&state=state` } })
    await expect(submitMcpConsent(form())).rejects.toThrow(`REDIRECT:${callback}?code=allowed&state=state`)
    expect(auth.approve).toHaveBeenCalledWith(authorizationId, { skipBrowserRedirect: true })
  })

  it('nega a solicitação no Supabase e preserva o erro OAuth na volta', async () => {
    auth.deny.mockResolvedValue({ data: { redirect_url: `${callback}?error=access_denied` } })
    await expect(submitMcpConsent(form('deny'))).rejects.toThrow(`REDIRECT:${callback}?error=access_denied`)
    expect(auth.deny).toHaveBeenCalledWith(authorizationId, { skipBrowserRedirect: true })
  })

  it('rejeita um POST de origem diferente sem acessar o Supabase', async () => {
    auth.headers.mockResolvedValue(new Headers({ origin: 'https://wrong.example' }))
    await expect(submitMcpConsent(form())).rejects.toThrow('REDIRECT:/oauth/consent')
    expect(auth.details).not.toHaveBeenCalled()
    expect(auth.approve).not.toHaveBeenCalled()
  })

  it.each([
    { scope: 'openid email' },
    { client: { id: 'unlisted-client' } },
    { user: { id: 'other-user' } },
    { redirect_uri: 'https://wrong.example/return' },
  ])('rejeita os dados divergentes %o antes de decidir', async (mismatch) => {
    auth.details.mockResolvedValue({ data: { ...details, ...mismatch }, error: null })
    await expect(submitMcpConsent(form())).rejects.toThrow('REDIRECT:/oauth/consent')
    expect(auth.approve).not.toHaveBeenCalled()
  })

  it('recusa URL de retorno alterada ou com código duplicado', () => {
    const config = getMcpConsentConfig()!
    expect(getMcpCallback('https://wrong.example/return?code=1', config)).toBeNull()
    expect(getMcpCallback(`${callback}?code=1&code=2`, config)).toBeNull()
    expect(getMcpCallback(`${callback}?code=1&state=ok`, config)).toEqual({ url: `${callback}?code=1&state=ok`, clientId })
  })

  it('só segue o redirecionamento automático com um grant existente para o cliente fixo', async () => {
    auth.details.mockResolvedValue({ data: { redirect_url: `${callback}?code=known` }, error: null })
    auth.grants.mockResolvedValue({ data: [{ client: { id: clientId }, scopes: ['openid'] }], error: null })
    await expect(McpConsentPage({ searchParams: Promise.resolve({ authorization_id: authorizationId }) }))
      .rejects.toThrow(`REDIRECT:${callback}?code=known`)
    auth.grants.mockResolvedValue({ data: [], error: null })
    const invalid = await McpConsentPage({ searchParams: Promise.resolve({ authorization_id: authorizationId }) })
    expect(invalid).toBeTruthy()
  })

  it('usa um título neutro na aba e na solicitação inválida, sem citar um conector', async () => {
    expect(metadata.title).toBe('Conectar ao ClusterJobs')
    const renderInvalid = async (id?: string) => renderToStaticMarkup(
      await McpConsentPage({ searchParams: Promise.resolve({ authorization_id: id }) }),
    )
    const missing = await renderInvalid()
    auth.details.mockResolvedValue({ data: null, error: new Error('expired') })
    const expired = await renderInvalid(authorizationId)
    for (const html of [missing, expired]) {
      expect(html).toContain('<h1 class="text-2xl font-semibold">Conectar ao ClusterJobs</h1>')
      expect(html).toContain('Solicitação inválida ou expirada.')
      expect(html).not.toMatch(/Vagas|Empresas/)
    }
  })

  describe('texto por conector', () => {
    const renderPage = async () => renderToStaticMarkup(
      await McpConsentPage({ searchParams: Promise.resolve({ authorization_id: authorizationId }) }),
    )
    const useClient = (client: Record<string, unknown>) => vi.stubEnv('MCP_OAUTH_CLIENTS', JSON.stringify({
      [clientId]: { name: 'Cliente de teste', redirectUris: [callback], ...client },
    }))

    it('mantém o texto do ClusterJobs Vagas quando o cliente não informa conector', async () => {
      expect(getMcpConsentConfig()!.clients.get(clientId)).toEqual({ name: 'Cliente de teste', redirectUris: [callback] })
      const html = await renderPage()
      expect(html).toContain('<h1 class="text-2xl font-semibold">Conectar ClusterJobs Vagas</h1>')
      expect(html).toContain('<strong>Cliente de teste</strong> solicita acesso para consultar vagas públicas abertas do ClusterJobs.')
      expect(html).toContain('Contas de candidato também podem enviar candidaturas, sempre com confirmação no chat para cada vaga.')
      expect(html).toContain('A conexão confirma sua identidade com o escopo OpenID.')
      expect(html).toContain('O aplicativo pode renovar o acesso à busca e, em contas de candidato, à candidatura depois que você sair desta página.')
      expect(html).toContain('<a class="text-primary underline underline-offset-4" href="/mcp/privacidade">política de privacidade do ClusterJobs Vagas</a>')
      expect(html).not.toMatch(/Empresas|\/mcp\/empresas\/privacidade|somente leitura/)
    })

    it('mostra o ClusterJobs Empresas, a permissão somente leitura e a política própria', async () => {
      useClient({ connector: 'empresas' })
      expect(getMcpConsentConfig()!.clients.get(clientId)?.connector).toBe('empresas')
      const html = await renderPage()
      expect(html).toContain('Conectar ClusterJobs Empresas')
      expect(html).toContain('<strong>Cliente de teste</strong> solicita acesso para consultar as vagas da sua empresa e os candidatos dessas vagas (somente leitura).')
      expect(html).toContain('O aplicativo pode renovar o acesso à consulta depois que você sair desta página.')
      expect(html).toContain('<a class="text-primary underline underline-offset-4" href="/mcp/empresas/privacidade">política de privacidade do ClusterJobs Empresas</a>')
      expect(html).not.toContain('href="/mcp/privacidade"')
      expect(html).not.toMatch(/ClusterJobs Vagas|vagas públicas abertas|enviar candidaturas/)
    })

    it('aprova a solicitação do cliente Empresas pelo mesmo fluxo verificado', async () => {
      useClient({ connector: 'empresas' })
      auth.approve.mockResolvedValue({ data: { redirect_url: `${callback}?code=empresas` } })
      await expect(submitMcpConsent(form())).rejects.toThrow(`REDIRECT:${callback}?code=empresas`)
    })

    // Each row is [JSON label, value] so array values keep their brackets in the test title.
    it.each([
      'vagas', 'Empresas', '', null, 1, true, ['empresas'], { name: 'empresas' },
    ].map(connector => [JSON.stringify(connector), connector] as const))(
      'rejeita a configuração com conector inválido %s', async (_label, connector) => {
      useClient({ connector })
      expect(getMcpConsentConfig()).toBeNull()
      const html = await renderPage()
      expect(html).toContain('Solicitação inválida ou expirada.')
      expect(auth.details).not.toHaveBeenCalled()
      await expect(submitMcpConsent(form())).rejects.toThrow('REDIRECT:/oauth/consent')
      expect(auth.approve).not.toHaveBeenCalled()
    })
  })
})
