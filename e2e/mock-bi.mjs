const collected_at = '2026-01-05T12:00:00.000Z'
const title = 'Vaga fictícia de BI'
const candidateId = '7eb44af5-3aa0-4f2c-a7f9-1438bb3ae554'
const candidateName = 'Mariana BI'

export function serveBiFixture(url, response, subject, send) {
  if (subject !== 'candidate') return send(response, 403, { message: 'Acesso ao BI não permitido.' })

  const json = (data) => send(response, 200, { data }, { 'Cache-Control': 'private, no-store' })
  const vacancy = url.searchParams.get('vacancy') || ''
  const status = url.searchParams.get('status') || ''
  switch (url.pathname) {
    case '/api/bi/access':
      return json({ allowed: true })
    case '/api/bi/report': {
      const count = status === 'contratado' ? 0 : 1
      return json({
        generated_at: collected_at, collected_at, sources_collected_at: { jobs: collected_at },
        filters: { vacancy, status },
        recruitment: {
          applications: count, unique_candidates: count,
          stages: [{ name: 'novo', count }, { name: 'contratado', count: 0 }],
          vacancies: [{ id: 'bi-job', title, status: 'Aberto', applications: count }],
          daily_applications: count ? [{ date: '2026-01-05', count }] : [],
          stage_average_time: null, stage_total_time: null, stage_progression: null,
        },
        platform: {
          dynamodb_candidate_profiles: 1, dynamodb_usuarios: 0, vacancies: 1,
          applications_per_vacancy: 1, profiles_without_application: 0,
          auth: { available: false, collected_at: null },
        },
        quality: { all_applications: 1, linked_applications: 1, orphan_applications: 0, applications_without_candidate_sub: 0 },
        limitations: ['Os indicadores representam o status atual.'],
      })
    }
    case '/api/bi/export.csv':
      response.writeHead(200, {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="clusterjobs-bi.csv"',
        'Cache-Control': 'private, no-store',
      })
      return response.end(`filtro,valor\r\nvaga,${vacancy}\r\netapa,${status}\r\n`)
    case '/api/bi/filters':
      return json({ total: 1, collected_at, options: {
        city: ['São Paulo'], area: ['3'], hardSkill: ['SQL', 'DynamoDB'], softSkill: ['Comunicação'],
      } })
    case '/api/bi/candidates': {
      const text = url.searchParams.get('text') || ''
      const skills = url.searchParams.getAll('hardSkill')
      const items = text && !candidateName.toLowerCase().includes(text.toLowerCase()) ? [] : [{
        id: candidateId, name: candidateName, city: 'São Paulo', state: 'SP', seniority: 'Sênior',
        experience: '3 anos', currentCompany: 'Empresa fictícia', currentSector: 'Tecnologia',
        teams: ['Dados'], workModels: ['Remoto'], contracts: ['CLT'], skills: ['SQL'],
        adherence: skills.length ? {
          percentage: 50, matched: 1, total: 2, hardMatched: 1, hardTotal: 2, softMatched: 0, softTotal: 0,
        } : null,
      }]
      return json({ total: items.length, page: 1, pageSize: 6, pages: 1, items, collected_at })
    }
    case `/api/bi/candidates/${candidateId}`:
      return json({ profile: {
        candidato_sub: candidateId, nome: candidateName, documento: 'Documento fictício',
        sobreVoce: '<strong>Perfil fictício</strong>', cv: { filename: 'cv-ficticio.pdf', contentType: 'application/pdf' },
      }, collected_at })
    default:
      return send(response, 404, { message: 'Rota de BI não encontrada.' })
  }
}
