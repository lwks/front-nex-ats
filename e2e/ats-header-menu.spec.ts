import { expect, test } from '@playwright/test'

for (const viewport of [{ width: 320, height: 740 }, { width: 390, height: 844 }, { width: 1280, height: 900 }]) {
  test(`ATS links remain clickable over the job-board hero at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await page.route('**/api/empresa/contexto', route => route.fulfill({ json: { data: {
      modo: 'LEGADO', empresa: null, papel: null, permissoes: { operarVagas: true }, gestores: [],
    } } }))
    await page.route('**/api/jobs/mine', route => route.fulfill({ json: { data: { items: [] } } }))
    await page.goto('/?mode=login')
    await page.waitForLoadState('networkidle')
    await page.getByLabel('E-mail').fill('company@example.com')
    await page.getByLabel('Senha').fill('correct-password')
    await page.getByRole('button', { name: 'Entrar', exact: true }).click()
    await expect(page).toHaveURL(/\/empresa\/candidaturas/)
    for (const destination of [
      { label: 'Pipeline de candidaturas', path: '/empresa/candidaturas' },
      { label: 'Relatórios', path: '/empresa/relatorio' },
    ]) {
      await page.goto('/jobs/list')
      await page.locator('header summary:visible').filter({ hasText: 'ATS' }).click()
      const menu = page.getByRole('navigation', { name: 'Menu ATS', exact: true })
      const bounds = await menu.boundingBox()
      expect(bounds).not.toBeNull()
      expect(bounds!.x).toBeGreaterThanOrEqual(0)
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(viewport.width)
      const link = menu.getByRole('link', { name: new RegExp(destination.label) })
      await expect(link).toBeVisible()
      // A normal click verifies hit-testing against the hero; never force the click.
      await link.click()
      await expect(page).toHaveURL(new RegExp(`${destination.path}$`))
    }
  })
}

test('shows Banco de Talentos in the company sidebar regardless of BI access', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.route('**/api/empresa/contexto', route => route.fulfill({ json: { data: {
    modo: 'LEGADO', empresa: null, papel: null, permissoes: { operarVagas: true }, gestores: [],
  } } }))
  await page.route('**/api/jobs/mine', route => route.fulfill({ json: { data: { items: [] } } }))
  let allowed = true
  await page.route('**/api/bi/access', route => route.fulfill(allowed
    ? { json: { data: { allowed: true } } }
    : { status: 403, json: { message: 'Acesso não permitido.' } }))

  await page.goto('/?mode=login')
  await page.waitForLoadState('networkidle')
  await page.getByLabel('E-mail').fill('company@example.com')
  await page.getByLabel('Senha').fill('correct-password')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page).toHaveURL(/\/empresa\/candidaturas$/)

  const sidebar = page.getByRole('complementary')
  const bi = sidebar.getByRole('link', { name: 'BI', exact: true })
  const talentBank = sidebar.getByRole('link', { name: 'Banco de Talentos', exact: true })
  await expect(bi).toBeVisible()
  await expect(bi).toHaveAttribute('href', '/bi')
  await expect(talentBank).toBeVisible()
  await expect(talentBank).toHaveAttribute('href', '/bi/candidatos')
  expect(await talentBank.evaluate(link => link.previousElementSibling?.getAttribute('href'))).toBe('/bi')
  expect(await bi.evaluate(link => link.previousElementSibling?.getAttribute('href'))).toBe('/empresa/relatorio')
  await expect(page.getByRole('link', { name: 'BI', exact: true })).toHaveCount(1)
  await expect(page.locator('header a[href="/bi"]')).toHaveCount(0)
  await sidebar.getByRole('button', { name: 'Minimizar sidebar' }).click()
  await expect(bi).toBeVisible()
  await expect(bi).toHaveAccessibleName('BI')
  await expect(talentBank).toBeVisible()
  await expect(talentBank).toHaveAccessibleName('Banco de Talentos')

  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.locator('header a[href="/bi"]')).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'BI', exact: true })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Banco de Talentos', exact: true })).toHaveCount(0)

  await page.goto('/jobs/list')
  await page.waitForLoadState('networkidle')
  await expect(page.getByRole('link', { name: 'BI', exact: true })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Banco de Talentos', exact: true })).toHaveCount(0)

  await page.setViewportSize({ width: 1280, height: 900 })
  allowed = false
  const denied = page.waitForResponse(response => new URL(response.url()).pathname === '/api/bi/access' && response.status() === 403)
  await page.goto('/empresa/candidaturas')
  await denied
  await expect(page.getByRole('link', { name: 'BI', exact: true })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Banco de Talentos', exact: true })).toBeVisible()
})
