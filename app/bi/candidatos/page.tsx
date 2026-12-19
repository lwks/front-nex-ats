import { BiCandidates } from '@/components/bi/bi-candidates'
import { BiAccessState } from '@/components/bi/bi-shared'
import { requireBiPage } from '@/lib/bi-server'

export default async function BiCandidatesPage() {
  const status = await requireBiPage('/bi/candidatos')
  return <main className="mx-auto max-w-7xl px-4 py-6 sm:py-8">
    {status === 200 ? <BiCandidates /> : <BiAccessState status={status} />}
  </main>
}
