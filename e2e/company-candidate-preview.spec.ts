import { expect, test, type Page } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.route('**/api/empresa/contexto', route => route.fulfill({ json: { data: {
    modo: 'LEGADO', empresa: null, papel: null, permissoes: { operarVagas: true }, gestores: [],
  } } }))
})

test('previews PDF, explains Word and navigates only the selected vacancy in board order', async ({ page }) => {
  const job = 'synthetic-preview-job'
  const candidates = [
    { id: 'word', nome: 'Candidato Word', status: 'entrevista-rh', cv: { filename: 'cv.docx' } },
    { id: 'pdf', nome: 'Candidato PDF', status: 'novo', cv: { filename: 'cv.pdf' } },
    { id: 'none', nome: 'Candidato Final', status: 'proposta' },
  ].map(candidate => ({ ...candidate, guid_id: candidate.id, guid_vaga: job }))
  await page.route('**/jobs**', route => route.fulfill({ json: [{ guid_id: job, owner_sub: 'company', titulo: 'Vaga de teste CV' }, { guid_id: 'other-job', owner_sub: 'company', titulo: 'Outra vaga' }] }))
  await page.route('**/api/candidates/by-job-guids?*', route => route.fulfill({ json: route.request().url().includes('other-job') && !route.request().url().includes(job) ? [] : candidates }))
  await page.goto('/?mode=login')
  await page.waitForLoadState('networkidle')
  await page.getByLabel('E-mail').fill('company@example.com')
  await page.getByLabel('Senha').fill('correct-password')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page).toHaveURL(/empresa\/candidaturas/)
  await page.getByRole('button').filter({ hasText: 'Vaga de teste CV' }).click()
  await page.getByTestId('candidate-card-pdf').click()
  const modal = page.getByRole('dialog')
  await expect(modal.getByRole('heading', { name: 'Candidato PDF', exact: true })).toBeVisible()
  await expect(modal.getByText('Skills', { exact: true })).toHaveCount(0)
  await expect(page.getByText('Sem skills', { exact: true })).toHaveCount(0)
  await expect(modal.getByRole('link', { name: 'Ver mais detalhes' })).toBeInViewport()
  const preview = modal.getByRole('link', { name: 'Visualizar CV' })
  await expect(preview).toHaveAttribute('target', '_blank')
  await expect(preview).toHaveAttribute('href', /pdf\/cv-download\?view=inline$/)
  await page.context().route('**/api/candidates/pdf/cv-download?view=inline', route => route.fulfill({ contentType: 'text/html', body: '<h1>PDF de teste</h1>' }))
  const popupPromise = page.waitForEvent('popup')
  await preview.click()
  const popup = await popupPromise
  await expect(popup.getByRole('heading', { name: 'PDF de teste' })).toBeVisible()
  await popup.close()
  await modal.getByRole('button', { name: 'Próximo candidato' }).click()
  await expect(modal.getByRole('heading', { name: 'Candidato Word', exact: true })).toBeVisible()
  await expect(modal.getByText(/Este currículo está em formato Word/)).toBeVisible()
  await expect(modal.getByRole('link', { name: 'Visualizar CV' })).toHaveCount(0)
  await expect(modal.getByRole('button', { name: 'Baixar CV' })).toBeVisible()
  await page.route('**/api/candidates/word/cv-download', route => route.fulfill({ status: 403, json: {} }))
  await modal.getByRole('button', { name: 'Baixar CV' }).click()
  await expect(modal.getByRole('alert')).toContainText('vagas da sua empresa')
  await modal.getByRole('button', { name: 'Próximo candidato' }).click()
  await expect(modal.getByRole('heading', { name: 'Candidato Final', exact: true })).toBeVisible()
  await expect(modal.getByRole('button', { name: 'Próximo candidato' })).toBeDisabled()
  await expect(modal.getByRole('button', { name: 'Baixar CV' })).toHaveCount(0)
  await expect(modal.getByRole('link', { name: 'Ver mais detalhes' })).toBeVisible()
  await modal.getByRole('button', { name: 'Fechar' }).click()
  await page.getByRole('button').filter({ hasText: 'Outra vaga', }).click()
  await expect(page.getByTestId('candidate-card-pdf')).toHaveCount(0)
})

const jobId = 'synthetic-progress-job'
async function openCandidate(page: Page, options: { stage?: string; closed?: boolean; readOnly?: boolean } = {}) {
  let stage = options.stage ?? 'novo'
  await page.route('**/api/jobs/mine', route => route.fulfill({ json: { data: { items: [{ guid_id: jobId, titulo: 'Vaga de avanço', owner_sub: 'company', status: options.closed ? 'Encerrada' : 'Aberto' }] } } }))
  await page.route('**/api/candidates/by-job-guids?*', route => route.fulfill({ json: { data: { items: [{ id: 'progress-person', guid_id: 'progress-person', nome: 'Pessoa Avanço', guid_vaga: jobId, status: stage, somenteLeitura: options.readOnly }] } } }))
  await page.route('**/api/candidates/progress-person', async route => {
    const body = route.request().postDataJSON()
    expect(body.status_origem).toBe(stage)
    stage = body.status
    await route.fulfill({ json: { data: { id: 'progress-person', status: stage } } })
  })
  await page.goto('/?mode=login')
  await page.waitForLoadState('networkidle')
  await page.getByLabel('E-mail').fill('company@example.com')
  await page.getByLabel('Senha').fill('correct-password')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page).toHaveURL(/empresa\/candidaturas/)
  if (options.closed) await page.getByRole('button', { name: 'Encerradas', exact: true }).click()
  await page.getByRole('button').filter({ hasText: 'Vaga de avanço' }).click()
  await page.getByTestId('candidate-card-progress-person').click()
  return page.getByRole('dialog', { name: 'Informações do candidato' })
}

test('advances through hiring, updates board and retains persisted stage after reload', async ({ page }) => {
  const modal = await openCandidate(page)
  for (const destination of ['Entrevista RH', 'Entrevista Tecnica', 'Proposta', 'Contratado']) {
    await modal.getByRole('button', { name: `Avançar para ${destination}`, exact: true }).click()
    await expect(modal.getByText(`Etapa atual · ${destination}`, { exact: true })).toBeVisible()
  }
  await expect(modal.getByRole('button', { name: /^Avançar para/ })).toHaveCount(0)
  await modal.getByRole('button', { name: 'Fechar', exact: true }).click()
  await expect(page.getByTestId('status-column-contratado').getByTestId('candidate-card-progress-person')).toBeVisible()
  await page.reload()
  await page.getByRole('button').filter({ hasText: 'Vaga de avanço' }).click()
  await expect(page.getByTestId('status-column-contratado').getByTestId('candidate-card-progress-person')).toBeVisible()
})

test('keeps the stage on failure, prevents duplicate sends and requires reload after conflict', async ({ page }) => {
  const modal = await openCandidate(page)
  let calls = 0
  let finish: (() => void) | undefined
  await page.route('**/api/candidates/progress-person', async route => {
    calls++
    await new Promise<void>(resolve => { finish = resolve })
    await route.fulfill({ status: 500, json: { message: 'Falha de teste' } })
  })
  await modal.getByRole('button', { name: 'Avançar para Entrevista RH', exact: true }).click()
  await expect(modal.getByRole('button', { name: 'Avançando...' })).toBeDisabled()
  await expect.poll(() => calls).toBe(1)
  finish!()
  await expect(modal.getByRole('alert')).toBeVisible()
  await expect(modal.getByText('Etapa atual · Novos', { exact: true })).toBeVisible()
  await page.route('**/api/candidates/progress-person', route => route.fulfill({ status: 409, json: {} }))
  await modal.getByRole('button', { name: 'Avançar para Entrevista RH', exact: true }).click()
  await expect(modal.getByRole('alert')).toContainText('Recarregue')
  await expect(modal.getByRole('button', { name: 'Avançar para Entrevista RH', exact: true })).toBeDisabled()
  await page.route('**/api/candidates/progress-person', async route => {
    const body = route.request().postDataJSON()
    await route.fulfill({ json: { data: { id: 'progress-person', anotacoes: body.anotacoes } } })
  })
  await modal.getByRole('textbox').fill('Observação após conflito')
  await modal.getByRole('button', { name: 'Salvar anotacao', exact: true }).click()
  await expect(modal.getByText('Anotacao salva com sucesso.', { exact: true })).toBeVisible()
  await expect(modal.getByRole('alert')).toContainText('Recarregue')
  await expect(modal.getByRole('button', { name: 'Avançar para Entrevista RH', exact: true })).toBeDisabled()

})

for (const state of [{ stage: 'contratado' }, { stage: 'rejeitado' }, { readOnly: true }, { closed: true }]) {
  test(`blocks modal progression for ${JSON.stringify(state)}`, async ({ page }) => {
    const modal = await openCandidate(page, state)
    await expect(modal.getByRole('button', { name: /^Avançar para/ })).toHaveCount(0)
    await expect(modal.getByRole('link', { name: 'Ver mais detalhes' })).toBeInViewport()
  })
}
