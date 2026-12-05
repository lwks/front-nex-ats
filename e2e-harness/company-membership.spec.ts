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
  const id = randomUUID()
  const title = `Equipe fictícia ${id}`
  const response = await page.request.post('/api/jobs', { data: {
    guid_id: id, titulo: title,
    descricao: 'Vaga fictícia para verificar a colaboração entre gestores da mesma empresa.',
    gestor_responsavel_sub: 'manager-b',
  } })
  expect(response.status()).toBe(201)
  expect((await response.json()).data).toMatchObject({
    guid_id: id, owner_sub: 'manager-a', empresa_id: 'company-team', gestor_responsavel_sub: 'manager-b',
  })
  return { id, title }
}

test('two managers share a vacancy and change its responsible manager through the UI', async ({ page, browser, baseURL }) => {
  test.setTimeout(150_000)
  await signIn(page, 'manager-a')
  await page.goto('/jobs/create')
  await expect(page.getByLabel('Gestor responsável', { exact: true })).toHaveValue('')
  await expect(page.getByLabel('Gestor responsável', { exact: true }).locator('option:checked')).toHaveText('Eu mesmo')
  await expect(page.getByRole('checkbox', { name: 'Incluir Recrutador' })).toHaveCount(0)
  const { id, title } = await createSharedJob(page)
  const otherContext = await browser.newContext({ baseURL })
  try {
    const otherPage = await otherContext.newPage()
    await signIn(otherPage, 'manager-b')
    await otherPage.getByRole('button').filter({ hasText: title }).click()
    await expect(otherPage.getByText('Gestor responsável · Gestor Bruno Local')).toBeVisible()
    await otherPage.getByLabel('Gestor responsável', { exact: true }).selectOption('manager-a')
    await otherPage.getByRole('button', { name: 'Trocar responsável', exact: true }).click()
    await expect(otherPage.getByRole('status').filter({ hasText: 'Responsável atualizado.' })).toBeVisible()
    const shared = await otherPage.request.get(`/api/jobs/mine/${id}`)
    expect(shared.status()).toBe(200)
    expect((await shared.json()).data).toMatchObject({
      owner_sub: 'manager-a', gestor_responsavel_sub: 'manager-a', permissoes: { excluir: false, editar: true },
    })
    await otherPage.getByRole('link', { name: 'Editar vaga', exact: true }).click()
    await expect(otherPage).toHaveURL(new RegExp(`/empresa/vagas/${id}/editar`))
    await otherPage.getByLabel('Titulo da vaga').fill(`${title} revisada`)
    await otherPage.getByRole('button', { name: 'Salvar alterações', exact: true }).click()
    await expect(otherPage).toHaveURL(/\/empresa\/candidaturas/)
    const updated = (await (await page.request.get(`/api/jobs/mine/${id}`)).json()).data
    expect(updated).toMatchObject({ titulo: `${title} revisada`, owner_sub: 'manager-a', gestor_responsavel_sub: 'manager-a' })
    expect((await otherPage.request.patch(`/api/jobs/${id}/responsavel`, { data: { gestor_responsavel_sub: 'outside-manager' } })).status()).toBe(400)
    const publicJob = (await (await page.request.get(`/api/jobs/${id}`)).json()).data
    for (const field of ['owner_sub', 'empresa_id', 'gestor_responsavel_sub', 'permissoes']) expect(publicJob).not.toHaveProperty(field)
  } finally {
    await otherContext.close()
  }
})

for (const identity of ['recruiter', 'outside-manager']) {
  test(`${identity} cannot read or mutate a shared vacancy`, async ({ page, browser, baseURL }) => {
    test.setTimeout(120_000)
    await signIn(page, 'manager-a')
    const { id, title } = await createSharedJob(page)
    const restrictedContext = await browser.newContext({ baseURL })
    try {
      const restricted = await restrictedContext.newPage()
      await signIn(restricted, identity)
      const api = restricted.request
      expect((await api.get(`/api/jobs/mine/${id}`)).status()).toBe(403)
      expect((await api.put(`/api/jobs/${id}`, { data: { titulo: 'Alteração indevida' } })).status()).toBe(403)
      expect((await api.patch(`/api/jobs/${id}/responsavel`, { data: { gestor_responsavel_sub: identity } })).status()).toBe(403)
      expect((await api.get(`/api/candidates/by-job-guids?guid_vaga=${id}`)).status()).toBe(403)
      expect((await api.post(`/api/jobs/${id}/close`, { data: { ciclo: 1 } })).status()).toBe(403)
      expect((await api.get(`/api/jobs/${id}/notifications?ciclo=1`)).status()).toBe(403)
      if (identity === 'recruiter') {
        expect((await api.get('/api/jobs/mine')).status()).toBe(403)
        expect((await api.post('/api/jobs', { data: { guid_id: randomUUID() } })).status()).toBe(403)
        await expect(restricted.getByRole('alert').filter({ hasText: 'Seu perfil não possui acesso' })).toBeVisible()
        await restricted.goto('/jobs/create')
        await expect(restricted.getByRole('alert').filter({ hasText: 'Seu perfil não possui acesso' })).toBeVisible()
      } else {
        const mine = (await (await api.get('/api/jobs/mine')).json()).data.items
        expect(mine.some((job: { guid_id: string }) => job.guid_id === id)).toBe(false)
        await expect(restricted.getByText(title, { exact: true })).toHaveCount(0)
        await restricted.goto(`/empresa/vagas/${id}/editar`)
        await expect(restricted.getByRole('alert').filter({ hasText: 'Vaga indisponivel para esta empresa.' })).toBeVisible()
        await expect(restricted.getByRole('button', { name: 'Salvar alterações' })).toHaveCount(0)
      }
    } finally {
      await restrictedContext.close()
    }
  })
}

test('legacy company retains its own vacancy and original creation form', async ({ page }) => {
  await signIn(page, 'company')
  const context = (await (await page.request.get('/api/empresa/contexto')).json()).data
  expect(context).toMatchObject({ modo: 'LEGADO', empresa: null, permissoes: { operarVagas: true } })
  const mine = (await (await page.request.get('/api/jobs/mine')).json()).data.items
  expect(mine.some((job: { guid_id: string }) => job.guid_id === '11111111-1111-4111-8111-111111111111')).toBe(true)
  expect(mine.every((job: { empresa_id?: string }) => !job.empresa_id)).toBe(true)
  await page.goto('/jobs/create')
  await expect(page.getByRole('checkbox', { name: 'Incluir Recrutador', exact: true })).toBeVisible()
  await expect(page.getByLabel('Gestor responsável', { exact: true })).toHaveCount(0)
})
