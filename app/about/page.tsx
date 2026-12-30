import Link from 'next/link'
import { Article, Ask } from '@/components/site/article'
import { ABOUT_FAQ, PROGRAMS, WHAT, ZEROUP } from '@/lib/facts'
import { crumbs, Facts, faqData, orgAndSite, pageMeta } from '@/lib/seo'

export const metadata = pageMeta('/about', 'About ZeroUp Partners and ZeroUp Initiative', 'What ZeroUp Initiative is, what ZeroUp Partners does, how money is handled, and how every school project is checked before anyone is asked to give.')
export default () => <><Facts graph={[...orgAndSite, crumbs(['About', '/about']), faqData(ABOUT_FAQ)]} />
  <Article title="About ZeroUp Partners." lead={WHAT} photo={['/images/site/partners.jpg', "ZeroUp partners holding their certificates at the 2025 partners' meet"]} end={<Link className="btn" href="/#partner">Partner with us</Link>}>
    <section className="block"><h2>Who ZeroUp is</h2><p>ZeroUp Initiative is a youth-led organisation founded by <a href={`${ZEROUP}/team/magnus-imam`}>Magnus Imam</a>, who grew up in Calabar South and saw how far school was from the skills young people need. Its vision is an Africa where education produces people who can solve hard problems, create lasting value and lead across borders.</p></section>
    <section className="block"><h2>What ZeroUp runs</h2><ul className="gifts">{PROGRAMS.map(([a, b]) => <li key={a}><div><b>{a}</b><span>{b}</span></div></li>)}</ul></section>
    <section className="block"><h2>What happens to your money</h2><p>You send it by bank transfer to ZeroUp&apos;s own account and add your proof of payment. A person confirms it, and you get a receipt number. Money for a project is kept in that project&apos;s own fund. When the work is done, the project page says what changed.</p></section>
    <section className="block"><h2>What partners have done</h2><p>Partners fully funded <Link href="/projects">The Other Report Card</Link>, a documentary about the things in a child that school never measures. They also funded Lead A Class, leadership workshops in secondary schools run by Leadvocacy.</p></section>
    <Ask title="Common questions" list={ABOUT_FAQ} />
    <section className="block"><h2>Reach us</h2><p>See the <a href={`${ZEROUP}/contact`}>contact page</a> on the ZeroUp Initiative website, or read more <a href={`${ZEROUP}/about`}>about the organisation</a> and <a href={`${ZEROUP}/team`}>its team</a>.</p></section>
  </Article></>
