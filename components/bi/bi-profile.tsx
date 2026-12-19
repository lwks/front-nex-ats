'use client'

import * as Dialog from '@radix-ui/react-dialog'
import { useEffect, useState } from 'react'
import { biErrorMessage, fetchBiProfile, type BiCandidateCard, type BiProfile, type ProfileValue } from '@/services/bi-service'
import { BiAlert, CollectionTime, button } from './bi-shared'

const sections = {
  'Dados pessoais': { nome: 'Nome', documento: 'Documento', dataNascimento: 'Nascimento', contato: 'E-mail', contatoCel: 'Celular', indicacao: 'Indicação', indicacoes: 'Indicações', localResidencia: 'Local de residência', endereco: 'Endereço', cidade: 'Cidade', estado: 'Estado' },
  'Experiência profissional': { empresaAtual: 'Empresa atual', senioridade: 'Senioridade', beneficiosAtuais: 'Benefícios atuais', experiencia: 'Experiência', salarioAtual: 'Salário atual', setorAtual: 'Setor atual', timeAtual: 'Time atual', sobreVoce: 'Sobre o candidato' },
  'Competências e preferências': { industriaInteresse: 'Indústrias de interesse', hardSkillsProfissionais: 'Competências técnicas profissionais', softSkillsProfissionais: 'Competências comportamentais profissionais', tipoContratacao: 'Contratação', modeloTrabalho: 'Modelo de trabalho', setor: 'Setores', time: 'Times', senioridadePreferencia: 'Senioridade desejada', areaPreferencia: 'Áreas de preferência', idiomas: 'Idiomas', hardSkills: 'Competências técnicas', softSkills: 'Competências comportamentais', viagemTrabalho: 'Disponibilidade para viagens' },
  'Dados de cadastro': { candidato_sub: 'Identificador', version: 'Versão', lgpdAccepted: 'Aceite LGPD', lgpdAcceptedAt: 'Data de aceite LGPD', createdAt: 'Data de cadastro', updatedAt: 'Data de atualização' },
}
const cvLabels = { filename: 'Nome do arquivo', contentType: 'Tipo de arquivo', size: 'Tamanho em bytes', uploadedAt: 'Data de envio' }

// The API supports legacy and current codes that can overlap across catalogs.
export const areaLabel = (value: string) => /^\d+$/.test(value) ? `Área ${value}` : value

function ProfileField({ value, area = false }: { value: ProfileValue; area?: boolean }) {
  if (value === null || value === '' || (Array.isArray(value) && !value.length)) return <span>Não informado</span>
  if (typeof value === 'boolean') return <span>{value ? 'Sim' : 'Não'}</span>
  if (Array.isArray(value)) return <ul className="list-disc space-y-1 pl-4">{value.map((item, index) => <li key={index}><ProfileField value={item} area={area} /></li>)}</ul>
  if (typeof value === 'object') {
    const fields = Object.entries(value)
    if (!fields.length) return <span>Não informado</span>
    return <ul className="space-y-1">{fields.map(([key, item]) => <li key={key}><span className="font-medium capitalize">{key.replace(/([a-z])([A-Z])/g, '$1 $2').replaceAll('_', ' ')}: </span><ProfileField value={item} /></li>)}</ul>
  }
  return <span>{area ? areaLabel(String(value)) : value}</span>
}

function ProfileSection({ title, labels, values }: { title: string; labels: Record<string, string>; values: BiProfile }) {
  const fields = Object.entries(labels).filter(([key]) => Object.hasOwn(values, key))
  if (!fields.length) return null
  return <section className="space-y-3 border-t border-slate-200 pt-4">
    <h3 className="font-semibold">{title}</h3>
    <dl className="grid gap-3 sm:grid-cols-2">{fields.map(([key, label]) => <div key={key} className="min-w-0 rounded-lg bg-slate-50 p-3">
      <dt className="text-xs font-semibold text-slate-600">{label}</dt>
      <dd className="mt-1 whitespace-pre-wrap break-words text-sm"><ProfileField value={values[key] ?? null} area={key === 'areaPreferencia'} /></dd>
    </div>)}</dl>
  </section>
}

export function BiProfileDialog({ candidate, close }: { candidate: BiCandidateCard; close: () => void }) {
  const [result, setResult] = useState<{ profile: BiProfile; collected_at: string } | null>(null)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    void fetchBiProfile(candidate.id, controller.signal).then(value => {
      if (!controller.signal.aborted) setResult(value)
    }).catch(reason => {
      if (!controller.signal.aborted) setError(biErrorMessage(reason, 'Não foi possível carregar o perfil.'))
    })
    return () => controller.abort()
  }, [candidate.id, reload])

  const cv = result?.profile.cv
  const cvMetadata = cv && typeof cv === 'object' && !Array.isArray(cv) ? cv : {}
  return <Dialog.Root open onOpenChange={open => { if (!open) close() }}><Dialog.Portal>
    <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-900/55" />
    <Dialog.Content onCloseAutoFocus={event => event.preventDefault()} className="fixed left-1/2 top-1/2 z-50 max-h-[90dvh] w-[calc(100%-2rem)] max-w-3xl -translate-x-1/2 -translate-y-1/2 space-y-5 overflow-y-auto rounded-2xl bg-white p-5 shadow-xl focus-visible:outline-2 sm:p-7">
      <header className="flex items-start justify-between gap-4"><div>
        <Dialog.Title className="break-words text-2xl font-bold">{candidate.name}</Dialog.Title>
        <Dialog.Description className="mt-1 text-sm text-slate-600">Perfil do candidato</Dialog.Description>
      </div><Dialog.Close className={`${button} shrink-0`} aria-label="Fechar perfil">Fechar</Dialog.Close></header>
      {!result && !error && <p role="status">Carregando perfil…</p>}
      {error && <div className="space-y-3"><BiAlert>{error}</BiAlert><button type="button" className={button} onClick={() => { setError(''); setReload(value => value + 1) }}>Tentar novamente</button></div>}
      {result && <>
        <CollectionTime value={result.collected_at} />
        {Object.entries(sections).map(([title, labels]) => <ProfileSection key={title} title={title} labels={labels} values={result.profile} />)}
        <ProfileSection title="Metadados do currículo" labels={cvLabels} values={cvMetadata} />
        {!Object.keys(cvMetadata).length && <p className="text-sm text-slate-600">Currículo sem metadados disponíveis.</p>}
      </>}
    </Dialog.Content>
  </Dialog.Portal></Dialog.Root>
}
