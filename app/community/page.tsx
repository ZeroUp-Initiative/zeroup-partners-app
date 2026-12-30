'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import ProtectedRoute from '@/components/auth/protected-route'
import Header from '@/components/layout/header'
import { PartnerFlierModal } from '@/components/partner-flier-card'
import { useAuth } from '@/contexts/auth-context'
import { subscribeCommunity, type CommunityData } from '@/lib/community-data'
import '@/components/site/site.css'

const naira = (n: number) => `₦${Number(n || 0).toLocaleString('en-NG')}`
const monthOf = (d: Date) => d.toLocaleDateString('en-CA').slice(0, 7)
const nameOf = (m: string, o: Intl.DateTimeFormatOptions = { month: 'long', year: 'numeric' }) => new Date(`${m}-15T12:00:00`).toLocaleDateString('en-GB', o)
const Face = ({ name, photo }: { name: string; photo?: string | null }) => <span className="face">{photo ? <img src={photo} alt="" loading="lazy" /> : name.charAt(0).toUpperCase()}</span>

/** Everyone who gives, the partner of the month, and the latest gifts, on one page. */
function Community() {
  const { user } = useAuth(), [data, setData] = useState<CommunityData | null>(null), [failed, setFailed] = useState(false), [month, setMonth] = useState(''), [more, setMore] = useState(false)
  useEffect(() => subscribeCommunity(setData, () => setFailed(true)), [])
  const v = useMemo(() => {
    if (!data) return null
    // Organisation accounts are not ranked beside people.
    const people = new Map(data.profiles.map((p) => [p.id, p])), gifts = data.contributions.filter((g) => !g.userId || people.get(g.userId)?.kind !== 'organization').map((g) => ({ ...g, at: g.date ?? g.createdAt }))
    const nameFor = (id: string | null, saved: string) => { const p = id ? people.get(id) : null; return `${p?.firstName ?? ''} ${p?.lastName ?? ''}`.trim() || saved || 'A partner' }
    const rank = (list: typeof gifts) => { const m = new Map<string, { id: string; name: string; photo: string | null; total: number }>(); list.forEach((g) => { if (!g.userId) return; const x = m.get(g.userId) ?? { id: g.userId, name: nameFor(g.userId, g.userFullName), photo: people.get(g.userId)?.photoURL ?? null, total: 0 }; x.total += g.amount; m.set(g.userId, x) }); return [...m.values()].sort((a, b) => b.total - a.total) }
    const months = [...new Set(gifts.flatMap((g) => g.userId && g.at ? [monthOf(g.at)] : []))].sort().reverse().slice(0, 12)
    return { months, rank, gifts, all: rank(gifts), total: gifts.reduce((n, g) => n + g.amount, 0), latest: [...gifts].sort((a, b) => (b.at?.getTime() ?? 0) - (a.at?.getTime() ?? 0)).slice(0, 8).map((g) => ({ ...g, name: nameFor(g.userId, g.userFullName) })) }
  }, [data])
  const at = month || v?.months[0] || '', inMonth = v && at !== 'all' ? v.rank(v.gifts.filter((g) => g.at && monthOf(g.at) === at)) : v?.all ?? [], top = at !== 'all' ? inMonth[0] : undefined, me = inMonth.findIndex((p) => p.id === user?.uid)
  return <div className="min-h-screen bg-editorial-cream"><Header title="Community" subtitle="Everyone who gives" />
    <main className="zp"><div className="wrap slim">
      <h1 className="mid">{v ? <>{v.all.length} people have given {naira(v.total)}.</> : failed ? 'We could not load this.' : 'One moment…'}</h1>
      {failed && !v && <p className="lead" style={{ marginTop: 14 }}>Check your connection. It will try again by itself.</p>}
      {v && v.months.length > 0 && <>
        <div className="row pickmonth"><label className="t" htmlFor="month">Show</label><select className="in" id="month" value={at} onChange={(e) => { setMonth(e.target.value); setMore(false) }}>{v.months.map((m) => <option key={m} value={m}>{nameOf(m)}</option>)}<option value="all">All time</option></select></div>
        {top && <section className="month"><Face name={top.name} photo={top.photo} /><div><p>Partner of the month, {nameOf(at)}</p><h2>{top.name}</h2><p><b>{naira(top.total)}</b> given</p></div>
          <PartnerFlierModal variant="top-partner" trigger={<button type="button" className="btn ink">{top.id === user?.uid ? 'Share your card' : 'Share their card'}</button>} partner={{ name: top.name, amount: top.total, photoURL: top.photo || undefined, month: nameOf(at, { month: 'long' }), year: Number(at.slice(0, 4)) }} /></section>}
        <section className="block"><h2>{at === 'all' ? 'Everyone, all time' : 'Everyone that month'}</h2>{me >= 0 && <p className="lead" style={{ marginTop: 10 }}>You are number {me + 1} of {inMonth.length}.</p>}
          <ol className="folks">{(more ? inMonth : inMonth.slice(0, 10)).map((p, i) => <li key={p.id} className={p.id === user?.uid ? 'you' : ''}><span className="no">{i + 1}</span><Face name={p.name} photo={p.photo} /><b>{p.name}{p.id === user?.uid && ' (you)'}</b><span className="num">{naira(p.total)}</span></li>)}</ol>
          {inMonth.length > 10 && !more && <button type="button" className="link" onClick={() => setMore(true)}>Show all {inMonth.length}</button>}</section>
        <section className="block"><h2>Latest gifts</h2><ul className="gifts">{v.latest.map((g) => <li key={g.id}><div><b>{g.name}</b><span>{!g.projectId || g.projectId === 'general' ? "Where it's needed most" : g.projectTitle}</span>{g.message && <span>&ldquo;{g.message}&rdquo;</span>}</div><div><b>{naira(g.amount)}</b><small>{g.at?.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</small></div></li>)}</ul></section>
        <p className="block"><Link className="link" href="/badges">See your badges</Link></p></>}
    </div></main></div>
}
export default function Page() { return <ProtectedRoute><Community /></ProtectedRoute> }
