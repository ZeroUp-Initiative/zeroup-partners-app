import Link from 'next/link'
import { PublicOrApp } from '@/components/site/public-or-app'
import { PosterCard, posterOf } from '@/components/site/poster'
import { SiteFoot, SiteTop } from '@/components/site/shell'
import { crumbs, Facts, orgAndSite, pageMeta } from '@/lib/seo'
import { SITE } from '@/lib/facts'
import { publicProjects } from '@/lib/server/projects'
import '@/components/site/site.css'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta('/projects', 'Education Projects You Can Support | ZeroUp Partners', 'School and education projects run or backed by ZeroUp Initiative: what each one is for, what it costs, how much partners have given and what it did.')
const naira = (n: number) => `₦${Number(n || 0).toLocaleString('en-NG')}`

export default async function ProjectsPage() {
  const all = await publicProjects(), open = all.filter((p) => p.status === 'open'), done = all.filter((p) => p.status !== 'open')
  return <><Facts graph={[...orgAndSite, crumbs(['Projects', '/projects']), { '@type': 'ItemList', itemListElement: all.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.title, url: `${SITE}/projects/${p.id}` })) }]} />
    <PublicOrApp><div className="zp page"><SiteTop /><main><div className="wrap" style={{ paddingBlock: 'clamp(32px,5vw,80px)' }}>
      <h1 className="mid">Projects partners stand behind.</h1><p className="lead" style={{ marginTop: 18 }}>Each one shows what it costs, what has been given and what it did.</p>
      {open.length > 0 ? <div className="posters" style={{ marginTop: 40 }}>{open.map((p) => <div key={p.id}><PosterCard p={posterOf(p)} /><p style={{ marginTop: 12 }}><Link className="btn" href={`/?for=${p.id}`}>Stand behind this</Link></p><Link className="link" href={`/projects/${p.id}`}>Read about {p.title}</Link></div>)}</div>
        : <div className="block"><p className="lead">Every project is fully funded right now. A gift where it&apos;s needed most helps the next one start.</p><p style={{ marginTop: 20 }}><Link className="btn" href="/?for=general">Give where it&apos;s needed most</Link></p></div>}
      {done.length > 0 && <section className="block"><h2>Partners did these</h2><ul className="gifts">{done.map((p) => <li key={p.id}><div><Link href={`/projects/${p.id}`}><b>{p.title}</b></Link><span>{naira(p.currentFunding)} given{p.partners > 1 ? ` by ${p.partners} partners` : ''}</span></div><div><span className="pen">{p.status === 'closed' ? 'Finished.' : 'Fully funded.'}</span></div></li>)}</ul></section>}
    </div></main><SiteFoot /></div></PublicOrApp></>
}
