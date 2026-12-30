import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PublicOrApp } from '@/components/site/public-or-app'
import { SiteFoot, SiteTop } from '@/components/site/shell'
import { crumbs, Facts, orgAndSite, pageMeta } from '@/lib/seo'
import { plain, publicProjects } from '@/lib/server/projects'
import '@/components/site/site.css'

export const dynamic = 'force-dynamic'
type Props = { params: { id: string } }
const naira = (n: number) => `₦${Number(n || 0).toLocaleString('en-NG')}`
const find = async (id: string) => (await publicProjects()).find((p) => p.id === id)
/** Some titles were typed in capitals. In search results that reads as shouting. */
const calm = (t: string) => t === t.toUpperCase() ? t.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) : t

/** The short text under the title in search results. A very short line gets the money added, so it says something. */
const about = (p: { poster?: { line?: string }; description?: string; story?: string; currentFunding: number; fundingGoal: number }) => {
  const t = plain(p.poster?.line || p.description || p.story)
  return t.length > 85 ? t : `${t} Partners have given ${naira(p.currentFunding)}${p.fundingGoal ? ` of ${naira(p.fundingGoal)}` : ''} through ZeroUp Initiative.`
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await find(params.id)
  if (!p) return { title: 'Page not found | ZeroUp Partners', robots: { index: false } }
  return pageMeta(`/projects/${p.id}`, `${plain(calm(p.title), 42)} | ZeroUp Partners`, about(p), p.poster?.photo || p.imageUrl || undefined)
}

/** One project, readable by anyone. A signed-in partner gets the app version with their own giving window. */
export default async function ProjectPage({ params }: Props) {
  const p = await find(params.id)
  if (!p) notFound()
  const share = p.fundingGoal > 0 ? Math.min(100, (p.currentFunding / p.fundingGoal) * 100) : 0, photo = p.poster?.photo || p.imageUrl, title = calm(p.title)
  return <><Facts graph={[...orgAndSite, crumbs(['Projects', '/projects'], [title, `/projects/${p.id}`])]} />
    <PublicOrApp id={p.id}><div className="zp page"><SiteTop /><main><div className="wrap" style={{ paddingBlock: 'clamp(12px,3vw,48px)' }}>
      <Link href="/projects" className="link" style={{ display: 'inline-flex', alignItems: 'center' }}>All projects</Link>
      <div className="proj"><div>{photo && <figure className="shot"><img src={photo} alt={`Picture for ${title}`} /></figure>}<h1>{title}</h1>{(p.location || p.category) && <p className="facts" style={{ marginTop: 14 }}>{p.category && <span>{p.category}</span>}{p.location && <span>{p.location}</span>}</p>}</div>
        <aside className="fund"><p className="n">{naira(p.currentFunding)}</p><p>{p.fundingGoal > 0 ? `given, of ${naira(p.fundingGoal)}` : 'given'}{p.partners > 1 ? `, by ${p.partners} partners` : ''}</p>{p.fundingGoal > 0 && <div className="bar" role="img" aria-label={`${Math.round(share)} percent`}><i style={{ width: `${share}%` }} /></div>}
          {p.status === 'open' ? <Link className="btn" href={`/?for=${p.id}`}>Stand behind this</Link> : <p><span className="pen">{p.status === 'closed' ? 'Finished.' : 'Fully funded.'}</span></p>}</aside></div>
      <div className="slimmer">
        {p.caseId && <p className="note"><b>We checked this with the school.</b> {p.verificationNote}</p>}
        {p.outcomeNote && <section className="block"><h2>What happened</h2><p className="body">{p.outcomeNote}</p>{!!p.outcomePhotos?.length && <div className="snaps">{p.outcomePhotos.map((u, i) => <img key={u} src={u} alt={`Result ${i + 1} of ${title}`} loading="lazy" />)}</div>}</section>}
        <section className="block"><h2>What it is</h2><p className="body">{p.story || p.description}</p>{p.story && p.description && p.story !== p.description && <p className="body">{p.description}</p>}</section>
        {p.expectedBeneficiaries && <section className="block"><h2>Who it is for</h2><p className="body">{p.expectedBeneficiaries}</p></section>}
        {p.expectedOutcomes && <section className="block"><h2>What should change</h2><p className="body">{p.expectedOutcomes}</p></section>}
        {!!p.budgetPhases?.length && <section className="block"><h2>What it costs</h2><ul className="gifts">{p.budgetPhases.map((b) => <li key={b.id}><div><b>{b.name}</b>{b.description && <span>{b.description}</span>}</div><div><b>{naira(b.amount)}</b></div></li>)}</ul></section>}
        {!!p.gallery?.length && <section className="block"><h2>Photos</h2><div className="snaps">{p.gallery.map((u, i) => <img key={u} src={u} alt={`Photo ${i + 1} from ${title}`} loading="lazy" />)}</div></section>}
        {p.status !== 'open' && <section className="block"><h2>Help the next one</h2><p>This one is paid for. A gift where it&apos;s needed most helps the next project start.</p><p style={{ marginTop: 18 }}><Link className="btn" href="/?for=general">Partner with us</Link></p></section>}
      </div></div></main><SiteFoot /></div></PublicOrApp></>
}
