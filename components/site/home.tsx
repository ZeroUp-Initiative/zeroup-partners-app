'use client'

import { useEffect, useRef, useState } from 'react'
import type { HomeData, HomeProject } from '@/lib/fill'
import { captureRefFromUrl } from '@/lib/referral'
import { Fills, gotten, PosterCard } from './poster'
import { PartnerForm, type Pick } from './partner-form'
import { SchoolForm } from './school-form'
import { SiteFoot, SiteTop } from './shell'
import './site.css'

const naira = (n: number) => `₦${n.toLocaleString('en-NG')}`
const day = (s: string) => new Date(`${s}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
const WAYS = [['Money', 'Back a project, once or every month'], ['Skills', 'Teach, design, film, write, build'], ['Mentorship', 'Guide young people and school leaders'], ['Technology', 'Devices, tools, internet access'], ['Networks', 'Open a door with an introduction'], ['Research', 'Knowledge that shapes what we do']]
const STAGE = ['School wrote', 'We checked', 'Partners joining', 'Solved']
const LIT = new Set([3, 9, 17, 24, 28, 36, 41, 52, 55, 63, 70, 78, 86, 94])
const FAQ = [['Do I need an account?', 'No. Your name and one way to reach you are enough. You get a private link to follow your gift, with no password to remember.'], ['Is a small amount worth it?', 'Yes. The Other Report Card was paid for by 15 partners, many of them giving small amounts more than once.'], ['If I choose monthly, am I tied in?', 'No. It is a promise, never a debt, and you can stop at any time.'], ['Can my school, church or company partner?', 'Yes. Choose "An organisation" in the second step.'], ['How will I know it was used well?', "Each project shows what came in and what it did. Your receipt has a number you can ask us about."]]

function Lead({ p, onPick, onTalk }: { p: HomeProject | null; onPick: (id: string) => void; onTalk: () => void }) {
  const lens = <img src="/images/site/lens.png" alt="The LENS Initiative: Listen, Engage, Navigate, Shape" width={600} height={362} />
  const about = 'The LENS Education Summit brings policymakers, school leaders, teachers and students into one room, around one question: how do we build schools that unlock what children can really do?'
  if (!p) return <>{lens}<div><h2>Next: a summit in Calabar.</h2><p className="lead">{about}</p><p className="facts"><span>LENS Education Summit 2027</span><span>Calabar, Cross River</span><span>Date to be announced</span></p><button className="btn" type="button" onClick={onTalk}>Partner on the summit</button></div></>
  const e = p.event, when = !e?.starts ? 'Date to be announced' : e.ends && e.ends !== e.starts ? `${day(e.starts)} to ${day(e.ends)}` : day(e.starts)
  if (e?.stage === 'after') return <>{p.photo ? <figure className="shot"><img src={p.photo} alt="" /></figure> : lens}<div><h2>You filled that room.</h2><p className="lead">{p.title} is over, and the work has begun. Partners made it possible.</p><a className="btn" href={`/projects/${p.id}`}>See what happened</a></div></>
  return <>{e ? (p.photo ? <figure className="shot"><img src={p.photo} alt="" /></figure> : lens) : <div className="big" style={{ color: 'var(--board)' }}><Fills p={p} lit="#d99a0b" /></div>}
    <div><h2>{e?.stage === 'during' ? `Happening now${e.place ? ` in ${e.place.split(',')[0]}` : ''}.` : p.title}</h2><p className="lead">{p.line}</p><p className="facts">{e ? <>{e.stage === 'during' && <span>{p.title}</span>}{e.place && <span>{e.place}</span>}<span>{when}</span></> : <span>{gotten(p)}</span>}</p><button className="btn" type="button" onClick={() => onPick(p.id)}>{e ? 'Partner on this' : 'Stand behind this'}</button></div></>
}

export function Home({ data }: { data: HomeData }) {
  const [pick, setPick] = useState<Pick>({ way: 'Money', cause: 'general', n: 0 }), [openLetter, setOpenLetter] = useState(0), [school, setSchool] = useState(false), [away, setAway] = useState(false)
  const form = useRef<HTMLDivElement>(null), letter = useRef<HTMLElement>(null), c = data.letters[openLetter]
  const go = (cause = 'general', way = 'Money') => { setPick((p) => ({ cause, way, n: p.n + 1 })); form.current?.scrollIntoView({ block: innerWidth < 801 ? 'start' : 'center' }) }
  useEffect(() => {
    captureRefFromUrl()
    const io = new IntersectionObserver(([x]) => setAway(!x.isIntersecting && scrollY > 200)); if (form.current) io.observe(form.current)
    // A link to one project, or to the school form, can be shared on its own.
    const q = new URLSearchParams(location.search); if (q.get('for')) go(q.get('for')!); if (q.has('school')) setSchool(true)
    return () => io.disconnect()
  }, [])
  const causes = data.causes
  return <div className="zp page" onClick={(e) => { const a = (e.target as HTMLElement).closest('a[href="#partner"]'); if (a) { e.preventDefault(); form.current?.scrollIntoView({ block: innerWidth < 801 ? 'start' : 'center' }) } }}>
    <SiteTop home />
    <main id="top">
      <section className="hero"><div className="wrap">
        <div><div className="say"><h1>Stand behind a classroom.</h1><p className="lead">Good ideas for African schools stall for want of someone behind them. Be that someone. You don&apos;t need an account.</p></div>
          <div className="boy"><img src="/images/site/poster.jpg" alt="A student in a white uniform and yellow tie holds up the turquoise poster his class drew" fetchPriority="high" /><small>TechChange Project, 2024</small></div></div>
        <div ref={form}><PartnerForm pick={pick} causes={causes} /></div>
      </div></section>

      {data.done.length > 0 && <section className="card band" id="card"><div className="wrap">
        <div className="head"><h2>Schools get a report card. So should we.</h2><p className="lead">Partners have already given {naira(data.doneTotal)} to projects that are now fully funded. Here is what it did.</p></div>
        <table><thead><tr><th>Project</th><th>Goal</th><th>Given</th><th>Remark</th></tr></thead><tbody>{data.done.map((d) => <tr key={d.id}><td><b>{d.title}</b>{d.line}</td><td className="num" data-l="Goal">{naira(d.goal)}</td><td className="num" data-l="Given">{naira(d.given)}</td><td><span className="pen">Fully funded.{d.partners > 1 ? ` ${d.partners} partners did this.` : ''}</span></td></tr>)}</tbody></table>
      </div></section>}

      <section className="board band"><div className="wrap">
        <div><h2>86 of these 100 children can&apos;t read a simple story.</h2><p className="lead">That is by the end of primary school, in sub-Saharan Africa. The 14 lit desks are the ones who can. The ideas to light the rest already exist. Most run out of support first.</p><p className="cap">World Bank figure, as cited in the LENS Initiative concept note.</p></div>
        <div className="desks" role="img" aria-label="One hundred school desks. Fourteen are lit, eighty-six are dark.">{Array.from({ length: 100 }, (_, i) => <svg key={i} viewBox="0 0 40 34" className={LIT.has(i) ? 'lit' : ''}><path d="M3 6h34l2 7H1zM4 15h4v18H4zM32 15h4v18h-4zM8 23h24v4H8z" /></svg>)}</div>
      </div></section>

      <section className="schools band" id="schools"><div className="wrap">
        <div className="head"><h2>Schools tell us what&apos;s in the way.</h2><p className="lead">{c ? 'Each letter comes from a school that knows its own problem best. We check it with them, then look for people to help fix it.' : 'A school knows its own problem best. It writes to us, we check it together, and then we look for people to help fix it.'}</p></div>
        {c && <div className="mail"><article className="letter" ref={letter} aria-live="polite"><p className="from"><span>{c.who}</span></p><blockquote>{c.say}</blockquote><h3>{c.at === 3 ? 'What changed it' : 'What would fix it'}</h3><p>{c.ask}</p><ol className="stage">{STAGE.map((t, i) => <li key={t} className={`${i <= c.at ? 'on' : ''}${i === 3 ? ' end' : ''}`}>{t}</li>)}</ol>
          {c.at === 3 ? <p><span className="pen">Solved by partners.</span></p> : c.projectId && causes.some((x) => x.id === c.projectId) ? <button className="btn" type="button" onClick={() => go(c.projectId!)}>Stand behind this school</button> : <p className="hint">{c.at === 1 ? "We're still working out the cost with the school." : 'Fully funded. The work is on its way.'}</p>}</article>
          {data.letters.length > 1 && <div><p style={{ fontWeight: 700 }}>Choose a letter</p><div className="envs">{data.letters.map((x, i) => <button key={x.id} type="button" aria-pressed={i === openLetter} onClick={() => { setOpenLetter(i); if (innerWidth < 801) letter.current?.scrollIntoView({ block: 'start' }) }}><b>{x.title}</b>{x.who}</button>)}</div></div>}</div>}
        <div className="door"><img src="/images/site/sign.jpg" loading="lazy" alt="A student holds up a hand-drawn poster that says Quality Education" /><div><h3>Is a school facing something?</h3><p>Schools, parents, teachers and students can all write to us. You decide whether anyone else gets to read it.</p><button className="btn ink" type="button" onClick={() => setSchool(true)}>Write to us</button></div></div>
      </div></section>

      <section className="way band" id="way"><div className="wrap"><h2>Follow your money all the way.</h2><ol>
        <li><h3>You send it</h3><p>By bank transfer, to ZeroUp&apos;s own account. Add your proof of payment.</p></li><li><h3>A person confirms it</h3><p>Someone at ZeroUp checks it, and your page shows your receipt number.</p></li><li><h3>It goes in its own fund</h3><p>Money for a project is kept under that project&apos;s name, not mixed in.</p></li><li><h3>You see what it did</h3><p>What came in, and what changed because of it.</p></li></ol></div></section>

      <section className="more band" id="more"><div className="wrap"><img src="/images/site/team.jpg" loading="lazy" alt="Three TechChange volunteers laughing together in a classroom" /><div><h2>Not only money.</h2><p className="lead" style={{ marginTop: 14 }}>Some of the best partners bring what they know, or who they know.</p><div className="gives tiles">{WAYS.map(([a, b]) => <button key={a} type="button" onClick={() => go('general', a)}><b>{a}</b><span>{b}</span><span>{a === 'Money' ? 'Give' : 'Offer'}</span></button>)}</div></div></div></section>

      <section className="lens" id="now"><div className="wrap band main"><Lead p={data.lead} onPick={(id) => go(id)} onTalk={() => go('general', 'Summit')} /></div>
        {data.posters.length > 0 && <div className="wall"><div className="wrap band"><div className="head"><h2>Also on the wall</h2><p className="lead">Pick the one you&apos;d like to stand behind. Each poster fills up as partners join.</p></div><div className="posters">{data.posters.map((p) => <PosterCard key={p.id} p={p} onPick={(id) => go(id)} />)}</div></div></div>}</section>

      <section className="folk"><figure><img src="/images/site/partners.jpg" loading="lazy" alt="ZeroUp partners holding their certificates at the 2025 partners' meet" /></figure><div className="wrap"><h2>You&apos;d be in good company.</h2><p className="lead">Students, young workers and friends of ZeroUp at the 2025 partners&apos; meet. Partners here aren&apos;t names on a wall. They meet.</p></div></section>

      <section className="ask band"><div className="wrap"><h2>Before you decide</h2><div>{FAQ.map(([q, a], i) => <details key={q} className="q" open={!i}><summary>{q}</summary><p>{a}</p></details>)}</div></div></section>

      <section className="seat"><div className="wrap"><h2 style={{ fontSize: 'clamp(3.2rem,8vw,7rem)' }}>There&apos;s a seat for you here.</h2><a className="btn" href="#partner">Partner with us</a></div><img src="/images/site/class.jpg" loading="lazy" alt="Students in a yellow classroom clapping for their facilitator" /></section>
    </main>
    <SiteFoot />
    <a className={`btn stick${away ? ' on' : ''}`} href="#partner" tabIndex={away ? 0 : -1} aria-hidden={!away}>Partner with us</a>
    <SchoolForm open={school} onClose={() => setSchool(false)} />
  </div>
}
