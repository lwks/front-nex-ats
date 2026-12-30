import Link from 'next/link'
import { redirect } from 'next/navigation'
import { authPagePath, validMcpAuthorizationId } from '@/lib/auth/supabase'
import { createSupabaseServerClient, getMcpConsentUser } from '@/lib/auth/supabase-server'
import { getMcpCallback, getMcpConsentConfig, MCP_CONSENT_SCOPES, verifyMcpConsentDetails } from '@/lib/auth/mcp-consent'
import { submitMcpConsent } from './actions'

export const metadata = {
  title: 'Conectar ao ClusterJobs',
  robots: { index: false, follow: false },
  referrer: 'no-referrer' as const,
}

function InvalidConsent() {
  return <main className="mx-auto max-w-lg px-6 py-16">
    <h1 className="text-2xl font-semibold">Conectar ao ClusterJobs</h1>
    <p className="mt-4 text-muted-foreground">Solicitação inválida ou expirada. Reinicie a conexão no aplicativo.</p>
  </main>
}

export default async function McpConsentPage({ searchParams }: {
  searchParams: Promise<{ authorization_id?: string | string[] }>
}) {
  const { authorization_id: authorizationId } = await searchParams
  const config = getMcpConsentConfig()
  if (!config || !validMcpAuthorizationId(authorizationId)) return <InvalidConsent />

  const client = await createSupabaseServerClient()
  if (!client) return <InvalidConsent />
  const user = await getMcpConsentUser(client)
  if (!user) redirect(authPagePath('login', `/oauth/consent?authorization_id=${authorizationId}`))

  const { data, error } = await client.auth.oauth.getAuthorizationDetails(authorizationId)
  if (error || !data) return <InvalidConsent />
  if ('redirect_url' in data) {
    const callback = getMcpCallback(data.redirect_url, config)
    if (!callback) return <InvalidConsent />
    // Supabase returns only a redirect for existing consent. Registered
    // callbacks are exclusive to one approved client in the project.
    const { data: grants, error: grantError } = await client.auth.oauth.listGrants()
    if (!grantError && grants?.some(grant => grant.client.id === callback.clientId
        && grant.scopes.every(scope => MCP_CONSENT_SCOPES.has(scope)))) redirect(callback.url)
    return <InvalidConsent />
  }
  const details = verifyMcpConsentDetails(data, config, authorizationId, user.id)
  if (!details) return <InvalidConsent />

  const empresas = details.client.connector === 'empresas'

  return <main className="mx-auto max-w-lg px-6 py-16">
    <h1 className="text-2xl font-semibold">{empresas ? 'Conectar ClusterJobs Empresas' : 'Conectar ClusterJobs Vagas'}</h1>
    {empresas
      ? <p className="mt-4"><strong>{details.client.name}</strong> solicita acesso para consultar as vagas da sua empresa e os candidatos dessas vagas (somente leitura).</p>
      : <>
        <p className="mt-4"><strong>{details.client.name}</strong> solicita acesso para consultar vagas públicas abertas do ClusterJobs.</p>
        <p className="mt-3 text-muted-foreground">Contas de candidato também podem enviar candidaturas, sempre com confirmação no chat para cada vaga.</p>
      </>}
    {details.scopes.includes('openid') && <p className="mt-3 text-muted-foreground">A conexão confirma sua identidade com o escopo OpenID.</p>}
    {details.scopes.includes('offline_access') && <p className="mt-3 text-muted-foreground">{empresas
      ? 'O aplicativo pode renovar o acesso à consulta depois que você sair desta página.'
      : 'O aplicativo pode renovar o acesso à busca e, em contas de candidato, à candidatura depois que você sair desta página.'}</p>}
    {empresas && <p className="mt-3 text-muted-foreground">
      Veja como os dados são tratados na{' '}
      <Link className="text-primary underline underline-offset-4" href="/mcp/empresas/privacidade">política de privacidade do ClusterJobs Empresas</Link>.
    </p>}
    {!empresas && <p className="mt-3 text-muted-foreground">
      Veja como os dados são tratados na{' '}
      <Link className="text-primary underline underline-offset-4" href="/mcp/privacidade">política de privacidade do ClusterJobs Vagas</Link>.
    </p>}
    <form action={submitMcpConsent} className="mt-8 flex flex-wrap gap-3">
      <input type="hidden" name="authorization_id" value={authorizationId} />
      <button className="rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground" name="decision" value="approve">Permitir</button>
      <button className="rounded-md border px-4 py-2 font-medium" name="decision" value="deny">Negar</button>
    </form>
  </main>
}
