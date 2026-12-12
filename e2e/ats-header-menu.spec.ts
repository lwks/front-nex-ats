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
