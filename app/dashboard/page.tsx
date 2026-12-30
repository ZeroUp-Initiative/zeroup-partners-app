'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { collection, onSnapshot, query, where } from 'firebase/firestore'
import ProtectedRoute from '@/components/auth/protected-route'
import Header from '@/components/layout/header'
import { useAuth } from '@/contexts/auth-context'
import { db } from '@/lib/firebase/client'
import type { Payment, Project } from '@/lib/types'
import { LogContributionModal } from '@/components/contributions/log-contribution-modal'
import { ContributeDialog } from '@/components/projects/contribute-dialog'
import { DreamerDashboardCard } from '@/components/dreamers/dreamer-dashboard-card'
import { PartnerFlierModal } from '@/components/partner-flier-card'
import { ReferNeedModal } from '@/components/referrals/refer-need-modal'
import { SchoolDashboardOverview } from '@/components/dashboard/school-dashboard-overview'
import { Fills, gotten, PosterCard, posterOf } from '@/components/site/poster'
import '@/components/site/site.css'

const naira = (n: number) => `₦${Number(n || 0).toLocaleString('en-NG')}`
const when = (v: any): Date | null => v?.toDate?.() ?? (v ? new Date(v) : null)
const WORD: Record<string, [string, string]> = { pending: ['Being checked', 'bg-wall-soft'], approved: ['Received', 'bg-poster-soft'], declined: ['Not found', 'bg-secondary'], rejected: ['Not found', 'bg-secondary'] }

function PartnerHome() {
  const { user } = useAuth(), router = useRouter()
  const [gifts, setGifts] = useState<Payment[] | null>(null), [projects, setProjects] = useState<Project[]>([]), [give, setGive] = useState<Project | null>(null), [refer, setRefer] = useState(false)
  useEffect(() => { if (!user?.uid) return; return onSnapshot(query(collection(db, 'payments'), where('userId', '==', user.uid)), (s) => setGifts(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Payment, 'id'>) })).sort((a, b) => (when(b.createdAt)?.getTime() ?? 0) - (when(a.createdAt)?.getTime() ?? 0))), () => setGifts([])) }, [user?.uid])
  useEffect(() => onSnapshot(collection(db, 'projects'), (s) => setProjects(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Project, 'id'>) })))), [])
  const good = useMemo(() => (gifts ?? []).filter((g) => g.status === 'approved'), [gifts]), total = good.reduce((n, g) => n + g.amount, 0), waiting = (gifts ?? []).filter((g) => g.status === 'pending')
  const mine = useMemo(() => { const m = new Map<string, number>(); good.forEach((g) => g.projectId && g.projectId !== 'general' && m.set(g.projectId, (m.get(g.projectId) ?? 0) + g.amount)); return [...m].flatMap(([id, n]) => { const p = projects.find((x) => x.id === id); return p ? [{ p, n }] : [] }) }, [good, projects])
  const open = projects.filter((p) => p.status === 'open').slice(0, 3), hour = new Date().getHours(), name = user?.firstName || user?.displayName?.split(' ')[0] || 'partner'
  return <div className="min-h-screen bg-editorial-cream"><Header title="Home" subtitle="Your partnership" />
    <main className="zp"><div className="wrap" style={{ paddingBlock: 'clamp(24px,4vw,56px)' }}>
      <section className="top"><div><p className="lead">{hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'}, {name}.</p>
        <h1>{gifts === null ? 'One moment…' : total ? <>You&apos;ve stood behind children with {naira(total)}.</> : 'Pick a classroom to stand behind.'}</h1>
        {waiting.length > 0 && <p className="lead" style={{ marginTop: 18 }}>{waiting.length === 1 ? `Your gift of ${naira(waiting[0].amount)} is being checked.` : `${waiting.length} gifts are being checked.`}</p>}
        <div className="foot"><LogContributionModal><button className="btn" type="button">Partner now</button></LogContributionModal><Link className="link" href="/projects">See every project</Link></div></div>
        <img src="/images/site/class.jpg" alt="Students in a yellow classroom clapping" /></section>

      {mine.length > 0 && <section className="block"><h2>What you&apos;re behind</h2><ul className="mine">{mine.map(({ p, n }) => { const l = posterOf(p); return <li key={p.id}><Link href={`/projects/${p.id}`}><div className="pic"><Fills p={l} lit="#d99a0b" /></div><div><h3>{p.title}</h3><p>{p.status === 'open' ? gotten(l) : <span className="pen">Fully funded.</span>}</p><p><b>{naira(n)}</b> from you</p>{p.outcomeNote && <p>There is news about what it did.</p>}</div></Link></li> })}</ul></section>}

      {open.length > 0 && <section className="block"><h2>Waiting for someone</h2><div className="posters">{open.map((p) => <PosterCard key={p.id} p={posterOf(p)} onPick={() => setGive(p)} />)}</div></section>}

      <section className="block two-up"><div><h2>Your gifts</h2>{gifts?.length === 0 && <p className="lead" style={{ marginTop: 14 }}>Your gifts will be listed here, with a receipt for each one.</p>}
        <ul className="gifts">{gifts?.slice(0, 6).map((g) => <li key={g.id}><div><b>{naira(g.amount)}</b><span>{!g.projectId || g.projectId === 'general' ? "Where it's needed most" : g.projectTitle}</span></div><div><span className={`tag ${WORD[g.status]?.[1] ?? ''}`}>{WORD[g.status]?.[0] ?? g.status}</span><small>{when(g.date ?? g.createdAt)?.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</small></div></li>)}</ul>
        {(gifts?.length ?? 0) > 6 && <Link className="link" href="/dashboard/transactions">See all {gifts!.length}</Link>}</div>
        <div><h2>Bring someone in</h2><p className="lead" style={{ marginTop: 14 }}>Most partners came because a friend showed them.</p><div className="acts">{total > 0 && <PartnerFlierModal trigger={<button type="button">Make my partner card</button>} partner={{ name: user?.displayName || name, amount: total, photoURL: user?.photoURL || undefined }} />}<button type="button" onClick={() => setRefer(true)}>Tell us about a need you know of</button><button type="button" onClick={() => router.push('/community')}>Meet the other partners</button></div></div></section>
      <div className="block"><DreamerDashboardCard /></div>
    </div></main>
    <ContributeDialog project={give} open={!!give} onOpenChange={(o) => !o && setGive(null)} /><ReferNeedModal open={refer} onOpenChange={setRefer} /></div>
}

function Dashboard() {
  const { user } = useAuth(), router = useRouter()
  useEffect(() => { if (user?.role === 'organization') router.replace('/dashboard/organization') }, [user?.role, router])
  if (user?.role === 'organization') return null
  return user?.role === 'school' ? <SchoolDashboardOverview user={user as any} /> : <PartnerHome />
}
export default function DashboardPage() { return <ProtectedRoute><Dashboard /></ProtectedRoute> }
