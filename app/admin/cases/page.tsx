"use client"

import { useEffect, useState } from "react"
import { collection, onSnapshot, orderBy, query } from "firebase/firestore"
import { db } from "@/lib/firebase/client"
import { CasePage } from "@/components/admin/case-page"
import { ConvertCaseModal } from "@/components/cases/convert-case-modal"
import { ABOUT, type About } from "@/lib/letters"
import { FROM, nextOf } from "@/lib/cases"
import type { EducationCase } from "@/lib/types"

const GROUPS = [['todo', 'To do'], ['wait', 'Waiting for them'], ['give', 'Partners giving'], ['done', 'Finished']] as const
type Group = (typeof GROUPS)[number][0]
const groupOf = (c: EducationCase): Group => ['closed', 'rejected'].includes(c.status) ? 'done' : c.status === 'needs_info' || (nextOf(c)?.id === 'letter' && c.letter?.state === 'asked') ? 'wait' : c.status === 'published' && !c.delivered ? 'give' : 'todo'

/** Every letter, sorted by what it is waiting for. */
export default function LettersPage() {
  const [cases, setCases] = useState<EducationCase[] | null>(null), [failed, setFailed] = useState(false), [group, setGroup] = useState<Group>('todo'), [openId, setOpenId] = useState<string | null>(null), [convert, setConvert] = useState<EducationCase | null>(null), [find, setFind] = useState('')
  useEffect(() => onSnapshot(query(collection(db, "cases"), orderBy("createdAt", "desc")), (s) => setCases(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<EducationCase, 'id'>) }))), () => setFailed(true)), [])
  // A notification opens one letter directly, and the back button returns to the list.
  useEffect(() => { const read = () => setOpenId(new URLSearchParams(location.search).get('open')); read(); addEventListener('popstate', read); return () => removeEventListener('popstate', read) }, [])
  const show = (id: string | null) => { history.pushState(null, '', id ? `?open=${id}` : location.pathname); setOpenId(id); scrollTo(0, 0) }
  const c = cases?.find((x) => x.id === openId)

  if (failed) return <p>The letters did not load. Please refresh the page.</p>
  if (!cases) return <p>Opening the letters…</p>
  if (openId && !c) return <p>This letter is not here. <button className="min-h-[44px] font-semibold underline" onClick={() => show(null)}>See all letters</button></p>
  if (c) return <><CasePage c={c} onBack={() => show(null)} onProject={() => setConvert(c)} /><ConvertCaseModal educationCase={convert} onOpenChange={(o) => !o && setConvert(null)} onConverted={() => setConvert(null)} /></>

  const q = find.trim().toLowerCase(), list = cases.filter((x) => q ? `${x.schoolName} ${x.state} ${x.title} ${x.schoolContactName}`.toLowerCase().includes(q) : groupOf(x) === group).sort((a, b) => Number(!!b.isPrivate) - Number(!!a.isPrivate))
  return <div className="mx-auto max-w-3xl space-y-5">
    <div><h1 className="font-display text-4xl font-extrabold">Letters</h1><p className="text-muted-foreground">From schools, parents, teachers and students. Open one and follow the steps.</p></div>
    <div className="flex flex-wrap gap-2" role="group" aria-label="Show">{GROUPS.map(([k, t]) => <button key={k} aria-pressed={group === k && !q} onClick={() => { setGroup(k); setFind('') }} className={`min-h-[44px] rounded-md border px-4 font-semibold ${group === k && !q ? 'bg-primary text-primary-foreground' : 'bg-card'}`}>{t} ({cases.filter((x) => groupOf(x) === k).length})</button>)}</div>
    {cases.length > 8 && <input aria-label="Find a letter" placeholder="Find a school, state or person" className="w-full rounded-md border bg-card px-3 py-2.5 text-base" value={find} onChange={(e) => setFind(e.target.value)} />}
    {!list.length && <p className="rounded-lg bg-card p-6">{q ? 'Nothing matches that.' : group === 'todo' ? 'Nothing is waiting for you.' : 'Nothing here yet.'}</p>}
    <ul className="space-y-3">{list.map((x) => { const n = nextOf(x); return <li key={x.id}><button onClick={() => show(x.id)} className="w-full rounded-lg bg-card p-4 text-left hover:ring-2 hover:ring-primary md:p-5">
      {x.isPrivate && <span className="mb-2 inline-block rounded bg-beret px-2 py-0.5 text-sm font-semibold text-white">A child&apos;s safety. Private.</span>}
      <span className="block text-lg font-bold">{x.schoolName}</span><span className="block text-muted-foreground">{ABOUT[x.about as About]?.[0] ?? 'Letter'}, {x.state}. From {FROM[x.from ?? 'school'].toLowerCase()}.</span>
      <span className="mt-2 block">{n ? <>Next: <b>{n.name}</b></> : x.status === 'rejected' ? 'Turned down' : 'Finished'}{x.handler && <span className="text-muted-foreground">. With {x.handler.name}</span>}</span></button></li> })}</ul>
  </div>
}
