import { expect, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'

test('persists manager and optional recruiter while keeping public job responses private', async ({ page }) => {
  await page.goto('/')
  const profile = await page.request.post('/api/local/profile', {
    headers: { origin: new URL(page.url()).origin }, form: { profile: 'COMPANY' }, maxRedirects: 0,
  })
  expect(profile.status()).toBe(303)
  for (const roles of [['gestor'], ['gestor', 'recrutador']]) {
    const id = randomUUID()
    const created = await page.request.post('/api/jobs', { data: { guid_id: id, titulo: `Papéis fictícios ${id}`, papeis_responsaveis: roles } })
    expect(created.status()).toBe(201)
    expect((await created.json()).data.papeis_responsaveis).toEqual(roles)
    const mine = (await (await page.request.get('/api/jobs/mine')).json()).data.items
    expect(mine.find((item: { guid_id: string }) => item.guid_id === id).papeis_responsaveis).toEqual(roles)
    const detail = (await (await page.request.get(`/api/jobs/${id}`)).json()).data
    expect(detail).not.toHaveProperty('papeis_responsaveis')
    const openCatalog = (await (await page.request.get('/api/jobs?status=open&limit=100')).json()).data.items
    expect(openCatalog.find((item: { guid_id: string }) => item.guid_id === id)).toBeDefined()
    expect(openCatalog.every((item: object) => !('papeis_responsaveis' in item))).toBe(true)
    const closed = await page.request.post(`/api/jobs/${id}/close`, { data: { ciclo: 1 } })
    expect(closed.status()).toBe(200)
    const closedCatalog = (await (await page.request.get('/api/jobs?status=closed&limit=100')).json()).data.items
    expect(closedCatalog.find((item: { guid_id: string }) => item.guid_id === id)).toBeDefined()
    expect(closedCatalog.every((item: object) => !('papeis_responsaveis' in item))).toBe(true)
  }
  const invalid = await page.request.post('/api/jobs', { data: { guid_id: randomUUID(), papeis_responsaveis: ['recrutador'] } })
  expect(invalid.status()).toBe(400)
})
