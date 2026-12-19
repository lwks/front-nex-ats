import { expect, test } from '@playwright/test'

test('integra a interface BI com a API Express e o armazenamento fictício', async ({ page }) => {
  test.setTimeout(120_000)

  await page.goto('/')
  await page.getByRole('button', { name: 'Entrar como candidato' }).click()
  await expect(page).toHaveURL(/\/jobs\/list/)
  expect((await page.request.get('/api/bi/candidates')).status()).toBe(403)
  await expect(page.getByRole('link', { name: 'BI', exact: true })).toHaveCount(0)

  await page.getByRole('button', { name: 'Entrar como empresa' }).click()
  await expect(page).toHaveURL(/\/empresa\/candidaturas/)
  await page.getByRole('link', { name: 'BI', exact: true }).click()
  await expect(page).toHaveURL(/\/bi$/)
  await expect(page.getByRole('heading', { name: 'Dashboard de BI' })).toBeVisible()
  const report = await page.request.get('/api/bi/report')
  expect(report.status()).toBe(200)
  expect(report.headers()['cache-control']).toContain('no-store')
  expect((await report.json()).data).toMatchObject({
    platform: { auth: { available: false } },
  })
  await page.getByRole('link', { name: 'Candidatos', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Busca de candidatos' })).toBeVisible()
  await expect(page.getByText('Helena BI Local', { exact: true })).toBeVisible()
  await page.getByText('Competências técnicas', { exact: true }).click()
  const filtered = page.waitForResponse(response => {
    const url = new URL(response.url())
    return url.pathname === '/api/bi/candidates'
      && url.searchParams.getAll('hardSkill').includes('SQL de demonstração')
  })
  await page.getByRole('checkbox', { name: 'SQL de demonstração', exact: true }).check()
  expect((await filtered).status()).toBe(200)
  await page.getByRole('article').filter({ hasText: 'Helena BI Local' }).getByRole('button', { name: 'Expandir perfil' }).click()
  const detail = page.getByRole('dialog', { name: 'Helena BI Local' })
  await expect(detail).toBeVisible()
  await expect(detail.getByText('Documento de demonstração BI', { exact: true })).toBeVisible()
  await expect(detail.getByText('curriculo-bi-ficticio.pdf', { exact: true })).toBeVisible()
  await expect(detail.getByRole('link', { name: /currículo|baixar/i })).toHaveCount(0)
  const csv = await page.request.get('/api/bi/export.csv')
  expect(csv.status()).toBe(200)
  expect(csv.headers()['content-type']).toContain('text/csv')
})
