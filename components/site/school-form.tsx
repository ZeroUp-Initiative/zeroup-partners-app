'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ABOUT, SHARE, type About } from '@/lib/letters'
import { FROM, type From } from '@/lib/cases'

const START = { from: 'school', about: '', story: '', fix: '', share: '', school: '', state: '', person: '', reach: '', website: '' }
const STATES = 'Abia,Adamawa,Akwa Ibom,Anambra,Bauchi,Bayelsa,Benue,Borno,Cross River,Delta,Ebonyi,Edo,Ekiti,Enugu,FCT Abuja,Gombe,Imo,Jigawa,Kaduna,Kano,Katsina,Kebbi,Kogi,Kwara,Lagos,Nasarawa,Niger,Ogun,Ondo,Osun,Oyo,Plateau,Rivers,Sokoto,Taraba,Yobe,Zamfara,Outside Nigeria'.split(',')

/** A school, or anyone who knows of a need, writes to us. No account: the private link is the account. */
export function SchoolForm({ open, onClose }: { open: boolean; onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null), [n, setN] = useState(1), [v, setV] = useState(START), [photos, setPhotos] = useState<File[]>([]), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [link, setLink] = useState(''), [copied, setCopied] = useState(false)
  const safe = v.about === 'safety', itself = v.from === 'school', set = (k: keyof typeof START) => (e: { target: { value: string } }) => { setV({ ...v, [k]: e.target.value }); setErr('') }
  useEffect(() => { const d = box.current; if (open && !d?.open) d?.showModal(); if (!open && d?.open) d.close() }, [open])
  useEffect(() => { if (box.current) box.current.scrollTop = 0 }, [n])
  const close = () => { onClose(); if (n === 3) { setN(1); setV(START); setPhotos([]) } }
  const input = (k: 'fix' | 'school' | 'person' | 'reach', label: string, x: object = {}) => <div className="row"><label className="t" htmlFor={`z-${k}`}>{label}</label><input className="in" id={`z-${k}`} value={v[k]} onChange={set(k)} {...x} /></div>
  async function submit(e: FormEvent) {
    e.preventDefault(); if (busy) return
    const m = n === 1 ? (!v.about ? "Choose what it's about." : v.story.trim().length < 15 ? "Tell us a little more about what's happening." : !safe && !v.share ? 'Choose whether we may share it.' : '')
      : v.school.trim().length < 3 ? (itself ? "Add your school's name." : 'Tell us which school or place this is about.') : !v.state ? 'Choose your state.' : v.person.trim().length < 2 ? 'Add your name.' : !/^(\+?[\d\s()-]{10,}|\S+@\S+\.\S{2,})$/.test(v.reach.trim()) ? 'Add a phone number or email we can use.' : ''
    setErr(m); if (m) return
    if (n === 1) return setN(2)
    const f = new FormData(); Object.entries(v).forEach(([k, x]) => f.set(k, x)); photos.forEach((p) => f.append('photos', p))
    setBusy(true)
    try {
      const r = await fetch('/api/letters', { method: 'POST', body: f }), b = await r.json().catch(() => ({}))
      if (!r.ok) return setErr(b.error || 'That did not go through. Please try again.')
      setLink(`${location.origin}/track#${b.key}`); setN(3)
    } catch { setErr('The connection dropped. Please press the button again.') } finally { setBusy(false) }
  }
  const error = <p className="err" role="alert" style={{ marginTop: 14 }}>{err}</p>
  return <dialog ref={box} className="narrow" aria-label="Write to us" onClose={close}><form className="sheet" noValidate onSubmit={submit}>
    <label className="trap" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={v.website} onChange={set('website')} /></label>
    {n === 1 && <><h2>What&apos;s happening?</h2>
      <fieldset><legend>Who is writing?</legend><div className="pick">{(Object.keys(FROM) as From[]).map((k) => <label key={k}><input type="radio" name="from" value={k} checked={v.from === k} onChange={(e) => { setV({ ...v, from: e.target.value, share: '' }); setErr('') }} />{FROM[k]}</label>)}</div></fieldset>
      <fieldset><legend>It&apos;s about</legend><div className="pick">{(Object.keys(ABOUT) as About[]).map((k) => <label key={k}><input type="radio" name="about" value={k} checked={v.about === k} onChange={set('about')} />{ABOUT[k][0]}</label>)}</div></fieldset>
      {safe && <p className="note"><b>This stays private.</b> It will never go on the website. Please don&apos;t write the child&apos;s name here. If a child is in danger right now, call 112.</p>}
      <div className="row"><label className="t" htmlFor="z-story">Tell us, the way you&apos;d tell a friend</label><textarea className="in" id="z-story" maxLength={5000} style={{ minHeight: 130 }} value={v.story} onChange={set('story')} /><p className="hint">Please leave out children&apos;s names.</p></div>
      {input('fix', 'What would fix it, if you know?', { maxLength: 500 })}
      {!safe && <fieldset><legend>May we share this story?</legend><div className="pick one">{Object.entries(SHARE).filter(([k]) => itself || k !== 'yes').map(([k, t]) => <label key={k}><input type="radio" name="share" value={k} checked={v.share === k} onChange={set('share')} />{itself || k === 'no' ? t : 'Yes, but without any names'}</label>)}</div></fieldset>}
      <label className="drop" style={{ marginTop: 18 }}><input type="file" accept="image/*" multiple onChange={(e) => setPhotos(Array.from(e.target.files ?? []).slice(0, 4))} />{photos.length ? `${photos.length} ${photos.length === 1 ? 'photo' : 'photos'} added` : 'Add photos, if you have any'}<br /><span className="hint">Up to 4. Show the problem, not the children&apos;s faces.</span></label>
      {error}<div className="foot"><button className="btn">Continue</button><button type="button" className="link" onClick={close}>Cancel</button></div></>}
    {n === 2 && <><h2>How do we reach you?</h2><p>{itself ? 'We call every school before anything else happens.' : 'We call you first. Then we speak to the school, without saying who wrote.'}</p>{v.from === 'student' && <p className="note"><b>Under 18?</b> Ask an adult you trust if we can call them, and add their number here.</p>}
      {input('school', itself ? "School's name" : 'Which school or place is this about?')}<div className="row"><label className="t" htmlFor="z-state">State</label><select className="in" id="z-state" value={v.state} onChange={set('state')}><option value="">Choose</option>{STATES.map((s) => <option key={s}>{s}</option>)}</select></div>
      {input('person', itself ? 'Your name and role' : 'Your name', itself ? { placeholder: 'For example, Mrs Bello, head teacher' } : {})}{input('reach', 'Phone or email')}
      {error}<div className="foot"><button className="btn" disabled={busy}>{busy ? 'Sending…' : 'Send to ZeroUp'}</button><button type="button" className="link" onClick={() => { setN(1); setErr('') }}>Back</button></div></>}
    {n === 3 && <><h2>We&apos;ve got it.</h2><p>Thank you, {v.person}. Here is what happens next:</p>
      <ol className="next"><li>A person at ZeroUp reads it and calls {itself ? 'the school' : 'you'}.</li><li>We {itself ? '' : 'speak to the school and '}confirm what&apos;s needed and what it costs.</li><li>{safe || v.share === 'no' ? 'It stays private, between you and ZeroUp.' : 'You read the public version first. It only goes up when you say yes.'}</li><li>You follow each step until it&apos;s solved.</li></ol>
      <div className="keep"><p><b>Keep this private link. It is your page.</b> Use it to follow the case and write to us. There is no password, so share it only with people you trust.</p><p><a href={link}>Open my page</a></p><button type="button" className="link" onClick={() => navigator.clipboard?.writeText(link).then(() => setCopied(true), () => {})}>{copied ? 'Copied' : 'Copy the link'}</button></div>
      <div className="foot"><button type="button" className="btn" onClick={close}>Close</button></div></>}
  </form></dialog>
}
