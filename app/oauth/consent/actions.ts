'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { createSupabaseServerClient, getMcpConsentUser } from '@/lib/auth/supabase-server'
import { authPagePath, validMcpAuthorizationId } from '@/lib/auth/supabase'
import { getMcpCallback, getMcpConsentConfig, verifyMcpConsentDetails } from '@/lib/auth/mcp-consent'

export async function submitMcpConsent(formData: FormData) {
  const config = getMcpConsentConfig()
  const origin = (await headers()).get('origin')
  const authorizationId = formData.get('authorization_id')
  const decision = formData.get('decision')
  if (!config || origin !== config.origin || !validMcpAuthorizationId(authorizationId)
      || formData.getAll('authorization_id').length !== 1 || formData.getAll('decision').length !== 1
      || (decision !== 'approve' && decision !== 'deny')) redirect('/oauth/consent')

  const client = await createSupabaseServerClient()
  if (!client) redirect('/oauth/consent')
  const user = await getMcpConsentUser(client)
  if (!user) redirect(authPagePath('login', `/oauth/consent?authorization_id=${authorizationId}`))

  const { data, error } = await client.auth.oauth.getAuthorizationDetails(authorizationId)
  const details = !error && verifyMcpConsentDetails(data, config, authorizationId, user.id)
  if (!details) redirect('/oauth/consent')

  const result = decision === 'approve'
    ? await client.auth.oauth.approveAuthorization(authorizationId, { skipBrowserRedirect: true })
    : await client.auth.oauth.denyAuthorization(authorizationId, { skipBrowserRedirect: true })
  const callback = !result.error && getMcpCallback(result.data?.redirect_url, config, details.redirectUri)
  redirect(callback ? callback.url : '/oauth/consent')
}
