import { expect, test, type Page } from '@playwright/test'

// Isolated browser contract validation: all application API responses are fictional.
// No SMTP transport, harness launcher or published service is invoked by this spec.
const jobId = 'closure-validation-vacancy'
const cycle = 3
const stages = ['novo', 'entrevista-rh', 'entrevista-tecnica', 'proposta', 'contratado', 'rejeitado'] as const
const candidates = stages.map((status, index) => ({
  id: `current-${index}`, guid_id: `current-${index}`, guid_vaga: jobId, ciclo: cycle,
  nome: `Pessoa Fictícia ${index}`, status, hasEmail: index !== 3,
}))
const oldCandidate = { id: 'old-cycle', guid_id: 'old-cycle', guid_vaga: jobId, ciclo: cycle - 1, nome: 'Pessoa Ciclo Anterior', status: 'novo', hasEmail: true }

async function setup(page: Page, closureFails = false) {
  const notifications: Array<{ candidateId: string; ciclo: number; subject: string; text: string }> = []
  const order: string[] = []
  const queries: number[] = []
  let closes = 0
  page.on('response', response => {
    if (response.request().method() === 'POST' && new URL(response.url()).pathname === `/api/jobs/${jobId}/close` && response.status() === 200) order.push('close-response')
  })
  await page.route('**/api/empresa/contexto', route => route.fulfill({ json: { data: {
    modo: 'LEGADO', empresa: null, papel: null, permissoes: { operarVagas: true }, gestores: [],
  } } }))
  await page.route('**/api/jobs/mine', route => route.fulfill({ json: { data: { items: [{
    guid_id: jobId, titulo: 'Encerramento fictício de validação', owner_sub: 'company', status: 'Aberto', ciclo_atual: cycle,
    permissoes: { editar: true, encerrar: true, reabrir: false, operarPipeline: true, enviarEmail: true },
  }] } } }))
  await page.route('**/api/candidates/by-job-guids?*', route => route.fulfill({ json: { data: { items: candidates } } }))
  await page.route(`**/api/jobs/${jobId}/responsaveis/historico*`, route => route.fulfill({ json: { data: { items: [], nextCursor: null } } }))
  await page.route(`**/api/jobs/${jobId}/close`, async route => {
    closes++
    expect(route.request().postDataJSON().ciclo).toBe(cycle)
    order.push('close-request')
    if (closureFails) return route.fulfill({ status: 500, json: { message: 'Falha fictícia ao encerrar.' } })
    await route.fulfill({ json: { data: { status: 'Encerrada', ciclo_atual: cycle } } })
  })
  await page.route(new RegExp(`/api/jobs/${jobId}/notifications(?:\\?.*)?$`), async route => {
    if (route.request().method() === 'GET') {
      const requestedCycle = Number(new URL(route.request().url()).searchParams.get('ciclo'))
      queries.push(requestedCycle)
      expect(requestedCycle).toBe(cycle)
      const selected = [...candidates, oldCandidate].filter(candidate => candidate.ciclo === requestedCycle)
      return route.fulfill({ json: { data: selected.map(candidate => ({ id: candidate.id, name: candidate.nome, hasEmail: candidate.hasEmail })) } })
    }
    const body = route.request().postDataJSON()
    notifications.push(body)
    order.push(`notify:${body.candidateId}`)
    expect(Object.keys(body).sort()).toEqual(['candidateId', 'ciclo', 'subject', 'text'])
    expect(body.ciclo).toBe(cycle)
    expect(order).toContain('close-response')
    if (body.candidateId === 'current-2') return route.fulfill({ status: 503, json: { message: 'Falha fictícia de envio.' } })
    if (body.candidateId === 'current-4') return route.fulfill({ json: { data: { status: 'unknown', message: 'Aceite fictício incerto.' } } })
    if (body.candidateId === 'current-5') return route.fulfill({ status: 504, json: { message: 'Timeout fictício.' } })
    return route.fulfill({ json: { data: { status: 'accepted', message: 'Aceite fictício.' } } })
  })
  await page.goto('/?mode=login')
  await page.waitForLoadState('networkidle')
  await page.getByLabel('E-mail').fill('company@example.com')
  await page.getByLabel('Senha').fill('correct-password')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page).toHaveURL(/empresa\/candidaturas/)
  await page.getByRole('button', { name: 'Encerrar vaga', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Encerrar vaga', exact: true })
  await expect(dialog.getByLabel('Notificar todos os candidatos por e-mail')).toBeChecked()
  await expect(dialog.getByText('6 candidato(s); 1 sem e-mail.')).toBeVisible()
  return { dialog, notifications, order, queries, closeCount: () => closes }
}

test('closure notifies all six stages in the current cycle individually and never retries uncertain outcomes', async ({ page }) => {
  const state = await setup(page)
  await state.dialog.getByLabel('Assunto', { exact: true }).fill('Encerramento fictício')
  await state.dialog.getByLabel('Mensagem', { exact: true }).fill('Mensagem fictícia individual de encerramento.')
  await state.dialog.getByRole('button', { name: 'Encerrar e notificar', exact: true }).click()
  await expect(state.dialog.getByText('Vaga encerrada com sucesso.', { exact: true })).toBeVisible()
  const results = state.dialog.getByRole('list', { name: 'Resultado por candidato' })
  await expect(results.getByRole('listitem')).toHaveCount(6)
  for (const [index, label] of [
    'Mensagem encaminhada para envio.', 'Mensagem encaminhada para envio.', 'Não foi possível enviar a mensagem.',
    'Mensagem não enviada: candidato sem e-mail cadastrado.', 'Não foi possível confirmar o envio.', 'Não foi possível confirmar o envio.',
  ].entries()) {
    await expect(results.getByRole('listitem').filter({ hasText: `Pessoa Fictícia ${index}:` })).toContainText(label)
  }
  await expect(state.dialog.getByRole('alert')).toContainText('2 mensagens encaminhadas para envio.')
  await expect(state.dialog.getByRole('alert')).toContainText('1 mensagem não enviada.')
  await expect(state.dialog.getByRole('alert')).toContainText('Não foi possível confirmar o envio de 2 mensagens.')
  await expect(state.dialog.getByRole('alert')).toContainText('1 candidato sem e-mail cadastrado.')
  await expect(state.dialog.getByRole('button', { name: 'Encerrar e notificar', exact: true })).toHaveCount(0)
  await expect(state.dialog).not.toContainText(oldCandidate.nome)
  expect(state.closeCount()).toBe(1)
  expect(state.queries.length).toBeGreaterThan(0)
  expect(state.queries.every(requestedCycle => requestedCycle === cycle)).toBe(true)
  expect(state.queries).not.toContain(oldCandidate.ciclo)
  expect(state.notifications.map(item => item.candidateId).sort()).toEqual(['current-0', 'current-1', 'current-2', 'current-4', 'current-5'])
  expect(new Set(state.notifications.map(item => item.candidateId)).size).toBe(5)
  expect(state.notifications.every(item => item.subject === 'Encerramento fictício' && item.text === 'Mensagem fictícia individual de encerramento.')).toBe(true)
  await state.dialog.getByRole('button', { name: 'Fechar', exact: true }).click()
  await expect(state.dialog).toHaveCount(0)
  expect(state.notifications).toHaveLength(5)
})

test('closure failure with notification checked starts zero email requests', async ({ page }) => {
  const state = await setup(page, true)
  await state.dialog.getByRole('button', { name: 'Encerrar e notificar', exact: true }).click()
  await expect(state.dialog.getByRole('alert')).toContainText('Não foi possível encerrar a vaga')
  await expect(state.dialog.getByRole('alert')).toContainText('Nenhum e-mail foi enviado.')
  expect(state.closeCount()).toBe(1)
  expect(state.notifications).toEqual([])
  expect(state.order).toEqual(['close-request'])
  await expect(state.dialog.getByRole('button', { name: 'Encerrar e notificar', exact: true })).toBeEnabled()
})

for (const width of [390, 1280]) {
  test(`filters company vacancies at width ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.route('**/api/empresa/contexto', route => route.fulfill({ json: { data: { modo: 'LEGADO', empresa: null, papel: null, permissoes: { operarVagas: true }, gestores: [] } } }))
    await page.route('**/api/jobs/mine', route => route.fulfill({ json: { data: { items: [
      { guid_id: 'one', titulo: 'Vaga fictícia um', status: 'Aberto', area: [3], time: ['DevOps', 'QA'], gestor_responsavel_sub: 'a', gestor_responsavel_nome: 'Ana', recrutador_responsavel_sub: 'r', recrutador_responsavel_nome: 'Rita' },
      { guid_id: 'two', titulo: 'Vaga fictícia dois', status: 'Aberto', area: [4], time: ['Dados'], gestor_responsavel_sub: 'b', gestor_responsavel_nome: 'Ana' },
    ] } } }))
    await page.route('**/api/candidates/by-job-guids?*', route => route.fulfill({ json: { data: { items: [] } } }))
    await page.route('**/api/jobs/*/responsaveis/historico*', route => route.fulfill({ json: { data: { items: [], nextCursor: null } } }))
    await page.goto('/?mode=login')
    await page.waitForLoadState('networkidle')
    await page.getByLabel('E-mail').fill('company@example.com')
    await page.getByLabel('Senha').fill('correct-password')
    await page.getByRole('button', { name: 'Entrar', exact: true }).click()
    await expect(page).toHaveURL(/empresa\/candidaturas/)
    await page.getByRole('combobox', { name: 'Área', exact: true }).selectOption('3')
    await page.getByRole('combobox', { name: 'Time', exact: true }).selectOption('QA')
    await page.getByRole('combobox', { name: 'Hiring Manager', exact: true }).selectOption('a')
    await page.getByRole('combobox', { name: 'Recruiter', exact: true }).selectOption('r')
    await expect(page.getByRole('button', { name: /Vaga fictícia um/ })).toBeVisible()
    await expect(page.getByRole('button', { name: /Vaga fictícia dois/ })).toHaveCount(0)
    await page.getByRole('button', { name: 'Encerradas', exact: true }).click()
    await expect(page.getByText('Nenhuma vaga encontrada para os filtros selecionados.')).toBeVisible()
    await page.getByRole('button', { name: 'Abertas', exact: true }).click()
    await expect(page.getByRole('button', { name: /Vaga fictícia um/ })).toBeVisible()
    await page.getByLabel('Buscar vagas').fill('inexistente')
    await expect(page.getByText('Nenhuma vaga encontrada para os filtros selecionados.')).toBeVisible()
    await page.getByRole('button', { name: 'Limpar busca e filtros' }).click()
    await expect(page.getByRole('button', { name: /Vaga fictícia dois/ })).toBeVisible()
  })
}


test('pagination keeps a matching vacancy and closes the prior candidate when filtering changes it', async ({ page }) => {
  const jobs = Array.from({ length: 7 }, (_, index) => ({ guid_id: `filter-${index}`, titulo: `Vaga filtro ${index}`, status: 'Aberto', area: [index === 6 ? 4 : 3], time: ['QA'] }))
  await page.route('**/api/empresa/contexto', route => route.fulfill({ json: { data: { modo: 'LEGADO', empresa: null, papel: null, permissoes: { operarVagas: true }, gestores: [] } } }))
  await page.route('**/api/jobs/mine', route => route.fulfill({ json: { data: { items: jobs } } }))
  await page.route('**/api/candidates/by-job-guids?*', route => route.fulfill({ json: { data: { items: [{ guid_id: 'person-filter', nome: 'Pessoa Filtro', guid_vaga: 'filter-5', status: 'novo' }] } } }))
  await page.route('**/api/jobs/*/responsaveis/historico*', route => route.fulfill({ json: { data: { items: [], nextCursor: null } } }))
  await page.goto('/?mode=login')
  await page.waitForLoadState('networkidle')
  await page.getByLabel('E-mail').fill('company@example.com')
  await page.getByLabel('Senha').fill('correct-password')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page).toHaveURL(/empresa\/candidaturas/)
  await page.getByRole('button', { name: 'Proxima', exact: true }).click()
  await page.getByRole('button', { name: /Vaga filtro 5/ }).click()
  await page.getByRole('combobox', { name: 'Área', exact: true }).selectOption('3')
  await expect(page.getByText('Pagina 2 de 2')).toBeVisible()
  await expect(page.getByRole('button', { name: /Vaga filtro 5/ })).toHaveAttribute('aria-pressed', 'true')
  await page.getByText('Pessoa Filtro', { exact: true }).first().click()
  await expect(page.getByRole('dialog', { name: 'Informações do candidato' })).toBeVisible()
  await page.getByRole('combobox', { name: 'Área', exact: true }).evaluate((select: HTMLSelectElement) => {
    select.value = '4'
    select.dispatchEvent(new Event('change', { bubbles: true }))
  })
  await expect(page.getByRole('dialog', { name: 'Informações do candidato' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /Vaga filtro 6/ })).toHaveAttribute('aria-pressed', 'true')
})
