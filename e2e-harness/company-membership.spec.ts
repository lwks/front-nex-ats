import { expect, test, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'

async function signIn(page: Page, identity: string) {
  await page.goto('/?mode=login')
  await page.getByLabel('E-mail').fill(`${identity}@example.com`)
  await page.getByLabel('Senha').fill('correct-password')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page).toHaveURL(/\/empresa\/candidaturas/)
}

async function createSharedJob(page: Page) {
  const id = randomUUID(), title = `Responsáveis ${id}`
  const response = await page.request.post('/api/jobs', { data: { guid_id: id, titulo: title, descricao: 'Vaga fictícia de permissões e atribuições.', gestor_responsavel_sub: 'manager-b', recrutador_responsavel_sub: 'recruiter' } })
  expect(response.status()).toBe(201)
  return { id, title }
}

test('peer consults, Hiring Manager edits assignments, recruiter accesses only assigned vacancies', async ({ page, browser, baseURL }) => {
  test.setTimeout(120_000)
  await signIn(page, 'manager-a')
  const { id, title } = await createSharedJob(page)
  await page.reload()
  await page.getByRole('button').filter({ hasText: title }).click()
  await page.getByText('Informações da vaga', { exact: true }).click()
  await expect(page.getByText('Gestor Bruno Local', { exact: false }).first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Trocar responsável', exact: true })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Editar vaga', exact: true })).toHaveCount(0)
  expect((await page.request.put(`/api/jobs/${id}`, { data: { titulo: 'forged', versao_responsaveis: 0 } })).status()).toBe(403)
  const context = await browser.newContext({ baseURL })
  try {
    const manager = await context.newPage()
    await signIn(manager, 'manager-b')
    await manager.goto(`/empresa/vagas/${id}/editar`)
    await manager.getByLabel('Hiring Manager', { exact: true }).selectOption('manager-a')
    await manager.getByLabel('Recruiter', { exact: true }).selectOption('recruiter')
    await manager.getByRole('button', { name: 'Salvar alterações', exact: true }).click()
    await expect(manager).toHaveURL(/\/empresa\/candidaturas/)
    const changed = (await (await manager.request.get(`/api/jobs/mine/${id}`)).json()).data
    expect(changed.permissoes.editar).toBe(false)
    const history = (await (await manager.request.get(`/api/jobs/${id}/responsaveis/historico`)).json()).data
    expect(history.items[0]).toMatchObject({ autor_sub: 'manager-b', novo: { hiringManager: { sub: 'manager-a' } } })
  } finally { await context.close() }
  const recruiterContext = await browser.newContext({ baseURL })
  try {
    const recruiter = await recruiterContext.newPage(); await signIn(recruiter, 'recruiter')
    const detail = (await (await recruiter.request.get(`/api/jobs/mine/${id}`)).json()).data
    expect(detail.permissoes).toMatchObject({ editar: false, operarPipeline: true, enviarEmail: true })
    expect((await recruiter.request.post(`/api/jobs/${id}/close`, { data: { ciclo: 1 } })).status()).toBe(403)
    expect((await recruiter.request.post('/api/jobs', { data: { guid_id: randomUUID() } })).status()).toBe(403)
    expect((await recruiter.request.get('/api/jobs/mine/11111111-1111-4111-8111-111111111111')).status()).toBe(403)
    await recruiter.goto('/jobs/list'); await recruiter.getByText('ATS', { exact: true }).last().click()
    await expect(recruiter.getByRole('link', { name: 'Pipeline de candidaturas' }).last()).toBeVisible()
  } finally { await recruiterContext.close() }
})

test('legacy company retains its existing creation form', async ({ page }) => {
  await signIn(page, 'company'); await page.goto('/jobs/create')
  await expect(page.getByRole('checkbox', { name: 'Incluir Recrutador', exact: true })).toBeVisible()
})
