import type { ReactNode } from "react"
import { CompanyAccessBoundary } from "@/components/company-access-boundary"
import { requireAccountType } from "@/lib/auth/supabase-server"

export default async function CompanyLayout({ children }: { children: ReactNode }) {
  await requireAccountType('COMPANY')
  return <CompanyAccessBoundary>{children}</CompanyAccessBoundary>
}
