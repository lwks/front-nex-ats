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
  // This scenario spans several pages and browser contexts and takes ~1.6–1.8 min
  // on the harness with `next dev`; cold compilation used to exceed 120 s.
  test.setTimeout(240_000)
  await signIn(page, 'manager-a')
  const { id, title } = await createSharedJob(page)
  await page.reload()
  await page.getByRole('button').filter({ hasText: title }).click()
  // The responsible names also appear as hidden <option>s in the pipeline filters,
  // so assert on the vacancy information panel instead of the first text match.
  const information = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Informações da vaga', exact: true }) })
  await expect(information.locator('p').filter({ hasText: /^Hiring Manager:/ }).first()).toHaveText('Hiring Manager: Gestor Bruno Local')
  await expect(information.locator('p').filter({ hasText: /^Recruiter:/ }).first()).toHaveText('Recruiter: Recrutador Local')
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
    expect(detail.permissoes).toMatchObject({ editar: true, operarPipeline: true, enviarEmail: true })
    await recruiter.goto(`/empresa/vagas/${id}/editar`)
    await expect(recruiter.getByLabel('Recruiter', { exact: true })).toHaveValue('recruiter')
    expect((await recruiter.request.post(`/api/jobs/${id}/close`, { data: { ciclo: 1 } })).status()).toBe(200)
    expect((await recruiter.request.post(`/api/jobs/${id}/reopen`, { data: { ciclo: 1 } })).status()).toBe(200)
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

test('Recruiter saves self replacement once and leaves private editing data', async ({ page, browser, baseURL }) => {
  test.setTimeout(120_000)
  await signIn(page, 'manager-a')
  const { id, title } = await createSharedJob(page)
  const context = await browser.newContext({ baseURL })
  try {
    const recruiter = await context.newPage()
    await signIn(recruiter, 'recruiter')
    await recruiter.goto(`/empresa/vagas/${id}/editar`)
    await recruiter.getByLabel('Recruiter', { exact: true }).selectOption('recruiter-b')
    let writes = 0
    recruiter.on('request', request => { if (request.method() === 'PUT' && request.url().endsWith(`/api/jobs/${id}`)) writes++ })
    await recruiter.getByRole('button', { name: 'Salvar alterações', exact: true }).click()
    await expect(recruiter).toHaveURL(/\/empresa\/candidaturas/)
    await expect(recruiter.getByLabel('Recruiter', { exact: true })).toHaveCount(0)
    await expect(recruiter.getByRole('button').filter({ hasText: title })).toHaveCount(0)
    expect(writes).toBe(1)
    expect((await recruiter.request.get(`/api/jobs/mine/${id}`)).status()).toBe(403)
    await page.reload()
    await page.getByRole('button').filter({ hasText: title }).click()
    const information = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Informações da vaga', exact: true }) })
    await expect(information.locator('p').filter({ hasText: /^Recruiter:/ }).first()).toHaveText('Recruiter: Recrutadora Beatriz Local')
    const other = await createSharedJob(page)
    await page.reload()
    await page.getByRole('button').filter({ hasText: other.title }).click()
    await expect(information.locator('p').filter({ hasText: /^Recruiter:/ }).first()).toHaveText('Recruiter: Recrutador Local')
    await page.getByRole('button').filter({ hasText: title }).click()
    await expect(information.locator('p').filter({ hasText: /^Recruiter:/ }).first()).toHaveText('Recruiter: Recrutadora Beatriz Local')
  } finally { await context.close() }
})

test('PATCH self replacement confirms commit and subsequent pipeline excludes the lost vacancy', async ({ page, browser, baseURL }) => {
  await signIn(page, 'manager-a')
  const { id, title } = await createSharedJob(page)
  const context = await browser.newContext({ baseURL })
  try {
    const recruiter = await context.newPage()
    await signIn(recruiter, 'recruiter')
    const result = await recruiter.request.patch(`/api/jobs/${id}/responsavel`, { data: {
      recrutador_responsavel_sub: 'recruiter-b', versao_responsaveis: 0,
    } })
    expect(result.status()).toBe(200)
    expect((await result.json()).data).toEqual({ saved: true, accessLost: true })
    await recruiter.reload()
    await expect(recruiter.getByRole('button').filter({ hasText: title })).toHaveCount(0)
    expect((await recruiter.request.get(`/api/jobs/${id}/responsaveis/historico`)).status()).toBe(403)
    const history = (await (await page.request.get(`/api/jobs/${id}/responsaveis/historico`)).json()).data.items
    expect(history).toHaveLength(1)
    expect(history[0].novo.recruiter.sub).toBe('recruiter-b')
  } finally { await context.close() }
})
