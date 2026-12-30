'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore'
import ProtectedRoute from '@/components/auth/protected-route'
import Header from '@/components/layout/header'
import { ContributeDialog } from '@/components/projects/contribute-dialog'
import { PosterCard, posterOf } from '@/components/site/poster'
import { db } from '@/lib/firebase/client'
import type { Project } from '@/lib/types'
import '@/components/site/site.css'

const naira = (n: number) => `₦${Number(n || 0).toLocaleString('en-NG')}`

function ProjectsPage() {
  const [all, setAll] = useState<Project[] | null>(null), [give, setGive] = useState<{ id: string; title: string } | null>(null)
  useEffect(() => onSnapshot(query(collection(db, 'projects'), orderBy('createdAt', 'desc')), (s) => setAll(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Project, 'id'>) }))), () => setAll([])), [])
  const open = all?.filter((p) => p.status === 'open') ?? [], done = all?.filter((p) => ['fully-funded', 'closed'].includes(p.status)) ?? []
  return <div className="min-h-screen bg-editorial-cream"><Header title="Projects" subtitle="What partners are standing behind" />
    <main className="zp"><div className="wrap" style={{ paddingBlock: 'clamp(24px,4vw,56px)' }}>
      <h1 style={{ fontSize: 'clamp(2.7rem,5.4vw,4.4rem)' }}>Pick one to stand behind.</h1>
      <p style={{ marginTop: 16 }}><button type="button" className="link" onClick={() => setGive({ id: 'general', title: 'General Contribution' })}>Or give where it&apos;s needed most</button></p>
      {!all && <p style={{ marginTop: 24 }}>Loading the projects…</p>}
      {all && !open.length && <p className="lead" style={{ marginTop: 24 }}>Every project is fully funded right now. A gift where it&apos;s needed most helps the next one start.</p>}
      {open.length > 0 && <div className="posters" style={{ marginTop: 40 }}>{open.map((p) => <div key={p.id}><PosterCard p={posterOf(p)} onPick={() => setGive(p)} /><Link className="link" href={`/projects/${p.id}`}>Read more about it</Link></div>)}</div>}
      {done.length > 0 && <section className="block"><h2>Partners did these</h2><ul className="gifts">{done.map((p) => <li key={p.id}><div><Link href={`/projects/${p.id}`}><b>{p.title}</b></Link><span>{naira(p.currentFunding)} given</span></div><div><span className="pen">Fully funded.</span></div></li>)}</ul></section>}
    </div></main>
    <ContributeDialog project={give} open={!!give} onOpenChange={(o) => !o && setGive(null)} /></div>
}
export default function AppProjects() { return <ProtectedRoute><ProjectsPage /></ProtectedRoute> }
