'use client'

import { useEffect, useMemo, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { collection, doc, onSnapshot, serverTimestamp, writeBatch } from 'firebase/firestore'
import toast from 'react-hot-toast'
import ProtectedRoute from '@/components/auth/protected-route'
import { useAuth } from '@/contexts/auth-context'
import { db } from '@/lib/firebase/client'
import { uploadImage, validateImageFile } from '@/lib/image-upload'
import { COLORS, FILL, type FillKind, type HomeProject, type Poster, type PosterColor } from '@/lib/fill'
import { Icon, PosterCard } from '@/components/site/poster'
import '@/components/site/site.css'

type P = { id: string; title: string; description?: string; status: string; fundingGoal: number; currentFunding: number; poster?: Poster }
const naira = (n: number) => `₦${Number(n || 0).toLocaleString('en-NG')}`
const blank = { id: '', title: '', line: '', kind: 'bags' as FillKind, unit: FILL.bags[2] as string, count: '', goal: '', until: '', color: 'teal' as PosterColor, photo: '', lead: false, isEvent: false, starts: '', ends: '', place: '' }
type Form = typeof blank
const formOf = (p: P): Form => ({ id: p.id, title: p.title, line: p.poster?.line || (p.description || '').slice(0, 140), kind: p.poster?.kind || 'naira', unit: p.poster?.unit || '', count: String(p.poster?.count || ''), goal: String(p.fundingGoal || ''), until: p.poster?.until || '', color: p.poster?.color || 'teal', photo: p.poster?.photo || '', lead: !!p.poster?.lead, isEvent: !!p.poster?.event, starts: p.poster?.event?.starts || '', ends: p.poster?.event?.ends || '', place: p.poster?.event?.place || '' })
const counted = (k: FillKind) => k !== 'naira' && k !== 'photo'

function Editor({ start, all, close }: { start: Form; all: P[]; close: () => void }) {
  const { user } = useAuth(), [f, setF] = useState(start), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const set = (x: Partial<Form>) => { setF((v) => ({ ...v, ...x })); setErr('') }, goal = Number(f.goal) || 0, count = Number(f.count) || 0
  const raised = all.find((p) => p.id === f.id)?.currentFunding || 0, share = f.id ? (goal ? Math.min(1, raised / goal) : 0) : 0.3
  const look: HomeProject = { id: 'x', title: f.title, line: f.line, kind: f.kind, unit: f.unit, goal: counted(f.kind) ? count || 40 : goal || 100000, have: Math.floor((counted(f.kind) ? count || 40 : goal || 100000) * share), color: f.color, photo: f.photo || null, event: null }
  async function photo(file?: File) {
    if (!file) return
    const v = validateImageFile(file); if (!v.valid || file.type === 'application/pdf') return setErr(v.error || 'Please choose a picture.')
    setBusy(true); try { set({ photo: await uploadImage(file) }) } catch { setErr('The picture did not upload. Please try again.') } finally { setBusy(false) }
  }
  async function save(e: FormEvent) {
    e.preventDefault()
    const bad = f.title.trim().length < 3 ? 'Give it a name.' : f.line.trim().length < 5 ? 'Add one sentence.' : !(goal >= 1000) ? 'How much money does it need in all?' : counted(f.kind) && !(count >= 1) ? `How many ${f.unit || 'of them'} does that money pay for?` : ['own', 'photo'].includes(f.kind) && !f.photo ? 'Choose the picture.' : f.isEvent && f.ends && f.starts && f.ends < f.starts ? 'It ends before it starts.' : ''
    if (bad) return setErr(bad)
    setBusy(true)
    const poster: Poster = { show: true, lead: f.lead, line: f.line.trim(), kind: f.kind, unit: f.unit.trim(), count, color: f.color, photo: f.photo, until: f.until, ...(f.isEvent ? { event: { starts: f.starts, ends: f.ends || f.starts, place: f.place.trim() } } : {}) }
    try {
      const batch = writeBatch(db)
      if (f.lead) all.filter((p) => p.poster?.lead && p.id !== f.id).forEach((p) => batch.update(doc(db, 'projects', p.id), { 'poster.lead': false }))
      if (f.id) batch.update(doc(db, 'projects', f.id), { title: f.title.trim(), fundingGoal: goal, poster, updatedAt: serverTimestamp() })
      else batch.set(doc(collection(db, 'projects')), { title: f.title.trim(), description: f.line.trim(), fundingGoal: goal, currentFunding: 0, status: 'open', category: 'Education', ownedByZeroUp: true, imageUrl: f.photo, submittedBy: user?.uid, submittedByName: 'ZeroUp Admin', poster, createdAt: serverTimestamp() })
      await batch.commit(); toast.success(f.id ? 'Saved. The home page changes within a minute.' : 'It is on the home page within a minute. Finance opens its fund within half an hour.', { duration: 7000 }); close()
    } catch (x) { console.error(x); setErr('That was not saved. Please try again.') } finally { setBusy(false) }
  }
  const groups = [...new Set(Object.values(FILL).map((k) => k[0]))]
  return <div className="zp overflow-hidden rounded-xl bg-white shadow-sm"><div className="ed"><form noValidate onSubmit={save}><h2>{f.id ? 'Change this project' : 'Put a project on the home page'}</h2>
    <div className="row"><label className="t" htmlFor="e-title">Name</label><input className="in" id="e-title" maxLength={60} value={f.title} onChange={(e) => set({ title: e.target.value })} /></div>
    <div className="row"><label className="t" htmlFor="e-line">One sentence about it</label><textarea className="in" id="e-line" maxLength={160} value={f.line} onChange={(e) => set({ line: e.target.value })} /></div>
    <div className="row"><label className="t" htmlFor="e-goal">Money it needs, in naira</label><input className="in" id="e-goal" inputMode="numeric" value={f.goal} onChange={(e) => set({ goal: e.target.value.replace(/\D/g, '').slice(0, 11) })} />{goal > 0 && <p className="hint">{naira(goal)}{counted(f.kind) && count > 0 ? `. That is ${naira(Math.round(goal / count))} for each one` : ''}</p>}</div>
    <fieldset><legend>What fills up as partners join?</legend><div className="kinds">{groups.map((g) => <div key={g} className="grp"><p>{g}</p><div>{(Object.keys(FILL) as FillKind[]).filter((k) => FILL[k][0] === g).map((k) => <label key={k}><input type="radio" name="kind" value={k} checked={f.kind === k} onChange={() => set({ kind: k, unit: FILL[k][2] })} /><Icon d={FILL[k][3]} /><span>{FILL[k][1]}</span></label>)}</div></div>)}</div></fieldset>
    {(['own', 'photo'].includes(f.kind) || f.isEvent) && <div className="row"><label className="t" htmlFor="e-photo">{f.photo ? 'Choose another picture' : 'Choose the picture'}</label><input className="in" id="e-photo" type="file" accept="image/*" onChange={(e) => photo(e.target.files?.[0])} /></div>}
    {counted(f.kind) && <div className="two row"><div><label className="t" htmlFor="e-count">How many in all?</label><input className="in" id="e-count" inputMode="numeric" value={f.count} onChange={(e) => set({ count: e.target.value.replace(/\D/g, '').slice(0, 7) })} /></div><div><label className="t" htmlFor="e-unit">What do we call them?</label><input className="in" id="e-unit" maxLength={30} value={f.unit} onChange={(e) => set({ unit: e.target.value })} /></div></div>}
    <fieldset><legend>Poster colour</legend><div className="sw">{(Object.keys(COLORS) as PosterColor[]).map((c) => <label key={c} className={`c-${c}`}><input type="radio" name="color" aria-label={COLORS[c]} checked={f.color === c} onChange={() => set({ color: c })} /></label>)}</div></fieldset>
    <div className="row"><label className="t" htmlFor="e-until">Last day on the home page, if it has one</label><input className="in" id="e-until" type="date" value={f.until} onChange={(e) => set({ until: e.target.value })} /></div>
    <label className="chk"><input type="checkbox" checked={f.lead} onChange={(e) => set({ lead: e.target.checked })} />Make it the main project</label>
    <label className="chk"><input type="checkbox" checked={f.isEvent} onChange={(e) => set({ isEvent: e.target.checked })} />It is a summit or event, with dates</label>
    {f.isEvent && <><div className="two row"><div><label className="t" htmlFor="e-s">First day</label><input className="in" id="e-s" type="date" value={f.starts} onChange={(e) => set({ starts: e.target.value })} /></div><div><label className="t" htmlFor="e-e">Last day</label><input className="in" id="e-e" type="date" value={f.ends} onChange={(e) => set({ ends: e.target.value })} /></div></div><div className="row"><label className="t" htmlFor="e-p">Where</label><input className="in" id="e-p" placeholder="Calabar, Cross River" value={f.place} onChange={(e) => set({ place: e.target.value })} /></div><p className="hint">Its place on the page follows these dates: the invitation, then “Happening now”, then the thank-you for 30 days.</p></>}
    <p className="err" role="alert">{err}</p><div className="foot"><button className="btn" disabled={busy}>{busy ? 'One moment…' : f.id ? 'Save' : 'Put it on the home page'}</button><button type="button" className="link" onClick={close}>Cancel</button></div></form>
    <div className="see"><b>How it will look</b><PosterCard p={look} /><p className="hint" style={{ color: 'var(--ink)' }}>{f.id ? `This shows the ${naira(raised)} raised so far.` : 'The filled part here is only an example. It starts empty and fills as gifts are approved.'} The colours and spacing are fixed, so every project looks right.</p></div></div></div>
}

function HomeAdmin() {
  const { user } = useAuth(), [all, setAll] = useState<P[] | null>(null), [edit, setEdit] = useState<Form | null>(null)
  useEffect(() => onSnapshot(collection(db, 'projects'), (s) => setAll(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<P, 'id'>) })))), [])
  const open = useMemo(() => (all ?? []).filter((p) => p.status === 'open'), [all]), on = open.filter((p) => p.poster?.show), off = open.filter((p) => !p.poster?.show), done = (all ?? []).filter((p) => ['fully-funded', 'closed'].includes(p.status))
  if (user?.role !== 'admin') return <p>You do not have permission to view this page.</p>
  const hide = async (p: P, show: boolean) => { const b = writeBatch(db); b.update(doc(db, 'projects', p.id), { 'poster.show': show, ...(show ? {} : { 'poster.lead': false }) }); await b.commit().then(() => toast.success(show ? 'Back on the home page.' : 'Taken off the home page.'), () => toast.error('That was not saved.')) }
  const row = (p: P) => <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-card p-4 shadow-sm"><div className="min-w-0"><p className="font-display text-2xl font-extrabold leading-tight">{p.title}</p><p className="text-sm text-muted-foreground">{p.poster?.lead ? 'Main project. ' : ''}{naira(p.currentFunding)} of {naira(p.fundingGoal)}</p></div>
    <div className="flex gap-2">{p.poster ? <button className="min-h-[44px] px-3 text-sm font-semibold underline" onClick={() => hide(p, !p.poster!.show)}>{p.poster.show ? 'Take it off' : 'Put it back'}</button> : null}<button className="min-h-[44px] rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground" onClick={() => { setEdit(formOf(p)); scrollTo(0, 0) }}>{p.poster ? 'Change' : 'Make its poster'}</button></div></li>
  return <div className="space-y-8"><div className="flex flex-wrap items-end justify-between gap-4"><div><h1 className="font-display text-4xl font-extrabold">Home page</h1><p className="text-muted-foreground">One main project, and up to four posters beside it.</p></div>{!edit && <div className="flex gap-3"><Link href="/" className="inline-flex min-h-[44px] items-center px-2 text-sm font-semibold underline">See the home page</Link><button className="min-h-[44px] rounded-md bg-primary px-5 font-semibold text-primary-foreground" onClick={() => setEdit(blank)}>Add a project</button></div>}</div>
    {edit && <Editor key={edit.id || 'new'} start={edit} all={all ?? []} close={() => setEdit(null)} />}
    <section><h2 className="font-display text-2xl font-extrabold">On the home page now</h2>{on.length ? <ul className="mt-3 space-y-3">{on.map(row)}</ul> : <p className="mt-2 text-muted-foreground">Nothing yet, so the summit invitation is shown.</p>}</section>
    {off.length > 0 && <section><h2 className="font-display text-2xl font-extrabold">Open, but not on the home page</h2><ul className="mt-3 space-y-3">{off.map(row)}</ul></section>}
    {done.length > 0 && <section><h2 className="font-display text-2xl font-extrabold">In the report card</h2><p className="text-muted-foreground">A project moves here by itself when it is fully funded.</p><ul className="mt-3 list-disc pl-5">{done.map((p) => <li key={p.id}>{p.title}, {naira(p.currentFunding)}</li>)}</ul></section>}</div>
}
export default function Page() { return <ProtectedRoute><HomeAdmin /></ProtectedRoute> }
