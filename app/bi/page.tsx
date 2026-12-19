import { BiDashboard } from '@/components/bi/bi-dashboard'
import { BiAccessState } from '@/components/bi/bi-shared'
import { requireBiPage } from '@/lib/bi-server'

export default async function BiPage() {
  const status = await requireBiPage('/bi')
  return <main className="mx-auto max-w-7xl px-4 py-6 sm:py-8">
    {status === 200 ? <BiDashboard /> : <BiAccessState status={status} />}
  </main>
}
