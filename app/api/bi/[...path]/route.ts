import { callBi } from '@/lib/bi-server'

export async function GET(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params
  return callBi(path, new URL(request.url).search)
}
