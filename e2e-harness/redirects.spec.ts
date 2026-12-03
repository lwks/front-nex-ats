import { expect, test } from '@playwright/test'

const jobId = '11111111-1111-4111-8111-111111111111'
const applicationPath = `/candidaturas?vagaGuid=${jobId}`

test('visitor returns to the selected vacancy after candidate login', async ({ page }) => {
  await page.goto('/jobs/list')
  await page.locator('article').filter({ hasText: 'Engenheiro de Software Local' })
    .getByRole('link', { name: 'Ir para candidatura' }).click()

  await expect(page).toHaveURL(/\/?\?mode=login/, { timeout: 30_000 })
  expect(new URL(page.url()).searchParams.get('next')).toBe(applicationPath)
  await expect(page.getByText('Entre na sua conta para continuar a candidatura')).toBeVisible()

  await page.getByLabel('E-mail').fill('candidate@example.com')
  await page.getByLabel('Senha').fill('correct-password')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()

  await expect(page).toHaveURL(new RegExp(`/candidaturas\\?vagaGuid=${jobId}`), { timeout: 30_000 })
  await expect(page.getByRole('heading', { name: /Dados pessoais|Seu perfil salvo|Você já se candidatou a esta vaga/ })).toBeVisible({ timeout: 30_000 })
})

test('company login does not open a candidate application', async ({ page }) => {
  await page.goto(`/?mode=login&next=${encodeURIComponent(applicationPath)}`)
  await page.getByLabel('E-mail').fill('company@example.com')
  await page.getByLabel('Senha').fill('correct-password')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()

  await expect(page).toHaveURL(/\/empresa\/candidaturas/, { timeout: 30_000 })
})

test('rejects an external post-login destination', async ({ page }) => {
  await page.goto('/?mode=login&next=%2F%2Fevil.example%2Fcandidaturas%3FvagaGuid%3Dfake')
  await page.getByLabel('E-mail').fill('candidate@example.com')
  await page.getByLabel('Senha').fill('correct-password')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()

  await expect(page).toHaveURL(/\/jobs\/list/, { timeout: 30_000 })
})
