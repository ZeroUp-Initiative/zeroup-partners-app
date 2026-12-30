'use client'

import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import ProtectedRoute from '@/components/auth/protected-route'
import { authedFetch } from '@/lib/authed-fetch'

interface Offer { id: string; way: string; offer: string; name: string; organisation: string | null; email: string | null; phone: string | null; status: 'new' | 'talking' | 'done'; createdAt: string | null }
const WORD = { new: 'New', talking: 'In talks', done: 'Finished' }

function Offers() {
  const [list, setList] = useState<Offer[] | null>(null), [bad, setBad] = useState(false)
  useEffect(() => { authedFetch('/api/admin/offers').then(async (r) => { if (!r.ok) throw 0; setList((await r.json()).offers) }).catch(() => setBad(true)) }, [])
  const move = async (o: Offer, status: Offer['status']) => {
    setList((l) => l!.map((x) => (x.id === o.id ? { ...x, status } : x)))
    const r = await authedFetch('/api/admin/offers', { method: 'PATCH', body: JSON.stringify({ id: o.id, status }) })
    if (!r.ok) { toast.error('That was not saved.'); setList((l) => l!.map((x) => (x.id === o.id ? o : x))) }
  }
  return <div className="space-y-6"><div><h1 className="font-display text-4xl font-extrabold">Offers to help</h1><p className="text-muted-foreground">People who want to give skills, contacts, devices or time.</p></div>
    {bad && <p>Only an admin can see this page.</p>}{!list && !bad && <p className="text-muted-foreground">Loading…</p>}{list?.length === 0 && <p className="rounded-lg bg-card p-8 text-center text-muted-foreground">No offers yet. They arrive from “Not only money” on the home page.</p>}
    <ul className="space-y-3">{list?.map((o) => <li key={o.id} className="rounded-lg bg-card p-5 shadow-sm"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-display text-2xl font-extrabold">{o.way}</h2><p className="font-semibold">{o.name}{o.organisation ? `, ${o.organisation}` : ''}</p></div>
      <select aria-label={`Where this is with ${o.name}`} className="min-h-[44px] rounded-md border bg-background px-3 text-sm font-semibold" value={o.status} onChange={(e) => move(o, e.target.value as Offer['status'])}>{Object.entries(WORD).map(([k, w]) => <option key={k} value={k}>{w}</option>)}</select></div>
      <p className="mt-3 whitespace-pre-wrap">{o.offer}</p><p className="mt-3 text-sm">{o.email ? <a className="font-semibold underline" href={`mailto:${o.email}`}>{o.email}</a> : o.phone ? <a className="font-semibold underline" href={`tel:${o.phone}`}>{o.phone}</a> : 'No contact given'}<span className="text-muted-foreground">{o.createdAt ? `, ${new Date(o.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}` : ''}</span></p></li>)}</ul></div>
}
export default function Page() { return <ProtectedRoute><Offers /></ProtectedRoute> }
