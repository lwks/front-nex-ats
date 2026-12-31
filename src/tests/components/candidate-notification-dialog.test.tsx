import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { CandidateNotificationQuotaNotice, CandidateNotificationSummary, getNotificationSummary, sendNotificationBatches } from '@/components/candidate-notification-dialog'
import type { NotificationRecipient, NotificationResult } from '@/services/candidate-notification-service'

const QUOTA = 'Limite diário de e-mails atingido. Tente novamente amanhã.'
const people = (count: number, withoutEmail: number[] = []): NotificationRecipient[] =>
  Array.from({ length: count }, (_, index) => ({ id: `c${index + 1}`, name: `Pessoa ${index + 1}`, hasEmail: !withoutEmail.includes(index + 1) }))
const accepted: NotificationResult = { status: 'accepted', message: 'Aceito pelo serviço de e-mail.' }
const quota: NotificationResult = { status: 'failed', message: QUOTA, quotaExceeded: true }

describe('candidate notification batches', () => {
  it('sends every group when there is no quota refusal (success, skipped and failed preserved)', async () => {
    const failed: NotificationResult = { status: 'failed', message: 'Recusado' }
    const send = vi.fn(async (recipient: NotificationRecipient) => recipient.id === 'c2' ? failed : accepted)
    const onBatch = vi.fn()
    const outcome = await sendNotificationBatches(people(5, [4]), send, onBatch)
    expect(outcome.quota).toBeUndefined()
    expect(outcome.results.map(result => result.status)).toEqual(['accepted', 'failed', 'accepted', 'skipped', 'accepted'])
    expect(send).toHaveBeenCalledTimes(4)
    expect(onBatch).toHaveBeenCalledTimes(2)
  })

  it('stops after the first 429 and counts refused plus never dispatched candidates as left without notice', async () => {
    // Group 1: c1..c3 accepted. Group 2: c4 accepted, c5 refused (429), c6 refused. Group 3 (c7..c9) never dispatched; c8 has no e-mail.
    const send = vi.fn(async (recipient: NotificationRecipient) => ['c5', 'c6'].includes(recipient.id) ? quota : accepted)
    const outcome = await sendNotificationBatches(people(9, [8]), send)
    expect(send.mock.calls.map(([recipient]) => recipient.id)).toEqual(['c1', 'c2', 'c3', 'c4', 'c5', 'c6'])
    expect(outcome.results).toHaveLength(6)
    expect(outcome.results.find(result => result.id === 'c4')?.status).toBe('accepted')
    expect(outcome.quota).toEqual({ message: QUOTA, unsent: 4 })
  })

  it('does not count candidates without e-mail in the refused group as left out by the quota', async () => {
    const send = vi.fn(async () => quota)
    const outcome = await sendNotificationBatches(people(4, [2]), send)
    expect(send).toHaveBeenCalledTimes(2)
    expect(outcome.results.find(result => result.id === 'c2')?.status).toBe('skipped')
    expect(outcome.quota).toEqual({ message: QUOTA, unsent: 3 })
  })
})

describe('CandidateNotificationQuotaNotice', () => {
  it('shows the quota message and how many candidates were left without notice', () => {
    const html = renderToStaticMarkup(<CandidateNotificationQuotaNotice quota={{ message: QUOTA, unsent: 4 }} />)
    expect(html).toContain('role="alert"')
    expect(html).toContain(QUOTA)
    expect(html).toContain('4 candidatos ficaram sem aviso.')
  })

  it('uses the singular for one candidate', () => {
    expect(renderToStaticMarkup(<CandidateNotificationQuotaNotice quota={{ message: QUOTA, unsent: 1 }} />)).toContain('1 candidato ficou sem aviso.')
  })
})

describe('CandidateNotificationSummary', () => {
  const unavailable: NotificationResult = { status: 'failed', message: 'Serviço de e-mail indisponível.' }
  const outcome = (id: string, result: NotificationResult) => ({ id, name: `Pessoa ${id}`, hasEmail: true, ...result })

  it('shows only the quota notice when every failure was a quota refusal', () => {
    const results = [outcome('1', quota), outcome('2', quota)]
    const summary = getNotificationSummary(results, { message: QUOTA, unsent: 2 })
    expect(summary.feedbackResults).toBeNull()
    expect(summary.warning).toBe(true)
    const html = renderToStaticMarkup(<CandidateNotificationSummary results={results} quota={{ message: QUOTA, unsent: 2 }} />)
    expect(html).toContain('Envio interrompido')
    expect(html).toContain('2 candidatos ficaram sem aviso.')
    expect(html).not.toContain('Não foi possível enviar')
    expect(html).not.toContain('não enviada')
  })

  it('counts only the non-quota failure in the generic feedback and keeps the quota notice', () => {
    const results = [outcome('1', accepted), outcome('2', unavailable), outcome('3', quota)]
    const summary = getNotificationSummary(results, { message: QUOTA, unsent: 1 })
    expect(summary.feedbackResults?.map(result => result.id)).toEqual(['1', '2'])
    const html = renderToStaticMarkup(<CandidateNotificationSummary results={results} quota={{ message: QUOTA, unsent: 1 }} />)
    expect(html).toContain('1 mensagem encaminhada para envio. 1 mensagem não enviada.')
    expect(html).not.toContain('Pessoa 3')
    expect(html).toContain('Envio interrompido')
    expect(html).toContain('1 candidato ficou sem aviso.')
  })

  it('keeps the generic feedback unchanged when there is no quota refusal', () => {
    const results = [outcome('1', unavailable)]
    const summary = getNotificationSummary(results, null)
    expect(summary).toMatchObject({ feedbackResults: results, quota: null, warning: true })
    const html = renderToStaticMarkup(<CandidateNotificationSummary results={results} quota={null} />)
    expect(html).toContain('Não foi possível enviar o e-mail')
    expect(html).not.toContain('Envio interrompido')
  })
})
