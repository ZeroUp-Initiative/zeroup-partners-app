'use client'

import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { authedFetch } from '@/lib/authed-fetch'
import { ABOUT, SHARE, type About } from '@/lib/letters'
import { PrivateFile } from '@/components/admin/private-file'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import type { EducationCase } from '@/lib/types'

const field = 'mt-1 w-full rounded-md border bg-background px-3 py-2 text-base'
const main = 'min-h-[44px] rounded-md bg-primary px-4 font-semibold text-primary-foreground disabled:opacity-60'

/** Everything about a school that wrote to us: how to reach it, what it said, the talk so far, and its public letter. */
export function LetterPanel({ c, onClose }: { c: EducationCase | null; onClose: () => void }) {
  const [text, setText] = useState(''), [busy, setBusy] = useState(false), [L, setL] = useState({ title: '', who: '', say: '', ask: '' })
  useEffect(() => { if (c) { setText(''); setL({ title: c.letter?.title || '', who: c.letter?.who || (c.share === 'yes' ? `${c.schoolName}, ${c.state}` : `A school in ${c.state}`), say: c.letter?.say || '', ask: c.letter?.ask || c.ask || '' }) } }, [c?.id])
  if (!c) return null
  const send = async (body: object, done: string) => {
    setBusy(true)
    try { const r = await authedFetch(`/api/admin/cases/${c.id}/letter`, { method: 'POST', body: JSON.stringify(body) }), b = await r.json().catch(() => ({})); if (!r.ok) throw new Error(b.error); if (done) toast.success(done); return b as { key?: string } } catch (e) { toast.error((e as Error).message || 'That was not saved.'); return null } finally { setBusy(false) }
  }
  const secret = c.isPrivate || c.share === 'no', phone = c.contactPhone?.replace(/\D/g, '')
  const link = async () => { const b = await send({ do: 'link' }, ''); if (b?.key) { const url = `${location.origin}/track#${b.key}`; await navigator.clipboard.writeText(url).then(() => toast.success('New private link copied. Send it only to the school.'), () => prompt('Copy this private link', url)) } }
  return <Dialog open onOpenChange={(o) => !o && onClose()}><DialogContent className="max-h-[88vh] max-w-2xl overflow-y-auto"><DialogHeader><DialogTitle className="font-display text-3xl font-extrabold">{c.schoolName}</DialogTitle><DialogDescription>{ABOUT[c.about as About]?.[0] ?? 'School case'}, {c.state}</DialogDescription></DialogHeader>
    {c.isPrivate && <p className="rounded-md bg-beret p-4 font-semibold text-white">This is about a child&apos;s safety. It is private and can never go on the website. Call the school today. Follow the safeguarding policy, and call 112 if a child is in danger now.</p>}
    <section><h3 className="font-bold">Reach them</h3><p>{c.schoolContactName}</p><p className="flex flex-wrap gap-x-5">{c.contactPhone && <><a className="inline-flex min-h-[44px] items-center font-semibold underline" href={`tel:${c.contactPhone}`}>{c.contactPhone}</a><a className="inline-flex min-h-[44px] items-center font-semibold underline" href={`https://wa.me/${phone}`} target="_blank" rel="noreferrer">WhatsApp</a></>}{c.contactEmail && <a className="inline-flex min-h-[44px] items-center font-semibold underline" href={`mailto:${c.contactEmail}`}>{c.contactEmail}</a>}<button className="inline-flex min-h-[44px] items-center font-semibold underline" disabled={busy} onClick={link}>Make them a new private link</button></p></section>
    <section><h3 className="font-bold">What they wrote</h3><p className="whitespace-pre-wrap">{c.narrative}</p>{c.ask && <p className="mt-2"><b>What would fix it:</b> {c.ask}</p>}<p className="mt-2 text-sm text-muted-foreground">May we share it? {SHARE[c.share ?? 'no']}</p>{!!c.photos?.length && <div className="mt-3 grid gap-3 sm:grid-cols-2">{c.photos.map((p, i) => <PrivateFile key={p} src={p} alt={`Photo ${i + 1} from the school`} />)}</div>}</section>
    <section><h3 className="font-bold">Talk with the school</h3><ul className="mt-2 space-y-2">{c.messages?.map((m, i) => <li key={i} className={`whitespace-pre-wrap rounded-md p-3 ${m.from === 'zeroup' ? 'ml-8 bg-poster-soft' : 'mr-8 bg-secondary'}`}><b>{m.from === 'zeroup' ? 'ZeroUp' : 'The school'}: </b>{m.text}</li>)}</ul><textarea aria-label="Write to the school" placeholder="They read this on their private page" className={field} rows={2} value={text} onChange={(e) => setText(e.target.value)} /><button className={`${main} mt-2`} disabled={busy || text.trim().length < 2} onClick={async () => { if (await send({ do: 'write', text }, 'Sent to their page.')) setText('') }}>Send</button></section>
    {secret ? <p className="rounded-md bg-secondary p-4">The school asked us to keep this private, so there is no public letter.</p> : <section className="space-y-3"><div><h3 className="font-bold">Their public letter</h3><p className="text-sm text-muted-foreground">{c.letter?.state === 'approved' ? 'The school agreed to this one. Changing it asks them again and takes it off the home page until they answer.' : c.letter?.state === 'asked' ? 'Waiting for the school to say yes on its page.' : c.letter?.state === 'changes' ? 'The school asked for a change. See the talk above.' : 'Keep it in their own words. Nothing goes up until the school says yes. Never name a child.'}</p></div>
      <label className="block font-semibold">Short title<input className={field} maxLength={60} placeholder="A roof for Primary 4" value={L.title} onChange={(e) => setL({ ...L, title: e.target.value })} /></label><label className="block font-semibold">Who it is from<input className={field} maxLength={80} value={L.who} onChange={(e) => setL({ ...L, who: e.target.value })} /></label><label className="block font-semibold">The letter<textarea className={field} rows={5} maxLength={420} value={L.say} onChange={(e) => setL({ ...L, say: e.target.value })} /></label><label className="block font-semibold">What would fix it<input className={field} maxLength={160} value={L.ask} onChange={(e) => setL({ ...L, ask: e.target.value })} /></label><button className={main} disabled={busy} onClick={() => send({ do: 'ask', ...L }, 'Saved. The school sees it on its page and can say yes there.')}>Ask the school to agree</button></section>}
  </DialogContent></Dialog>
}
