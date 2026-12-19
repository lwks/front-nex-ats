'use client'

import Link from 'next/link'
import { useEffect, useState, type ReactNode } from 'react'

export function BiAccessLink({ className, children = 'BI' }: { className?: string; children?: ReactNode }) {
  const [allowed, setAllowed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    void (async () => {
      try {
        const response = await fetch('/api/bi/access', { cache: 'no-store', signal: controller.signal })
        if (!response.ok) return
        const payload = await response.json()
        if (!controller.signal.aborted && payload?.data?.allowed === true) setAllowed(true)
      } catch {
        // Menu visibility depends on a positive authorization response.
      }
    })()
    return () => controller.abort()
  }, [])

  return allowed ? <Link href="/bi" aria-label="BI" prefetch={false} className={className ?? 'text-sm font-semibold text-orange-700 hover:underline'}>{children}</Link> : null
}
