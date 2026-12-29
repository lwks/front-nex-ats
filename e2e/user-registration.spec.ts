import { expect, test, type Page } from "@playwright/test"

test.beforeEach(async ({ page }) => {
  await page.route("**/api/empresa/contexto", route => route.fulfill({ json: { data: {
    modo: "LEGADO", empresa: null, papel: null, permissoes: { operarVagas: true }, gestores: [],
  } } }))
})

async function signIn(page: Page, type: 'candidate' | 'company') {
  await page.goto('/?mode=login')
  await page.waitForLoadState('networkidle')
  await page.getByLabel('E-mail').fill(`${type}@example.com`)
  await page.getByLabel('Senha').fill('correct-password')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page).toHaveURL(type === 'company' ? /\/empresa\/candidaturas/ : /\/jobs\/list/)
}

async function selectOption(page: Page, id: string, label: string) {
  await page.locator(`#${id}`).click()
  await page.getByRole("option", { name: label, exact: true }).click()
}

async function selectMultipleOptions(page: Page, id: string, labels: string[]) {
  await page.locator(`#${id}`).click()
  for (const label of labels) {
    await page.locator("label").filter({ has: page.getByText(label, { exact: true }) }).getByRole("checkbox").click()
  }
  await page.keyboard.press("Escape")
}

async function mockEmptyCandidateProfile(page: Page) {
  await page.route('**/api/candidates/me/profile', route => route.fulfill({ status: 200, contentType: 'application/json', body: '{"data":null}' }))
  await page.route('**/api/candidates/me/applications?*', route => route.fulfill({ status: 200, contentType: 'application/json', body: '{"data":null}' }))
}

test("opens the candidate registration flow", async ({ page }) => {
  await signIn(page, 'candidate')
  await mockEmptyCandidateProfile(page)
  await page.route("**/api/jobs/e2e-job", route => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { status: "Aberto" } }) }))
  await page.goto("/candidaturas?vagaGuid=e2e-job")
  await page.waitForLoadState('networkidle')

  await expect(page.getByRole("heading", { name: "Dados pessoais" })).toBeVisible()
  await expect(page.getByRole("button", { name: "Continuar" })).toBeDisabled()
})

test("limits vacancy team selection to three teams from the selected area", async ({ page }) => {
  await signIn(page, 'company')
  // The form renders only after the company context resolves. Do not wait for
  // networkidle: the shell's BI link leaves its 403 response body unread, so
  // Playwright keeps that request in flight and the page never becomes idle.
  await page.goto("/jobs/create")
  await expect(page.locator("#area")).toBeVisible()
  const areaRequests: string[] = []
  page.on("request", (request) => {
    if (request.url().includes("/areas")) areaRequests.push(request.url())
  })
  await page.reload()
  await expect(page.locator("#area")).toBeVisible()

  await page.locator("#area").click()
  await expect(page.locator("#area").locator("xpath=..").getByRole("checkbox")).toHaveCount(13)
  await page.getByText("Tecnologia da Informação", { exact: true }).click()
  await expect(page.locator("#area")).toContainText("Tecnologia da Informação")

  await page.locator("#time").click()
  await page.getByText("Desenvolvimento Front-end", { exact: true }).click()
  await page.getByText("Desenvolvimento Back-end", { exact: true }).click()
  await page.getByText("DevOps", { exact: true }).click()

  await expect(page.locator("#time")).toContainText("Desenvolvimento Front-end")
  await expect(page.locator("#time")).toContainText("Desenvolvimento Back-end")
  await expect(page.locator("#time")).toContainText("+1")
  await expect(page.getByText("UX Design", { exact: true }).locator("..").getByRole("checkbox")).toBeDisabled()

  await page.keyboard.press("Escape")
  await page.locator("#hardSkills").click()
  await expect(page.locator("#hardSkills").locator("xpath=..").getByRole("checkbox").first()).toBeVisible()
  expect(areaRequests).toEqual([])
})

test("allows five sectors and three preferred seniorities in candidate preferences", async ({ page }) => {
  test.setTimeout(60_000)
  await signIn(page, 'candidate')
  await mockEmptyCandidateProfile(page)

  await page.route("**/api/zips/01001000", async (route) => {
    await route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({
        cep: "01001000",
        logradouro: "Praça da Sé",
        localidade: "São Paulo",
        uf: "SP",
      }),
    })
  })
  await page.route("**/api/jobs/e2e-job", route => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { status: "Aberto" } }) }))

  await page.goto("/candidaturas?vagaGuid=e2e-job")
  await page.waitForLoadState('networkidle')
  await page.locator("#nome").fill("Mariana Costa")
  await page.locator("#dataNascimento").fill("1992-04-15")
  await page.locator("#documento").fill("12345678909")
  await page.locator("#localResidencia").fill("01001000")
  await expect(page.locator("#cidade")).toHaveValue("São Paulo")
  await page.locator("#contatoCel").fill("11999999999")
  await page.locator("#contato").fill("mariana@clusterhr.com")
  await page.locator("#lgpdAccepted").click()
  await page.getByRole("button", { name: "Continuar" }).click()

  await selectOption(page, "experiencia", "3-5 anos")
  await page.locator("#salarioAtual").fill("8000")
  await page.locator("#empresaAtual").fill("ClusterHR")
  await selectOption(page, "setorAtual", "Tecnologia da Informacao (TI)")
  await selectMultipleOptions(page, "industriaInteresse", ["Tecnologia da Informação"])
  await expect(page.locator("#timeAtual")).toBeEnabled()
  await selectMultipleOptions(page, "timeAtual", ["DevOps"])
  await selectOption(page, "senioridade", "Senior")
  await selectMultipleOptions(page, "beneficiosAtuais", ["Vale refeicao"])
  await selectMultipleOptions(page, "hardSkillsProfissionais", ["JavaScript"])
  await selectMultipleOptions(page, "softSkillsProfissionais", ["Colaboracao"])
  await page.getByRole("button", { name: "Continuar" }).click()

  await selectMultipleOptions(page, "areaPreferencia", ["Tecnologia da Informação"])
  await selectMultipleOptions(page, "setor", [
    "Agronegocio",
    "Alimentos e Bebidas",
    "Comercio Varejista",
    "Construcao Civil",
    "Desenvolvimento de Software",
  ])
  await page.locator("#setor").click()
  await expect(
    page.locator("label").filter({ has: page.getByText("E-commerce e Marketplaces", { exact: true }) }).getByRole("checkbox"),
  ).toBeDisabled()
  await page.keyboard.press("Escape")

  await selectMultipleOptions(page, "time", ["DevOps"])
  await selectMultipleOptions(page, "senioridadePreferencia", ["Pleno", "Senior", "Especialista"])
  await page.locator("#senioridadePreferencia").click()
  await expect(
    page.locator("label").filter({ has: page.getByText("Gerente", { exact: true }) }).getByRole("checkbox"),
  ).toBeDisabled()
  await page.keyboard.press("Escape")

  await selectMultipleOptions(page, "tipoContratacao", ["CLT"])
  await selectMultipleOptions(page, "modeloTrabalho", ["Remoto"])
  await selectOption(page, "viagemTrabalho", "Sim")
  await page.locator("#pretensaoSalarial").fill("12000")
  await page.locator("#sobreVoce").fill("Profissional com experiencia em produto e tecnologia.")
  await page.locator("#compartilhamentoAccepted").click()

  await expect(page.getByRole("button", { name: "Continuar" })).toBeEnabled()
  await page.getByRole("button", { name: "Continuar" }).click()
  await expect(page.getByRole("heading", { name: "Upload de CV" })).toBeVisible()
  await expect(page.getByText("Formatos aceitos: PDF, DOCX ou DOC. Tamanho máximo: 5 MB.")).toBeVisible()
  await page.locator('input[type="file"]').setInputFiles({ name: 'cv-e2e.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 e2e') })
  await expect(page.getByText('cv-e2e.pdf')).toBeVisible()
  let uploaded = false
  let candidatePayload: Record<string, unknown> | null = null
  await page.route('**/api/candidates/me/cv-upload', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: { uploadUrl: new URL('/e2e-s3-upload', page.url()).href, key: 'cvs/candidate/profile/e2e.pdf' } }) }))
  await page.route('**/e2e-s3-upload', async route => { uploaded = route.request().method() === 'PUT'; await route.fulfill({ status: 200, body: '' }) })
  await page.route('**/api/candidates/applications', async route => { candidatePayload = route.request().postDataJSON() as Record<string, unknown>; await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ data: { id: 'e2e-candidate' } }) }) })
  await page.getByRole('button', { name: 'Enviar candidatura' }).click()
  await expect(page.getByRole('heading', { name: 'Revisão final' })).toBeVisible()
  await page.getByRole('button', { name: 'Confirmar candidatura' }).click()
  await expect(page.getByRole('heading', { name: 'Candidatura enviada com sucesso!' })).toBeVisible()
  expect(uploaded).toBe(true)
  expect((candidatePayload as Record<string, unknown> | null)?.application).toMatchObject({ cvAction: 'REPLACE', cv: { filename: 'cv-e2e.pdf', key: 'cvs/candidate/profile/e2e.pdf', size: 12 } })
})
