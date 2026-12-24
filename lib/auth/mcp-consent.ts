export type McpConnector = 'empresas'
type OAuthClient = { name: string; redirectUris: string[]; connector?: McpConnector }
type ConsentConfig = { origin: string; clients: Map<string, OAuthClient> }
const CLIENT_UUID = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i
export const MCP_CONSENT_SCOPES = new Set(['openid', 'offline_access'])

function callbackUrl(value: unknown): URL | null {
  if (typeof value !== 'string') return null
  try {
    const url = new URL(value)
    const loopback = new Set(['localhost', '127.0.0.1', '[::1]'])
    const localHttp = url.protocol === 'http:' && loopback.has(url.hostname) && Boolean(url.port)
    if ((!localHttp && url.protocol !== 'https:') || url.username || url.password || url.hash) return null
    return url
  } catch {
    return null
  }
}

export function getMcpConsentConfig(env = process.env): ConsentConfig | null {
  try {
    const origin = new URL(env.MCP_OAUTH_CONSENT_ORIGIN || '')
    if (origin.protocol !== 'https:' || origin.origin !== env.MCP_OAUTH_CONSENT_ORIGIN) return null
    const parsed: unknown = JSON.parse(env.MCP_OAUTH_CLIENTS || '{}')
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null
    const clients = new Map<string, OAuthClient>()
    const registered = new Set<string>()
    for (const [id, item] of Object.entries(parsed)) {
      if (!CLIENT_UUID.test(id) || typeof item?.name !== 'string' || !item.name.trim()
          || !Array.isArray(item.redirectUris) || !item.redirectUris.length) return null
      // Optional: absent means ClusterJobs Vagas; any other value invalidates the configuration.
      const connector: unknown = item.connector
      if (connector !== undefined && connector !== 'empresas') return null
      const redirectUris: string[] = []
      for (const value of item.redirectUris) {
        const url = callbackUrl(value)
        if (!url || url.href !== value || url.search || registered.has(value)) return null
        registered.add(value)
        redirectUris.push(value)
      }
      clients.set(id, connector ? { name: item.name, redirectUris, connector } : { name: item.name, redirectUris })
    }
    return clients.size ? { origin: origin.origin, clients } : null
  } catch {
    return null
  }
}

export function verifyMcpConsentDetails(
  data: unknown, config: ConsentConfig, authorizationId: string, userId: string,
) {
  if (!data || typeof data !== 'object' || !('authorization_id' in data)
      || data.authorization_id !== authorizationId || !('client' in data)
      || !data.client || typeof data.client !== 'object' || !('id' in data.client)
      || typeof data.client.id !== 'string' || !('user' in data)
      || !data.user || typeof data.user !== 'object' || !('id' in data.user) || data.user.id !== userId
      || !('redirect_uri' in data) || typeof data.redirect_uri !== 'string'
      || !('scope' in data) || typeof data.scope !== 'string') return null
  const client = config.clients.get(data.client.id)
  if (!client?.redirectUris.includes(data.redirect_uri)) return null
  const scopes = data.scope.trim().split(/\s+/).filter(Boolean)
  if (scopes.some(scope => !MCP_CONSENT_SCOPES.has(scope))) return null
  return { client, redirectUri: data.redirect_uri, scopes }
}

export function getMcpCallback(value: unknown, config: ConsentConfig, expectedUri?: string) {
  const url = callbackUrl(value)
  if (!url) return null
  const uri = `${url.origin}${url.pathname}`
  if (expectedUri && uri !== expectedUri) return null
  const candidates = [...config.clients.entries()].filter(([, client]) => client.redirectUris.includes(uri))
  if (candidates.length !== 1) return null
  const parameters = new Set(['code', 'state', 'error', 'error_description', 'error_uri', 'iss'])
  for (const key of url.searchParams.keys()) {
    if (!parameters.has(key) || url.searchParams.getAll(key).length !== 1) return null
  }
  if (Boolean(url.searchParams.get('code')) === Boolean(url.searchParams.get('error'))) return null
  return { url: url.href, clientId: candidates[0][0] }
}
