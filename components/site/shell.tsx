'use client'

import Link from 'next/link'

const LINKS = [['What partners did', '#card'], ['From schools', '#schools'], ['Where money goes', '#way'], ['Projects now', '#now'], ['Other ways to help', '#more']]
export function SiteTop({ home = false }: { home?: boolean }) {
  const at = home ? '' : '/'
  return <header><div className="wrap">
    <Link className="brand" href="/"><img src="/images/site/logo.png" alt="ZeroUp Initiative" width={130} height={36} /><span>Partners</span></Link>
    <nav aria-label="Main">{LINKS.slice(0, 4).map(([t, h]) => <a key={h} href={at + h}>{t}</a>)}</nav>
    <Link className="in-link" href="/login">Sign in</Link>
    <a className="btn" href={`${at}#partner`}>Partner with us</a>
    <details className="menu" onClick={(e) => { if ((e.target as HTMLElement).closest('a')) e.currentTarget.open = false }} onKeyDown={(e) => { if (e.key === 'Escape') e.currentTarget.open = false }}>
      <summary>Menu</summary><div>{LINKS.map(([t, h]) => <a key={h} href={at + h}>{t}</a>)}<Link href="/login">Sign in</Link></div></details>
  </div></header>
}
export const SiteFoot = () => <footer><div className="wrap"><p>ZeroUp Partners, part of <a href="https://zeroupinitiative.org">ZeroUp Initiative</a></p><p><a href="/about">About</a><a href="/projects">Projects</a><a href="/support-a-school">Support a school</a><a href="/for-schools">For schools</a><a href="/for-companies">For companies</a><a href="/login">Sign in</a></p></div></footer>
