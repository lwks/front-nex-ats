import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'

async function submitLogin(page: Page, account: 'candidate' | 'company') {
  await page.waitForLoadState('networkidle')
  const email = page.getByLabel('E-mail')
  const address = `${account}@example.com`
  await email.fill(address)
  await page.getByLabel('Senha').fill('correct-password')
  await expect(email).toHaveValue(address)
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
}

test('preserva o retorno do login e abre o detalhe privado no celular', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/bi/candidatos')
  await expect(page).toHaveURL(/[?&]next=%2Fbi%2Fcandidatos/i)
  await submitLogin(page, 'candidate')

  await expect(page).toHaveURL(/\/bi\/candidatos$/)
  await expect(page.getByRole('heading', { name: 'Busca de candidatos' })).toBeVisible()
  await expect(page.getByText('Mariana BI', { exact: true })).toBeVisible()
  const search = page.getByRole('searchbox', { name: 'Buscar candidatos' })
  const emptySearch = page.waitForResponse(response => response.url().includes('/api/bi/candidates?')
    && new URL(response.url()).searchParams.get('text') === 'outra')
  await search.fill('outra')
  expect((await emptySearch).status()).toBe(200)
  await expect(page.getByText('Mariana BI', { exact: true })).toHaveCount(0)
  await search.fill('Mariana')
  await page.getByText('Competências técnicas', { exact: true }).click()
  await page.getByRole('checkbox', { name: 'SQL', exact: true }).check()
  const multiSkill = page.waitForResponse(response => {
    const url = new URL(response.url())
    return url.pathname === '/api/bi/candidates' && url.searchParams.getAll('hardSkill').length === 2
  })
  await page.getByRole('checkbox', { name: 'DynamoDB', exact: true }).check()
  expect((await multiSkill).status()).toBe(200)
  await page.getByRole('button', { name: 'Expandir perfil' }).click()
  const detail = page.getByRole('dialog', { name: 'Mariana BI' })
  await expect(detail).toBeVisible()
  await expect(detail.getByText('Documento fictício', { exact: true })).toBeVisible()
  await expect(detail.getByText('<strong>Perfil fictício</strong>', { exact: true })).toBeVisible()
  await expect(detail.getByText('cv-ficticio.pdf', { exact: true })).toBeVisible()
  await expect(detail.getByRole('link', { name: /currículo|baixar/i })).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(detail).toBeHidden()
})

test('exporta o CSV com os filtros do dashboard', async ({ page }) => {
  await page.goto('/bi')
  await expect(page).toHaveURL(/[?&]next=%2Fbi(?:&|$)/i)
  await submitLogin(page, 'candidate')
  await expect(page.getByRole('heading', { name: 'Dashboard de BI' })).toBeVisible()
  await page.getByRole('combobox', { name: 'Vaga', exact: true }).selectOption('bi-job')
  await page.getByRole('combobox', { name: 'Etapa', exact: true }).selectOption('contratado')
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Exportar CSV' }).click(),
  ])
  expect(download.suggestedFilename()).toBe('clusterjobs-bi.csv')
  expect(await readFile(await download.path(), 'utf8')).toContain('vaga,bi-job\r\netapa,contratado')
})

test('nega acesso à página e ao proxy para uma empresa fora da lista', async ({ page }) => {
  const anonymous = await page.request.get('/api/bi/report')
  expect(anonymous.status()).toBe(401)
  expect(anonymous.headers()['cache-control']).toContain('no-store')
  await page.goto('/bi')
  await submitLogin(page, 'company')
  await expect(page.getByText('Acesso ao BI não permitido', { exact: true })).toBeVisible()
  const denied = await page.request.get('/api/bi/candidates')
  expect(denied.status()).toBe(403)
  expect(denied.headers()['cache-control']).toContain('no-store')
})
