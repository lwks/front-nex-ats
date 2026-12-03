import { expect, test, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'

async function signIn(page: Page, profile: 'COMPANY' | 'CANDIDATE') {
  const response = await page.request.post('/api/local/profile', {
    headers: { origin: new URL(page.url()).origin }, form: { profile }, maxRedirects: 0,
  })
  expect(response.status()).toBe(303)
}

async function selectOption(page: Page, id: string, label: string) {
  await page.locator(`#${id}`).click()
  await page.getByRole('option', { name: label, exact: true }).click()
}

async function selectMultiple(page: Page, id: string, label: string) {
  await page.locator(`#${id}`).click()
  await page.locator('label').filter({ has: page.getByText(label, { exact: true }) }).getByRole('checkbox').click()
  await page.keyboard.press('Escape')
}

for (const includeRecruiter of [false, true]) {
  test(`browser creates a vacancy with manager and recruiter participation ${includeRecruiter}`, async ({ page }) => {
    test.setTimeout(120_000)
    await page.goto('/')
    await signIn(page, 'COMPANY')
    await page.goto('/jobs/create')
    await expect(page.getByText('Gestor · obrigatório', { exact: true })).toBeVisible()
    const recruiter = page.getByRole('checkbox', { name: 'Incluir Recrutador', exact: true })
    await expect(recruiter).not.toBeChecked()
    if (includeRecruiter) await recruiter.check()
    const title = `Vaga de participação ${randomUUID()}`
    await page.getByLabel('Titulo da vaga').fill(title)
    await page.getByLabel('Descricao').fill('Vaga fictícia para validar a participação dos responsáveis na abertura.')
    await selectMultiple(page, 'area', 'Tecnologia da Informação')
    await selectMultiple(page, 'time', 'DevOps')
    await selectMultiple(page, 'senioridade', 'Senior')
    await selectMultiple(page, 'setor', 'Desenvolvimento de Software')
    await page.getByLabel('Cidade').fill('São Paulo')
    await page.getByLabel('Estado').fill('SP')
    await selectOption(page, 'modelo_trabalho', 'Remoto')
    await selectOption(page, 'formato_contratacao', 'Integral')
    await selectOption(page, 'experiencia', '3-5 anos')
    await selectMultiple(page, 'beneficios', 'Vale refeicao')
    await selectMultiple(page, 'hardSkills', 'JavaScript')
    await selectMultiple(page, 'softSkills', 'Colaboracao')
    await page.getByLabel('Valor inicial (R$)').fill('8000')
    await page.getByLabel('Valor final (R$)').fill('12000')
    const creation = page.waitForResponse(response => response.url().endsWith('/api/jobs') && response.request().method() === 'POST')
    await page.getByRole('button', { name: 'Criar vaga', exact: true }).click()
    const response = await creation
    expect(response.status()).toBe(201)
    const roles = includeRecruiter ? ['gestor', 'recrutador'] : ['gestor']
    expect(response.request().postDataJSON().papeis_responsaveis).toEqual(roles)
    const job = (await response.json()).data
    expect(job.papeis_responsaveis).toEqual(roles)
    await expect(page).toHaveURL(/\/empresa\/candidaturas/)
    await page.reload()
    const mine = (await (await page.request.get('/api/jobs/mine')).json()).data.items
    expect(mine.find((item: { guid_id: string }) => item.guid_id === job.guid_id).papeis_responsaveis).toEqual(roles)
    const detail = (await (await page.request.get(`/api/jobs/${job.guid_id}`)).json()).data
    expect(detail).not.toHaveProperty('papeis_responsaveis')
  })
}

test('browser opens top details and advances the real local candidature with persisted board state', async ({ page }) => {
  test.setTimeout(120_000)
  await page.goto('/')
  await signIn(page, 'COMPANY')
  const jobId = randomUUID()
  const title = `Vaga de avanço integrado ${jobId}`
  expect((await page.request.post('/api/jobs', { data: { guid_id: jobId, titulo: title } })).status()).toBe(201)
  await signIn(page, 'CANDIDATE')
  const current = (await (await page.request.get('/api/candidates/me/profile')).json()).data
  const arrays = new Set(['beneficiosAtuais', 'timeAtual', 'industriaInteresse', 'hardSkillsProfissionais', 'softSkillsProfissionais', 'tipoContratacao', 'modeloTrabalho', 'setor', 'time', 'senioridadePreferencia', 'areaPreferencia', 'hardSkills', 'softSkills'])
  const fields = ['nome', 'documento', 'dataNascimento', 'localResidencia', 'endereco', 'cidade', 'estado', 'contatoCel', 'contato', 'empresaAtual', 'senioridade', 'beneficiosAtuais', 'experiencia', 'salarioAtual', 'setorAtual', 'timeAtual', 'industriaInteresse', 'hardSkillsProfissionais', 'softSkillsProfissionais', 'tipoContratacao', 'modeloTrabalho', 'setor', 'time', 'senioridadePreferencia', 'areaPreferencia', 'hardSkills', 'softSkills', 'viagemTrabalho', 'sobreVoce']
  const profile = Object.fromEntries(fields.map(field => [field, arrays.has(field) ? ['3'] : 'Pessoa Avanço Integrado']))
  const created = await page.request.post('/api/candidates/applications', { data: {
    guid_vaga: jobId, mode: 'UPDATE_PROFILE', ...(current ? { profileVersion: current.version } : {}), profile,
    application: { mensagemEmpresa: 'Teste integrado de avanço', pretensaoSalarial: '12000', compartilhamentoAccepted: true, lgpdAccepted: true, cvAction: 'REMOVE' },
  } })
  expect(created.status()).toBe(201)
  const candidateId = (await created.json()).data.guid_id as string
  await signIn(page, 'COMPANY')
  await page.goto('/empresa/candidaturas')
  await page.getByPlaceholder('Buscar por vaga, descricao, local ou skills...').fill(title)
  await page.getByRole('button').filter({ hasText: title }).click()
  await page.getByTestId(`candidate-card-${candidateId}`).click()
  let modal = page.getByRole('dialog', { name: 'Informações do candidato' })
  const details = modal.getByRole('link', { name: 'Ver mais detalhes', exact: true })
  await expect(details).toBeInViewport()
  await details.click()
  await expect(page).toHaveURL(new RegExp(`/empresa/candidaturas/${candidateId}$`))
  await expect(page.getByText('Dados enviados por Pessoa Avanço Integrado nesta candidatura. Edições futuras do perfil não alteram este histórico.', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Voltar ao pipeline', exact: true }).click()
  await page.getByPlaceholder('Buscar por vaga, descricao, local ou skills...').fill(title)
  await page.getByRole('button').filter({ hasText: title }).click()
  await page.getByTestId(`candidate-card-${candidateId}`).click()
  modal = page.getByRole('dialog', { name: 'Informações do candidato' })
  const movement = page.waitForResponse(response => response.url().endsWith(`/api/candidates/${candidateId}`) && response.request().method() === 'PUT')
  await modal.getByRole('button', { name: 'Avançar para Entrevista RH', exact: true }).click()
  const moved = await movement
  expect(moved.status()).toBe(200)
  expect(moved.request().postDataJSON()).toEqual({ status: 'entrevista-rh', status_origem: 'novo' })
  await expect(modal.getByText('Etapa atual · Entrevista RH', { exact: true })).toBeVisible()
  await modal.getByRole('button', { name: 'Fechar', exact: true }).click()
  await expect(page.getByTestId('status-column-entrevista-rh').getByTestId(`candidate-card-${candidateId}`)).toBeVisible()
  await page.reload()
  await page.getByPlaceholder('Buscar por vaga, descricao, local ou skills...').fill(title)
  await page.getByRole('button').filter({ hasText: title }).click()
  await expect(page.getByTestId('status-column-entrevista-rh').getByTestId(`candidate-card-${candidateId}`)).toBeVisible()
  const candidates = (await (await page.request.get(`/api/candidates/by-job-guids?guid_vaga=${jobId}`)).json()).data.items
  expect(candidates.find((item: { guid_id: string }) => item.guid_id === candidateId).status).toBe('entrevista-rh')
})
