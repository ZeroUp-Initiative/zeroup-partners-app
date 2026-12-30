import Link from 'next/link'

export function SiteTop({ home = false }: { home?: boolean }) {
  const at = home ? '' : '/'
  return <header><div className="wrap">
    <Link className="brand" href="/"><img src="/images/site/logo.png" alt="ZeroUp Initiative" width={130} height={36} /><span>Partners</span></Link>
    <nav aria-label="Main"><a href={`${at}#card`}>What partners did</a><a href={`${at}#schools`}>From schools</a><a href={`${at}#way`}>Where money goes</a><a href={`${at}#now`}>Projects now</a></nav>
    <Link className="in-link" href="/login">Sign in</Link>
    <a className="btn" href={`${at}#partner`}>Partner with us</a>
  </div></header>
}
export const SiteFoot = () => <footer><div className="wrap"><p>ZeroUp Partners, part of <a href="https://zeroupinitiative.org">ZeroUp Initiative</a></p><p><a href="/#way">Where money goes</a><a href="/#more">Other ways to help</a><a href="/#schools">For schools</a><a href="/login">Sign in</a></p></div></footer>
