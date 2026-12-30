'use client'

import dynamic from 'next/dynamic'
import { useEffect, useState, type ReactNode } from 'react'
import { onSignedIn, seemsSignedIn } from '@/lib/signed-in'

const AppProviders = dynamic(() => import('@/components/app-providers').then((m) => m.AppProviders), { ssr: false })
const AppProjects = dynamic(() => import('@/components/app-pages/projects'), { ssr: false })
const AppProject = dynamic(() => import('@/components/app-pages/project'), { ssr: false })

/** Everyone gets the finished public page. A signed-in partner's browser then swaps in the app version. */
export function PublicOrApp({ id, children }: { id?: string; children: ReactNode }) {
  const [app, setApp] = useState(false)
  useEffect(() => { const look = () => setApp(seemsSignedIn()); look(); return onSignedIn(look) }, [])
  return app ? <AppProviders>{id ? <AppProject params={{ id }} /> : <AppProjects />}</AppProviders> : <>{children}</>
}
