'use client'

import dynamic from 'next/dynamic'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'

// The signed-in app runs only in the browser. The public pages do not need it, so
// they arrive finished from the server: faster on a slow phone, and readable by Google.
const AppProviders = dynamic(() => import('@/components/app-providers').then((m) => m.AppProviders), { ssr: false })
const PUBLIC = ['/', '/track']

export function Providers({ children }: { children: ReactNode }) {
  return PUBLIC.includes(usePathname()) ? <>{children}</> : <AppProviders>{children}</AppProviders>
}
