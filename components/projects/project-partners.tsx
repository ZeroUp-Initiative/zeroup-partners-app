'use client'

import { useEffect, useState } from 'react'
import { subscribeCommunity } from '@/lib/community-data'

interface Entry { id: string; name: string; photo: string | null; total: number; first: number; say: string }
const FOUNDING = 5

/** Everyone who gave to this project, largest first. */
export function ProjectPartners({ projectId }: { projectId: string }) {
  const [list, setList] = useState<Entry[]>([]), [more, setMore] = useState(false)
  useEffect(() => subscribeCommunity(({ profiles, contributions }) => {
    const people = new Map(profiles.map((p) => [p.id, p])), m = new Map<string, Entry>()
    contributions.filter((c) => c.projectId === projectId && c.userId).forEach((c) => {
      const p = people.get(c.userId!), at = (c.date ?? c.createdAt)?.getTime() ?? Date.now(), x = m.get(c.userId!) ?? { id: c.userId!, name: `${p?.firstName ?? ''} ${p?.lastName ?? ''}`.trim() || c.userFullName || 'A partner', photo: p?.photoURL ?? null, total: 0, first: at, say: '' }
      x.total += c.amount; x.first = Math.min(x.first, at); if (c.message) x.say = c.message; m.set(x.id, x)
    })
    setList([...m.values()].sort((a, b) => b.total - a.total))
  }), [projectId])
  if (!list.length) return null
  const founding = new Set([...list].sort((a, b) => a.first - b.first).slice(0, FOUNDING).map((p) => p.id))
  return <section className="block"><h2>{list.length === 1 ? 'One partner so far' : `${list.length} partners`}</h2>
    <ol className="folks">{(more ? list : list.slice(0, 10)).map((p, i) => <li key={p.id}><span className="no">{i + 1}</span><span className="face">{p.photo ? <img src={p.photo} alt="" loading="lazy" /> : p.name.charAt(0).toUpperCase()}</span><div><b>{p.name}</b>{founding.has(p.id) && <small>One of the first {FOUNDING}</small>}{p.say && <small>&ldquo;{p.say}&rdquo;</small>}</div><span className="num">₦{p.total.toLocaleString('en-NG')}</span></li>)}</ol>
    {list.length > 10 && !more && <button type="button" className="link" onClick={() => setMore(true)}>Show all {list.length}</button>}</section>
}
