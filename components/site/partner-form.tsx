'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { getStoredRef } from '@/lib/referral'

export interface Pick { way: string; cause: string; n: number }
const AMOUNTS = [2000, 5000, 10000, 25000]
const naira = (n: number) => `₦${n.toLocaleString('en-NG')}`
type Bank = { bankName: string; accountName: string; accountNumber: string }

const Choice = ({ name, value, now, set, children }: { name: string; value: string; now: string; set: (v: string) => void; children: React.ReactNode }) =>
  <label><input type="radio" name={name} value={value} checked={now === value} onChange={() => set(value)} />{children}</label>

/** Partnering in three short steps. No account, at any point. */
export function PartnerForm({ pick, causes }: { pick: Pick; causes: { id: string; title: string }[] }) {
  const [step, setStep] = useState(1), [way, setWay] = useState('Money'), [cause, setCause] = useState('general'), [often, setOften] = useState(''), [amt, setAmt] = useState(''), [other, setOther] = useState('')
  const [who, setWho] = useState('me'), [org, setOrg] = useState(''), [name, setName] = useState(''), [reach, setReach] = useState(''), [offer, setOffer] = useState(''), [file, setFile] = useState<File | null>(null), [trap, setTrap] = useState(''), [hide, setHide] = useState(false)
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false), [bank, setBank] = useState<Bank | null | 'none'>(null), [link, setLink] = useState(''), [copied, setCopied] = useState('')
  const once = useRef(''), top = useRef<HTMLHeadingElement>(null), moved = useRef(false)
  const money = way === 'Money', amount = amt === 'other' ? Number(other) : Number(amt), last = money ? 3 : 2, done = step > last
  const causeName = cause === 'general' ? "Where it's needed most" : causes.find((c) => c.id === cause)?.title ?? "Where it's needed most"

  useEffect(() => { if (pick.n) { setWay(pick.way); setCause(pick.cause); setStep(1); setErr(''); moved.current = true } }, [pick])
  // On a phone the next step can start above the screen, so bring its heading back into view.
  useEffect(() => { if (!moved.current) return; const t = top.current; t?.focus({ preventScroll: true }); if (t && (t.getBoundingClientRect().top < 70 || t.getBoundingClientRect().top > innerHeight * 0.7)) t.closest('form')?.scrollIntoView({ block: 'start' }) }, [step, way])
  useEffect(() => { if (step === 3 && money && !bank) fetch('/api/settings/payment').then((r) => r.json()).then((b) => setBank(b?.accountNumber ? b : 'none')).catch(() => setBank('none')) }, [step, money, bank])
  const copy = (t: string, what: string) => navigator.clipboard?.writeText(t).then(() => { setCopied(what); setTimeout(() => setCopied(''), 2500) }, () => {})

  const missing = () => step === 1 ? (money ? (!often ? 'Choose once or every month.' : !(amount >= 100) ? 'Choose an amount of ₦100 or more.' : '') : offer.trim().length < 3 ? 'Tell us in a few words what you could offer.' : '')
    : step === 2 ? (who === 'org' && org.trim().length < 2 ? "Add the organisation's name." : name.trim().length < 2 ? 'Add your name.' : !/^(\+?[\d\s()-]{10,}|\S+@\S+\.\S{2,})$/.test(reach.trim()) ? 'Add a phone number or email we can use.' : '') : !file ? 'Add your proof of payment, so we can match it to you.' : ''
  async function submit(e: FormEvent) {
    e.preventDefault(); if (busy) return
    const m = missing(); setErr(m); if (m) return
    moved.current = true
    if (step < last) return setStep(step + 1)
    const f = new FormData(); once.current ||= crypto.randomUUID()
    Object.entries({ way, cause, often, amount: String(amount || ''), who, org, name, reach, offer, website: trap, once: once.current, hide: hide ? '1' : '', ref: getStoredRef() ?? '' }).forEach(([k, v]) => f.set(k, v))
    if (money && file) f.set('proof', file)
    setBusy(true)
    try {
      const r = await fetch('/api/partner', { method: 'POST', body: f }), b = await r.json().catch(() => ({}))
      if (!r.ok) return setErr(b.error || 'That did not go through. Please try again.')
      setLink(b.key ? `${location.origin}/track#${b.key}` : ''); setStep(last + 1)
    } catch { setErr('The connection dropped. Nothing is lost, please press the button again.') } finally { setBusy(false) }
  }
  const again = () => { once.current = ''; setStep(1); setWay('Money'); setOften(''); setAmt(''); setOther(''); setOffer(''); setFile(null); setErr('') }

  const Head = ({ children }: { children: React.ReactNode }) => <><h2 ref={top} tabIndex={-1} style={{ outline: 'none' }}>{children}</h2>{!done && <div className="steps" role="img" aria-label={`Step ${step} of ${last}`}>{Array.from({ length: last }, (_, i) => <i key={i} className={i < step ? 'on' : ''} />)}</div>}</>
  const error = <p className="err" role="alert">{err}</p>, back = <button type="button" className="link" onClick={() => { setErr(''); setStep(step - 1) }}>Back</button>
  return <form className="formbox" id="partner" noValidate onSubmit={submit}>
    <label className="trap" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} /></label>
    {step === 1 && money && <>{Head({ children: 'Partner now' })}
      <fieldset><legend>What would you like to support?</legend><div className="pick one"><Choice name="cause" value="general" now={cause} set={setCause}>Where it&apos;s needed most</Choice>{causes.map((c) => <Choice key={c.id} name="cause" value={c.id} now={cause} set={setCause}>{c.title}</Choice>)}</div></fieldset>
      <fieldset><legend>How often?</legend><div className="pick"><Choice name="often" value="Once" now={often} set={setOften}>Once</Choice><Choice name="often" value="Monthly" now={often} set={setOften}>Every month</Choice></div></fieldset>
      <fieldset><legend>How much?</legend><div className="pick amt">{AMOUNTS.map((a) => <Choice key={a} name="amt" value={String(a)} now={amt} set={setAmt}>{naira(a)}</Choice>)}</div><div className="pick one" style={{ marginTop: 8 }}><Choice name="amt" value="other" now={amt} set={setAmt}>Another amount</Choice></div>
        {amt === 'other' && <input className="in" inputMode="numeric" aria-label="Amount in naira" placeholder="Amount in naira" style={{ marginTop: 8 }} value={other} onChange={(e) => setOther(e.target.value.replace(/\D/g, '').slice(0, 9))} />}</fieldset>
      {error}<button className="btn">{amount > 0 ? `Continue with ${naira(amount)}` : 'Continue'}</button><p className="calm">No account. No password.</p></>}
    {step === 1 && !money && <>{Head({ children: way === 'Summit' ? 'Partner on the summit' : `Partner with ${way.toLowerCase()}` })}<div className="row"><label className="t" htmlFor="offer">{way === 'Summit' ? 'How would you like to be part of it?' : 'What could you offer?'}</label><textarea className="in" id="offer" maxLength={1500} placeholder={way === 'Summit' ? 'For example, our company would like to sponsor' : 'For example, I can edit video on weekends'} value={offer} onChange={(e) => setOffer(e.target.value)} /></div>{error}<button className="btn">Continue</button><p style={{ textAlign: 'center' }}><button type="button" className="link" onClick={() => { setWay('Money'); setErr('') }}>I&apos;d rather give money</button></p></>}
    {step === 2 && <>{Head({ children: 'Who should we thank?' })}
      <fieldset><legend>This is from</legend><div className="pick"><Choice name="who" value="me" now={who} set={setWho}>Me</Choice><Choice name="who" value="org" now={who} set={setWho}>An organisation</Choice></div></fieldset>
      {who === 'org' && <div className="row"><label className="t" htmlFor="org">Organisation&apos;s name</label><input className="in" id="org" autoComplete="organization" value={org} onChange={(e) => setOrg(e.target.value)} /></div>}
      <div className="row"><label className="t" htmlFor="name">Your name</label><input className="in" id="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></div>
      <div className="row"><label className="t" htmlFor="reach">Phone or email</label><input className="in" id="reach" autoComplete="email" value={reach} onChange={(e) => setReach(e.target.value)} /><p className="hint">Only for your receipt and news of this project.</p></div>
      {money && <label className="chk"><input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} />Keep my name off the website</label>}
      {error}<button className="btn" disabled={busy}>{money ? 'Continue' : busy ? 'Sending…' : 'Send my offer'}</button>{back}</>}
    {step === 3 && money && <>{Head({ children: `Send ${naira(amount)}` })}
      <div className="bank">{bank === 'none' ? <p>We could not load the bank details. Please go back and try again in a moment.</p> : !bank ? <p>Loading the bank details…</p> : <><dl><dt>Bank</dt><dd>{bank.bankName}</dd><dt>Name</dt><dd>{bank.accountName}</dd><dt>Account</dt><dd className="n">{bank.accountNumber}</dd></dl><button type="button" className="link" onClick={() => copy(bank.accountNumber, 'bank')}>{copied === 'bank' ? 'Copied' : 'Copy account number'}</button></>}</div>
      <label className="drop"><input type="file" accept="image/*,.pdf" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setErr('') }} />{file ? file.name : 'Add your proof of payment'}<br /><span className="hint">{file ? 'Press to choose another' : 'A screenshot is fine'}</span></label>
      {error}<button className="btn" disabled={busy || !bank || bank === 'none'}>{busy ? 'Sending…' : "I've sent it"}</button>{back}</>}
    {done && <>{Head({ children: `Thank you, ${name.trim().split(' ')[0]}.` })}
      <div className="receipt">{([['From', who === 'org' ? org : name], [money ? 'Amount' : 'Offer', money ? naira(amount) + (often === 'Monthly' ? ' every month' : '') : way], ['For', money ? causeName : 'ZeroUp projects'], ['Status', money ? 'Waiting to be confirmed' : "We'll be in touch"]] as const).map(([a, b]) => <div key={a}><span>{a}</span><b>{b}</b></div>)}</div>
      <p>{money ? 'A person at ZeroUp will check it against our bank account.' : 'A person at ZeroUp will reply to you.'}</p>
      {link && <div className="keep"><p><b>Keep this private link.</b> It shows you what happens next, any time, with no password.</p><p><a href={link}>Open my page</a></p><button type="button" className="link" onClick={() => copy(link, 'link')}>{copied === 'link' ? 'Copied' : 'Copy the link'}</button></div>}
      <button type="button" className="link" onClick={again}>Do it again for something else</button></>}
  </form>
}
