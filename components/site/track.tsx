'use client'

import { useCallback, useEffect, useState } from 'react'
import { SHARE, type Tracked, type TrackCase, type TrackGift } from '@/lib/letters'
import { SiteFoot, SiteTop } from './shell'
import './site.css'

const naira = (n: number) => `₦${n.toLocaleString('en-NG')}`
const day = (s: string) => new Date(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
const Stage = ({ at, words }: { at: number; words: string[] }) => <ol className="stage">{words.map((t, i) => <li key={t} className={`${i <= at ? 'on' : ''}${i === words.length - 1 ? ' end' : ''}`}>{t}</li>)}</ol>

function Gift({ g }: { g: TrackGift }) {
  const full = g.goal && g.have !== null && g.have >= g.goal, at = g.status === 'pending' ? 0 : g.outcome ? 3 : full ? 2 : 1
  return <><h1>{g.status === 'approved' ? `Thank you, ${g.name.split(' ')[0]}.` : g.status === 'pending' ? 'We are checking your gift.' : 'We could not find this payment.'}</h1>
    {g.status === 'declined' ? <p className="lead" style={{ marginTop: 14 }}>{g.why || 'We could not match it to our bank account.'} If the money left your account, please send it again on the home page with a clearer proof.</p> : <div className="letter-steps"><Stage at={at} words={g.projectId ? ['You sent it', 'We confirmed it', 'Fully funded', 'What it did'] : ['You sent it', 'We confirmed it']} /></div>}
    <div className="receipt">{([['Amount', naira(g.amount) + (g.often === 'monthly' ? ' every month' : '')], ['For', g.projectId ? g.project : "Where it's needed most"], ['Sent', day(g.on)], ...(g.receipt ? [['Receipt', g.receipt]] : []), ...(g.goal ? [['The project has', `${naira(g.have ?? 0)} of ${naira(g.goal)}`]] : [])] as string[][]).map(([a, b]) => <div key={a}><span>{a}</span><b>{b}</b></div>)}</div>
    {g.outcome && <><h2>What it did</h2><p style={{ whiteSpace: 'pre-wrap' }}>{g.outcome}</p></>}
    <p style={{ marginTop: 22 }}><a className="btn" href="/#partner">Partner again</a></p></>
}

function Case({ c, act, busy }: { c: TrackCase; act: (what: string, text?: string) => Promise<boolean>; busy: boolean }) {
  const [text, setText] = useState(''), [change, setChange] = useState<string | null>(null), [end, setEnd] = useState('')
  const L = c.letter
  return <><h1>{c.closed ? 'We could not take this on.' : c.stage === 3 ? 'Solved, together.' : c.school}</h1>
    {c.closed ? <p className="lead" style={{ marginTop: 14 }}>{c.needs || 'We are sorry. Please call us if things change.'}</p> : <Stage at={c.stage} words={['You wrote', 'We checked', 'Partners joining', 'Solved']} />}
    {c.private && <p className="note"><b>This is private.</b> Only ZeroUp can read it. If a child is in danger right now, call 112.</p>}
    {!c.closed && c.needs && <p className="note"><b>We need something from you.</b> {c.needs}</p>}
    {L && !c.private && <><h2>{L.state === 'asked' ? 'Is this letter right?' : L.state === 'approved' ? 'Your public letter' : 'We are changing your letter'}</h2>
      <p>{L.state === 'asked' ? 'This is exactly what people will read. Nothing goes up until you say yes.' : L.state === 'approved' ? 'You agreed to this. You can take it down whenever you want.' : 'It is not on the website. We will show you the new version here.'}</p>
      <article className="letter" style={{ marginTop: 16 }}><p className="from"><span>{L.who}</span></p><blockquote>{L.say}</blockquote><h3>What would fix it</h3><p>{L.ask}</p></article>
      <div className="foot">{L.state === 'asked' && <><button className="btn ink" disabled={busy} onClick={() => act('agree')}>Yes, you can share it</button><button className="link" onClick={() => setChange('')}>Ask for a change</button></>}{L.state === 'approved' && <button className="link" disabled={busy} onClick={() => act('down')}>Take it down</button>}</div>
      {change !== null && L.state === 'asked' && <div className="row" style={{ marginTop: 14 }}><label className="t" htmlFor="chg">What should we change?</label><textarea className="in" id="chg" value={change} onChange={(e) => setChange(e.target.value)} /><div className="foot"><button className="btn ink" disabled={busy} onClick={async () => { if (await act('change', change)) setChange(null) }}>Send</button></div></div>}</>}
    <h2>What you told us</h2><p style={{ whiteSpace: 'pre-wrap' }}>{c.say}</p><p className="hint" style={{ marginTop: 8 }}>May we share it? {c.from !== 'school' && c.share === 'anon' ? 'Yes, but without any names' : SHARE[c.share as keyof typeof SHARE] ?? SHARE.no}</p>
    {c.canReport && <><h2>Has it been fixed?</h2><p>Tell the people who helped what changed. They will read this.</p><textarea className="in" aria-label="What changed" style={{ marginTop: 12 }} value={end} onChange={(e) => setEnd(e.target.value)} /><div className="foot"><button className="btn ink" disabled={busy} onClick={() => act('report', end)}>Tell them</button></div></>}
    {!c.closed && c.stage < 3 && <><h2>Talk to us</h2><div className="talk">{c.messages.map((m, i) => <p key={i} className={m.from === 'school' ? 'me' : ''}>{m.text}<small>{m.from === 'school' ? 'You' : 'ZeroUp'}, {day(m.at)}</small></p>)}</div>
      <textarea className="in" aria-label="Write to ZeroUp" placeholder="Write to us here" value={text} onChange={(e) => setText(e.target.value)} /><div className="foot"><button className="btn ink" disabled={busy} onClick={async () => { if (await act('write', text)) setText('') }}>Send</button></div></>}</>
}

/** The page behind a private link: a partner's gift, or a school's case. The key stays in the part of the address that browsers never send. */
export function Track() {
  const [t, setT] = useState<Tracked | null>(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const call = (init: RequestInit = {}) => fetch('/api/track', { ...init, headers: { 'x-track-key': location.hash.slice(1), ...(init.body ? { 'Content-Type': 'application/json' } : {}) } })
  const load = useCallback(async () => {
    try { const r = await call(), b = await r.json(); if (r.ok) { setT(b); setErr('') } else setErr(b.error) } catch { setErr('The connection dropped. Please open the link again.') }
  }, [])
  useEffect(() => { load(); addEventListener('hashchange', load); return () => removeEventListener('hashchange', load) }, [load])
  async function act(what: string, text?: string) {
    setBusy(true); setErr('')
    try { const r = await call({ method: 'POST', body: JSON.stringify({ do: what, text }) }), b = await r.json().catch(() => ({})); if (!r.ok) { setErr(b.error || 'That did not go through.'); return false } await load(); return true } catch { setErr('The connection dropped. Please try again.'); return false } finally { setBusy(false) }
  }
  return <div className="zp page"><SiteTop /><main className="wrap"><div className="panel">
    {!t && !err && <p>Opening your page…</p>}{err && <p className="err" role="alert">{err}</p>}
    {!t && err && <p>Check that you copied the whole link. If you lost it, call ZeroUp and we will send a new one.</p>}
    {t?.is === 'gift' && <Gift g={t} />}{t?.is === 'case' && <Case c={t} act={act} busy={busy} />}
    {t?.is === 'offer' && <><h1>Thank you, {t.name.split(' ')[0]}.</h1><p className="lead" style={{ marginTop: 14 }}>{t.status === 'done' ? 'We have worked this out together.' : 'Someone at ZeroUp will be in touch about your offer.'}</p><div className="receipt"><div><span>You offered</span><b>{t.way}</b></div></div><p>{t.offer}</p></>}
  </div></main><SiteFoot /></div>
}
