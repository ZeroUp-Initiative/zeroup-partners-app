import type { ReactNode } from 'react'
import { SiteFoot, SiteTop } from './shell'
import './site.css'

/** A public page of reading: one heading, one plain answer, then sections. */
export function Article({ title, lead, photo, children, end }: { title: string; lead: string; photo?: [string, string]; children: ReactNode; end?: ReactNode }) {
  return <div className="zp page"><SiteTop /><main><div className="wrap" style={{ paddingBlock: 'clamp(32px,5vw,80px)' }}>
    <h1 className="mid">{title}</h1><p className="lead" style={{ marginTop: 18 }}>{lead}</p>
    {photo && <figure className="shot" style={{ margin: 'clamp(26px,4vw,48px) 0 0', maxWidth: 980 }}><img src={photo[0]} alt={photo[1]} style={{ width: '100%', borderRadius: 10 }} /></figure>}
    <div className="slimmer read">{children}</div>{end && <p className="block">{end}</p>}
  </div></main><SiteFoot /></div>
}
export const Ask = ({ title, list }: { title: string; list: [string, string][] }) => <section className="block"><h2>{title}</h2><div style={{ marginTop: 18 }}>{list.map(([q, a], i) => <details key={q} className="q" open={!i}><summary>{q}</summary><p>{a}</p></details>)}</div></section>
