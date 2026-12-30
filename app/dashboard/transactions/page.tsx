'use client'

import { useEffect, useState } from 'react'
import { collection, onSnapshot, query, where } from 'firebase/firestore'
import ProtectedRoute from '@/components/auth/protected-route'
import Header from '@/components/layout/header'
import { LogContributionModal } from '@/components/contributions/log-contribution-modal'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { useAuth } from '@/contexts/auth-context'
import { db } from '@/lib/firebase/client'
import '@/components/site/site.css'

interface Gift { id: string; amount: number; projectId?: string; projectTitle?: string; status: string; proofURL?: string; createdAt?: any; date?: any; message?: string | null; adminDescription?: string }
const naira = (n: number) => `₦${Number(n || 0).toLocaleString('en-NG')}`
const when = (v: any): Date | null => v?.toDate?.() ?? (v ? new Date(v) : null)
const WORD: Record<string, [string, string]> = { pending: ['Being checked', 'bg-wall-soft'], approved: ['Received', 'bg-poster-soft'] }
const isPdf = (u: string) => /\.pdf($|\?)/i.test(u)

function MyGifts() {
  const { user } = useAuth(), [gifts, setGifts] = useState<Gift[] | null>(null), [proof, setProof] = useState(''), [show, setShow] = useState('all')
  useEffect(() => { if (!user?.uid) return; return onSnapshot(query(collection(db, 'payments'), where('userId', '==', user.uid)), (s) => setGifts(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Gift, 'id'>) })).sort((a, b) => (when(b.date ?? b.createdAt)?.getTime() ?? 0) - (when(a.date ?? a.createdAt)?.getTime() ?? 0))), () => setGifts([])) }, [user?.uid])
  const of = (s: string) => (gifts ?? []).filter((g) => s === 'all' || (s === 'other' ? !WORD[g.status] : g.status === s)), sum = (s: string) => of(s).reduce((n, g) => n + g.amount, 0)
  const tabs = [['all', 'All'], ['approved', 'Received'], ['pending', 'Being checked'], ['other', 'Not found']].filter(([k]) => k === 'all' || of(k).length)
  return <div className="min-h-screen bg-editorial-cream"><Header title="My gifts" subtitle="Everything you have given" />
    <main className="zp"><div className="wrap slim">
      <h1 className="mid">{gifts === null ? 'One moment…' : gifts.length ? <>{naira(sum('approved'))} received.</> : 'Your gifts will be listed here.'}</h1>
      {sum('pending') > 0 && <p className="lead" style={{ marginTop: 14 }}>{naira(sum('pending'))} more is being checked against our bank account.</p>}
      <div className="foot"><LogContributionModal><button className="btn red" type="button">Partner now</button></LogContributionModal></div>
      {tabs.length > 2 && <div className="chips" role="group" aria-label="Show">{tabs.map(([k, t]) => <button key={k} type="button" aria-pressed={show === k} onClick={() => setShow(k)}>{t}</button>)}</div>}
      <ul className="gifts">{of(show).map((g) => <li key={g.id}><div><b>{naira(g.amount)}</b><span>{!g.projectId || g.projectId === 'general' ? "Where it's needed most" : g.projectTitle}</span>{g.message && <span>&ldquo;{g.message}&rdquo;</span>}{!WORD[g.status] && g.adminDescription && <span>{g.adminDescription}</span>}</div>
        <div><span className={`tag ${WORD[g.status]?.[1] ?? 'bg-secondary'}`}>{WORD[g.status]?.[0] ?? 'Not found'}</span><small>{when(g.date ?? g.createdAt)?.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</small>{g.proofURL?.startsWith('http') && (isPdf(g.proofURL) ? <a className="link" href={g.proofURL} target="_blank" rel="noreferrer">See my proof</a> : <button type="button" className="link" onClick={() => setProof(g.proofURL!)}>See my proof</button>)}</div></li>)}</ul>
    </div></main>
    <Dialog open={!!proof} onOpenChange={() => setProof('')}><DialogContent className="sm:max-w-2xl"><DialogTitle>Your proof of payment</DialogTitle><DialogDescription className="sr-only">The picture you added with this gift</DialogDescription>{proof && <img src={proof} alt="Your proof of payment" className="mx-auto max-h-[70dvh] w-auto max-w-full object-contain" />}</DialogContent></Dialog></div>
}
export default function Page() { return <ProtectedRoute><MyGifts /></ProtectedRoute> }
