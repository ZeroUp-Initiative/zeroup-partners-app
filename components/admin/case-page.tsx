'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { doc, onSnapshot } from 'firebase/firestore'
import toast from 'react-hot-toast'
import { db } from '@/lib/firebase/client'
import { authedFetch } from '@/lib/authed-fetch'
import { uploadImage, validateImageFile } from '@/lib/image-upload'
import { ABOUT, SHARE, type About } from '@/lib/letters'
import { CHECKS, FROM, nextOf, notPublic, notReady, stepsOf, type Check } from '@/lib/cases'
import { PrivateFile } from '@/components/admin/private-file'
import type { EducationCase } from '@/lib/types'

const field = 'mt-1 w-full rounded-md border bg-background px-3 py-2 text-base font-normal'
const main = 'inline-flex min-h-[44px] items-center justify-center rounded-md bg-primary px-4 font-semibold text-primary-foreground disabled:opacity-50'
const plain = 'inline-flex min-h-[44px] items-center font-semibold underline underline-offset-4 disabled:opacity-50'
const naira = (n?: number) => `₦${Number(n || 0).toLocaleString('en-NG')}`
const day = (v: any) => (v?.toDate?.() ?? new Date(v ?? Date.now())).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
type Told = { email?: string; phone?: string; text?: string } | null
type Line = { id: string; name: string; amount: string }

/** One letter from the day it arrives to the day partners see what it did, one step at a time. */
export function CasePage({ c, onBack, onProject }: { c: EducationCase; onBack: () => void; onProject: () => void }) {
  const [busy, setBusy] = useState(false), [told, setTold] = useState<Told>(null), [open, setOpen] = useState(''), [who, setWho] = useState(''), [text, setText] = useState(''), [reply, setReply] = useState(''), [ending, setEnding] = useState<'' | 'info' | 'reject' | 'settle'>(''), [endText, setEndText] = useState('')
  const [lines, setLines] = useState<Line[]>([]), [L, setL] = useState({ title: '', who: '', say: '', ask: '' }), [yes, setYes] = useState(''), [work, setWork] = useState(''), [result, setResult] = useState(''), [photos, setPhotos] = useState<string[]>([]), [p, setP] = useState<any>(null)
  const steps = stepsOf(c), next = nextOf(c), over = !next, itself = (c.from ?? 'school') === 'school'
  useEffect(() => {
    setTold(null); setOpen(''); setLines(c.budgetItems?.length ? c.budgetItems.map((b) => ({ id: b.id, name: b.name, amount: String(b.amount) })) : [{ id: '1', name: '', amount: '' }])
    setL({ title: c.letter?.title || '', who: c.letter?.who || (c.share === 'yes' ? `${c.schoolName}, ${c.state}` : `A school in ${c.state}`), say: c.letter?.say || '', ask: c.letter?.ask || c.ask || '' })
  }, [c.id])
  useEffect(() => { setResult(c.outcomeNote || '') }, [c.id, c.outcomeNote])
  useEffect(() => { setP(null); if (c.projectId) return onSnapshot(doc(db, 'projects', c.projectId), (s) => setP(s.data() ?? null)) }, [c.projectId])

  async function send(body: Record<string, unknown>, done: string, path = 'step') {
    setBusy(true)
    try {
      const r = await authedFetch(`/api/admin/cases/${c.id}/${path}`, { method: 'POST', body: JSON.stringify(body) }), b = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(b.error)
      if (done) toast.success(done)
      if (b.sent) setTold(b.sent)
      return b as { url?: string; told?: number }
    } catch (e) { toast.error((e as Error).message || 'That was not saved. Please try again.'); return null } finally { setBusy(false) }
  }
  async function addPhotos(files: FileList | null) {
    setBusy(true)
    try { for (const f of Array.from(files ?? []).slice(0, 8)) { const v = validateImageFile(f); if (!v.valid || f.type === 'application/pdf') { toast.error(v.error || 'Please choose a photo.'); continue } const u = await uploadImage(f); setPhotos((x) => [...x, u].slice(0, 8)) } } catch { toast.error('A photo did not upload. Please try again.') } finally { setBusy(false) }
  }
  const total = lines.reduce((n, l) => n + (Number(l.amount) || 0), 0), locked = !!c.projectId || over
  const link = async () => { const b = await send({ do: 'link' }, ''); if (b?.url) await navigator.clipboard.writeText(b.url).then(() => toast.success('New private link copied. Send it only to them.'), () => prompt('Copy this private link', b.url)) }

  const body: Record<string, ReactNode> = {
    take: <><p>{c.handler ? `${c.handler.name} is looking after this.` : 'One person looks after each letter, so nobody is left waiting.'}</p>{!over && <button className={c.handler ? plain : main} disabled={busy} onClick={() => send({ do: 'take' }, 'You are looking after this one.')}>{c.handler ? 'Take it over' : 'I will take it'}</button>}</>,
    call: <><p>{c.isPrivate ? 'Call today. Follow the safeguarding policy, and call 112 if a child is in danger now.' : itself ? 'Ask what happened, since when, how many children, and what they have tried.' : 'Call the person who wrote. Then call the school, and do not say who wrote to us.'}</p>
      {!!c.calls?.length && <ul className="space-y-2">{c.calls.map((x, i) => <li key={i} className="rounded-md bg-secondary p-3"><b>{x.who}</b>, {day(x.at)}, by {x.by}<br />{x.text}</li>)}</ul>}
      {!over && <><label className="block font-semibold">Who did you speak to?<input className={field} value={who} onChange={(e) => setWho(e.target.value)} placeholder="Mrs Bello, head teacher" /></label><label className="block font-semibold">What did they say?<textarea className={field} rows={3} value={text} onChange={(e) => setText(e.target.value)} /></label><button className={main} disabled={busy} onClick={async () => { if (await send({ do: 'call', who, text }, 'Call saved.')) { setWho(''); setText('') } }}>Save this call</button></>}</>,
    check: <><p>Tick only what you know for yourself. Your name is saved beside each one.</p><ul>{(Object.keys(CHECKS) as Check[]).map((k) => <li key={k}><label className="flex min-h-[48px] cursor-pointer items-center gap-3 border-b py-2"><input type="checkbox" className="h-6 w-6 shrink-0 accent-[#a5173a]" checked={!!c.checks?.[k]} disabled={busy || locked} onChange={(e) => send({ do: 'check', check: k, on: e.target.checked }, '')} /><span>{CHECKS[k]}{c.checks?.[k] && <small className="block text-muted-foreground">{c.checks[k]}</small>}</span></label></li>)}</ul></>,
    cost: <><p>Use real prices from a seller or builder. Partners see this list, and the total becomes the goal.</p>
      <div className="space-y-2">{lines.map((l, i) => <div key={l.id} className="flex gap-2"><input aria-label={`What is needed, line ${i + 1}`} className={field} placeholder="Roofing sheets" disabled={locked} value={l.name} onChange={(e) => setLines(lines.map((x) => x.id === l.id ? { ...x, name: e.target.value } : x))} /><input aria-label={`Amount in naira, line ${i + 1}`} className={`${field} max-w-[9rem]`} inputMode="numeric" placeholder="₦" disabled={locked} value={l.amount} onChange={(e) => setLines(lines.map((x) => x.id === l.id ? { ...x, amount: e.target.value.replace(/\D/g, '').slice(0, 9) } : x))} />{lines.length > 1 && !locked && <button aria-label={`Remove line ${i + 1}`} className="min-h-[44px] px-2 text-xl" onClick={() => setLines(lines.filter((x) => x.id !== l.id))}>×</button>}</div>)}</div>
      <p className="font-bold">Total {naira(total)}</p>{!locked && <div className="flex flex-wrap items-center gap-5"><button className={main} disabled={busy} onClick={() => send({ do: 'cost', items: lines.filter((l) => l.name.trim() || l.amount) }, 'Cost saved.')}>Save the cost</button><button className={plain} onClick={() => setLines([...lines, { id: crypto.randomUUID(), name: '', amount: '' }])}>Add a line</button></div>}</>,
    verify: <><p>{notReady(c) || 'Everything above is done. Marking it as checked tells them the good news.'}</p>{!locked && c.status !== 'verified' && <button className={main} disabled={busy || !!notReady(c)} onClick={() => send({ do: 'verify' }, 'Marked as checked.')}>Mark it as checked</button>}</>,
    letter: c.share === 'no' ? <><p>They asked us to keep this private, so it cannot go on the website. If they change their mind when you speak to them, record it here.</p>{!locked && <button className={main} disabled={busy} onClick={() => send({ do: 'share' }, 'Saved. Now write the letter.')}>They said we can share it, without names</button>}</>
      : <><p>{c.letter?.state === 'approved' ? 'They agreed to this one. If you change it, we ask them again.' : c.letter?.state === 'asked' ? 'Waiting for them to say yes on their private page.' : c.letter?.state === 'changes' ? 'They want a change. Their message is below, under "Talk with them".' : 'Keep it in their own words. Never name a child.'}{!itself && ' Leave out the name of the person who wrote.'}</p>
        {([['title', 'Short title', 60, 'A roof for Primary 4'], ['who', 'Who it is from', 80, ''], ['say', 'The letter', 420, ''], ['ask', 'What would fix it', 160, '']] as const).map(([k, t, max, ph]) => <label key={k} className="block font-semibold">{t}{k === 'say' ? <textarea className={field} rows={5} maxLength={max} disabled={over} value={L[k]} onChange={(e) => setL({ ...L, [k]: e.target.value })} /> : <input className={field} maxLength={max} placeholder={ph} disabled={over} value={L[k]} onChange={(e) => setL({ ...L, [k]: e.target.value })} />}</label>)}
        {!over && <button className={main} disabled={busy} onClick={() => send({ do: 'ask', ...L }, 'Saved. They can read it and say yes on their page.')}>Ask them to agree</button>}
        {c.letter?.state === 'asked' && <div className="border-t pt-3"><label className="block font-semibold">Can&apos;t open the link? Read it to them on the phone. Who said yes?<input className={field} value={yes} onChange={(e) => setYes(e.target.value)} /></label><button className={`${main} mt-2`} disabled={busy} onClick={() => send({ do: 'agreed', text: yes }, 'Saved.')}>They said yes on the phone</button></div>}</>,
    project: c.projectId ? <><p>The project is open. ZeroUp Finance opens a separate fund for it within about half an hour.</p><p className="flex flex-wrap gap-x-6"><a className={plain} href={`/projects/${c.projectId}`} target="_blank" rel="noreferrer">See the project</a><a className={plain} href="/admin/home">Put it on the home page</a><a className={plain} href="https://finance.zeroupinitiative.org/projects" target="_blank" rel="noreferrer">Plan its spending in Finance</a></p></>
      : <><p>{notPublic(c) || `Ready. The goal starts at ${naira(c.estimatedCost)}. You check the words and photos before it goes public.`}</p><button className={main} disabled={busy || !!notPublic(c)} onClick={onProject}>Make it a project</button></>,
    work: <>{p && <><p><b>{naira(p.currentFunding)}</b> given, of {naira(p.fundingGoal)}</p><div className="h-3 overflow-hidden rounded-full bg-secondary"><div className="h-full bg-primary" style={{ width: `${Math.min(100, (p.currentFunding / p.fundingGoal) * 100 || 0)}%` }} /></div></>}
      <p>When the goal is reached, ask for the money in Finance, get the work done, and keep the receipts and photos.</p>{c.delivered ? <p className="rounded-md bg-secondary p-3">{day(c.delivered.at)}, {c.delivered.by}: {c.delivered.text}</p> : c.projectId && !over && <><label className="block font-semibold">What was done?<textarea className={field} rows={3} value={work} onChange={(e) => setWork(e.target.value)} placeholder="New roof fitted on Primary 4. Handed over to the head teacher." /></label><button className={main} disabled={busy} onClick={() => send({ do: 'delivered', text: work }, 'Saved.')}>The work is done</button></>}</>,
    outcome: over ? <p>{c.outcomeNote}</p> : <><p>{c.status === 'outcome_submitted' ? 'They told us how it ended. Read it, fix any mistakes, then show everyone who gave.' : 'Everyone who gave will read this. They can write it from their page, or you can write it here.'}</p><label className="block font-semibold">What changed?<textarea className={field} rows={4} value={result} onChange={(e) => setResult(e.target.value)} /></label>
      <label className="block font-semibold">Photos of the result<input type="file" accept="image/*" multiple className="mt-1 block w-full text-base font-normal" disabled={busy} onChange={(e) => addPhotos(e.target.files)} /></label>{!!photos.length && <div className="flex flex-wrap gap-2">{photos.map((u) => <button key={u} aria-label="Remove this photo" onClick={() => setPhotos(photos.filter((x) => x !== u))}><img src={u} alt="" className="h-20 w-20 rounded object-cover" /></button>)}</div>}
      <button className={main} disabled={busy || !c.delivered} onClick={async () => { const b = await send({ note: result, photos }, '', 'publish-outcome'); if (b) toast.success(b.told ? `Done. ${b.told} ${b.told === 1 ? 'partner' : 'partners'} told.` : 'Done. It is on the project page.') }}>Show partners what it did</button></>,
    settle: <p>{over ? c.outcomeNote : 'When the child is safe and the right people are handling it, close it below. It never goes on the website.'}</p>,
  }

  return <div className="mx-auto max-w-3xl space-y-6">
    <button className={plain} onClick={onBack}>All letters</button>
    <div><h1 className="font-display text-4xl font-extrabold leading-none">{c.schoolName}</h1><p className="mt-2">{ABOUT[c.about as About]?.[0] ?? 'Letter'}, {c.state}. From {FROM[c.from ?? 'school'].toLowerCase()}, {day(c.createdAt)}.</p></div>
    {c.isPrivate && <p className="rounded-md bg-beret p-4 font-semibold text-white">This is about a child&apos;s safety. It is private and can never go on the website. Call today.</p>}
    {c.status === 'needs_info' && <p className="rounded-md bg-wall-soft p-4"><b>Waiting for their answer.</b> You asked: {c.verificationNotes}</p>}
    {c.status === 'rejected' && <p className="rounded-md bg-secondary p-4"><b>We turned this down.</b> {c.verificationNotes}</p>}
    {told && <div className="rounded-md bg-poster-soft p-4">{told.email ? <p>We emailed them at {told.email}.</p> : <><p><b>{told.phone ? 'They left a phone number, so please send this yourself.' : 'The email did not go. Please send this yourself.'}</b></p><p className="my-2 break-words text-sm">{told.text}</p>{told.phone ? <a className={main} href={`https://wa.me/${told.phone}?text=${encodeURIComponent(told.text || '')}`} target="_blank" rel="noreferrer">Send it on WhatsApp</a> : <button className={main} onClick={() => navigator.clipboard.writeText(told.text || '').then(() => toast.success('Copied'), () => {})}>Copy the message</button>}</>}</div>}

    <section className="rounded-lg bg-card p-4 md:p-6"><h2 className="font-bold">What they wrote</h2><p className="mt-1 whitespace-pre-wrap">{c.narrative}</p>{c.ask && <p className="mt-2"><b>What would fix it:</b> {c.ask}</p>}<p className="mt-2 text-sm text-muted-foreground">May we share it? {!itself && c.share === 'anon' ? 'Yes, but without any names' : SHARE[c.share ?? 'no']}</p>{!!c.photos?.length && <div className="mt-3 grid gap-3 sm:grid-cols-2">{c.photos.map((u, i) => <PrivateFile key={u} src={u} alt={`Photo ${i + 1} they sent`} />)}</div>}
      <h2 className="mt-5 font-bold">Reach them</h2><p>{c.schoolContactName}</p><p className="flex flex-wrap gap-x-6">{c.contactPhone && <><a className={plain} href={`tel:${c.contactPhone}`}>{c.contactPhone}</a><a className={plain} href={`https://wa.me/${c.contactPhone.replace(/\D/g, '')}`} target="_blank" rel="noreferrer">WhatsApp</a></>}{c.contactEmail && <a className={plain} href={`mailto:${c.contactEmail}`}>{c.contactEmail}</a>}<button className={plain} disabled={busy} onClick={link}>Make them a new private link</button></p></section>

    <ol className="space-y-2" aria-label="The steps">{steps.map((s, i) => { const now = s.id === next?.id && c.status !== 'rejected', show = open ? open === s.id : now
      return <li key={s.id} className={`rounded-lg bg-card ${now ? 'ring-2 ring-primary' : ''}`}><button className="flex min-h-[56px] w-full items-center gap-3 px-4 text-left md:px-6" aria-expanded={show} onClick={() => setOpen(show ? 'none' : s.id)}><span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-bold ${s.done ? 'bg-poster' : now ? 'bg-primary text-primary-foreground' : 'bg-secondary'}`}>{s.done ? '✓' : i + 1}</span><span className="flex-1 font-semibold">{s.name}<span className="sr-only">{s.done ? ', done' : now ? ', next' : ''}</span></span>{now && <span className="text-sm">Next</span>}</button>{show && <div className="space-y-3 px-4 pb-5 md:px-6">{body[s.id]}</div>}</li> })}</ol>

    <section className="rounded-lg bg-card p-4 md:p-6"><h2 className="font-bold">Talk with them</h2><ul className="mt-2 space-y-2">{c.messages?.map((m, i) => <li key={i} className={`whitespace-pre-wrap rounded-md p-3 ${m.from === 'zeroup' ? 'ml-8 bg-poster-soft' : 'mr-8 bg-secondary'}`}><b>{m.from === 'zeroup' ? 'ZeroUp' : c.schoolContactName || 'They'}: </b>{m.text}</li>)}</ul>{!over && <><textarea aria-label="Write to them" placeholder="They read this on their private page" className={field} rows={2} value={reply} onChange={(e) => setReply(e.target.value)} /><button className={`${main} mt-2`} disabled={busy || reply.trim().length < 2} onClick={async () => { if (await send({ do: 'write', text: reply }, 'It is on their page.')) setReply('') }}>Send</button></>}</section>

    {!over && !c.projectId && <section className="rounded-lg bg-card p-4 md:p-6"><h2 className="font-bold">If it can&apos;t go on yet</h2><p className="flex flex-wrap gap-x-6">{([...(c.isPrivate ? [] : [['info', 'Ask them for something'], ['reject', 'Turn it down']]), ['settle', c.isPrivate ? 'Close it' : 'Solved without a project']] as ['info' | 'reject' | 'settle', string][]).map(([k, t]) => <button key={k} className={plain} aria-expanded={ending === k} onClick={() => { setEnding(ending === k ? '' : k); setEndText('') }}>{t}</button>)}</p>
      {ending && <><label className="block font-semibold">{ending === 'info' ? 'What do you need from them?' : ending === 'reject' ? 'Tell them why, kindly. They will read this.' : 'How did it end? Only admins read this.'}<textarea className={field} rows={3} value={endText} onChange={(e) => setEndText(e.target.value)} /></label><button className={`${main} mt-2`} disabled={busy} onClick={async () => { if (await send({ do: ending, text: endText }, 'Saved.')) { setEnding(''); setEndText('') } }}>{ending === 'info' ? 'Ask them' : ending === 'reject' ? 'Turn it down' : 'Close it'}</button></>}</section>}

    {!!c.log?.length && <section className="rounded-lg bg-card p-4 md:p-6"><h2 className="font-bold">What has happened</h2><ol className="mt-2">{[...c.log].reverse().map((l, i) => <li key={i} className="border-b py-2 last:border-0"><span className="text-sm text-muted-foreground">{day(l.at)}</span><br /><b>{l.by}</b> {l.what}</li>)}</ol></section>}
  </div>
}
