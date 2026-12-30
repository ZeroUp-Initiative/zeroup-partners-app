'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { addDoc, collection, serverTimestamp, Timestamp } from 'firebase/firestore'
import { db } from '@/lib/firebase/client'
import { authedFetch } from '@/lib/authed-fetch'
import { useAuth } from '@/contexts/auth-context'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { validateImageFile } from '@/lib/image-upload'
import { getStoredRef } from '@/lib/referral'
import { PartnerFlierCard } from '@/components/partner-flier-card'
import '@/components/site/site.css'

export interface GiveProject { id: string; title: string; imageUrl?: string }
interface ContributeDialogProps {
  project: GiveProject | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
  /** Lets the partner choose what the gift is for. */
  choices?: GiveProject[]
  /** Fills in and locks the amount, for paying everything a case still needs. */
  presetAmount?: number
  /** Marks the gift as paying for the whole case, shown on the project page once approved. */
  soloSponsor?: boolean
}
type Bank = { accountNumber: string; bankName: string; accountName: string }
const AMOUNTS = [2000, 5000, 10000, 25000], GENERAL: GiveProject = { id: 'general', title: "Where it's needed most" }
const naira = (n: number) => `₦${n.toLocaleString('en-NG')}`
const today = () => new Date().toLocaleDateString('en-CA')

/** The signed-in giving window: how much, where to send it, and the proof. */
export function ContributeDialog({ project, open, onOpenChange, onSuccess, choices, presetAmount, soloSponsor }: ContributeDialogProps) {
  const { user } = useAuth()
  const [forId, setForId] = useState('general'), [pick, setPick] = useState(''), [other, setOther] = useState(''), [date, setDate] = useState(today()), [message, setMessage] = useState(''), [file, setFile] = useState<File | null>(null)
  const [bank, setBank] = useState<Bank | null | 'none'>(null), [copied, setCopied] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [given, setGiven] = useState(0)
  const target = choices ? choices.find((c) => c.id === forId) ?? GENERAL : project ?? GENERAL, general = target.id === 'general', amount = presetAmount || Number(pick === 'other' ? other : pick)

  useEffect(() => {
    if (!open) return
    setForId('general'); setPick(''); setOther(''); setDate(today()); setMessage(''); setFile(null); setErr(''); setGiven(0)
    fetch('/api/settings/payment').then((r) => r.json()).then((b) => setBank(b?.accountNumber ? b : 'none')).catch(() => setBank('none'))
  }, [open])

  async function submit(e: FormEvent) {
    e.preventDefault(); if (busy || !user) return
    const file_ = file, bad = !(amount > 0) ? 'Choose how much.' : !file_ ? 'Add your proof of payment, so we can match it to you.' : validateImageFile(file_, 10).error || ''
    setErr(bad); if (bad || !file_) return
    setBusy(true)
    try {
      const form = new FormData(); form.set('proof', file_)
      const up = await authedFetch('/api/gifts/proof', { method: 'POST', body: form }), kept = await up.json().catch(() => ({}))
      if (!up.ok || !kept.url) { setErr(kept.error || 'Your proof did not upload. Please try again.'); return }
      const proofURL: string = kept.url, name = `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Partner', when = new Date(`${date || today()}T12:00:00`), projectTitle = general ? 'General Contribution' : target.title, description = general ? 'General contribution' : `Contribution to project: ${target.title}`
      await addDoc(collection(db, 'payments'), {
        userId: user.uid, userFirstName: user.firstName || '', userLastName: user.lastName || '', userFullName: name, userEmail: user.email || '',
        amount, date: Timestamp.fromDate(when), description, projectId: target.id, projectTitle, proofURL, status: 'pending', referrerDreamerId: getStoredRef() || null, createdAt: serverTimestamp(), message: message.trim() || null, isSoloSponsor: !!soloSponsor,
      })
      const shown = when.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), mail = (body: object) => authedFetch('/api/email', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => {})
      if (user.email) mail({ to: user.email, type: 'contribution_submitted', data: { name: user.firstName || 'Partner', amount, description, date: shown } })
      mail({ type: 'admin_contribution_submitted', data: { partnerName: name, partnerEmail: user.email || '', amount, projectTitle, date: shown } })
      setGiven(amount); onSuccess?.()
    } catch (x) { console.error('Gift was not saved:', x); setErr('That did not go through. Nothing is lost, please press the button again.') } finally { setBusy(false) }
  }
  const radio = (value: string, label: string) => <label key={value}><input type="radio" name="give-amount" checked={pick === value} onChange={() => { setPick(value); setErr('') }} />{label}</label>

  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="bg-white sm:max-w-md"><div className="zp give">
    {given > 0 ? <><DialogTitle asChild><h2>Thank you, {user?.firstName || 'partner'}.</h2></DialogTitle><DialogDescription asChild><p className="hint">We&apos;ll check {naira(given)} against our bank account, then mark it received. Here is a card to share.</p></DialogDescription>
      <PartnerFlierCard name={`${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'Partner'} amount={given} photoURL={user?.photoURL || undefined} month={new Date().toLocaleString('en-GB', { month: 'long' })} year={new Date().getFullYear()} projectTitle={general ? undefined : target.title} projectImageURL={general ? undefined : target.imageUrl} />
      <button type="button" className="link" onClick={() => onOpenChange(false)}>Close</button></>
    : <form onSubmit={submit} noValidate><DialogTitle asChild><h2>Partner now</h2></DialogTitle><DialogDescription asChild><p className="hint">{soloSponsor ? `You're paying everything ${target.title} still needs.` : choices ? 'Send it, add your proof, and we do the rest.' : `For ${general ? 'where it is needed most' : target.title}`}</p></DialogDescription>
      {choices && <div className="row"><label className="t" htmlFor="give-for">What is it for?</label><select className="in" id="give-for" value={forId} onChange={(e) => setForId(e.target.value)}><option value="general">{GENERAL.title}</option>{choices.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select></div>}
      {presetAmount ? <p className="sum">{naira(presetAmount)}</p> : <fieldset><legend>How much?</legend><div className="pick amt">{AMOUNTS.map((a) => radio(String(a), naira(a)))}</div><div className="pick one" style={{ marginTop: 8 }}>{radio('other', 'Another amount')}</div>{pick === 'other' && <input className="in" style={{ marginTop: 8 }} inputMode="numeric" aria-label="Amount in naira" placeholder="Amount in naira" value={other} onChange={(e) => setOther(e.target.value.replace(/\D/g, '').slice(0, 9))} />}</fieldset>}
      <div className="bank">{bank === 'none' ? <p>We could not load the bank details. Please close this and try again.</p> : !bank ? <p>Loading the bank details…</p> : <><dl><dt>Bank</dt><dd>{bank.bankName}</dd><dt>Name</dt><dd>{bank.accountName}</dd><dt>Account</dt><dd className="n">{bank.accountNumber}</dd></dl><button type="button" className="link" onClick={() => navigator.clipboard?.writeText(bank.accountNumber).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2500) }, () => {})}>{copied ? 'Copied' : 'Copy account number'}</button></>}</div>
      <label className="drop"><input type="file" accept="image/*,.pdf" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setErr('') }} />{file ? file.name : 'Add your proof of payment'}<br /><span className="hint">{file ? 'Press to choose another' : 'A screenshot is fine'}</span></label>
      <details className="q"><summary>Add a message or change the date</summary><div className="row"><label className="t" htmlFor="give-say">A message others can read</label><textarea className="in" id="give-say" maxLength={200} value={message} onChange={(e) => setMessage(e.target.value)} /></div><div className="row"><label className="t" htmlFor="give-day">The day you sent it</label><input className="in" id="give-day" type="date" max={today()} value={date} onChange={(e) => setDate(e.target.value)} /></div></details>
      <p className="err" role="alert">{err}</p><button className="btn" disabled={busy || !bank || bank === 'none'}>{busy ? 'Sending…' : "I've sent it"}</button></form>}
  </div></DialogContent></Dialog>
}
