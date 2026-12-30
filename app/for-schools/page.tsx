import Link from 'next/link'
import { Article, Ask } from '@/components/site/article'
import { crumbs, Facts, faqData, orgAndSite, pageMeta } from '@/lib/seo'

const Q: [string, string][] = [
  ['Does it cost anything?', 'No. Writing to ZeroUp is free. Never pay anyone who says they can get your school chosen.'],
  ['Do we need an account?', 'No. You get a private link where you can read our answers and write back.'],
  ['Can a parent, teacher or student write?', "Yes. We call you first, then speak to the school without saying who wrote. We don't show the school's name in public unless the school itself agrees."],
  ['Will ZeroUp definitely help?', 'We read every letter and call, but we cannot promise the money. That depends on what we find and on partners joining.'],
  ['What if a child is in danger?', "Choose \"A child's safety\" when you write. Only ZeroUp can read it, and it never goes on the website. If a child is in danger right now, call 112."],
]
export const metadata = pageMeta('/for-schools', 'Get Help for Your School | ZeroUp Partners', 'Leaking roof, no desks, children leaving over fees? Write to ZeroUp for free. We call, check what is needed, then look for partners to help pay for it.')
export default () => <><Facts graph={[...orgAndSite, crumbs(['For schools', '/for-schools']), faqData(Q)]} />
  <Article title="Get help for your school." lead="Tell us what is in the way, in your own words. It is free. We call you, check it together, and then look for partners who can help fix it." photo={['/images/site/sign.jpg', 'A student holds up a hand-drawn poster that says Quality Education']} end={<Link className="btn" href="/?school">Write to us</Link>}>
    <section className="block"><h2>What you can write about</h2><p>The building, learning materials, teachers, children leaving school, food at school, special needs, a child&apos;s safety, or anything else that stops children learning.</p></section>
    <section className="block"><h2>What happens after you write</h2><ol className="steps"><li><b>We call.</b> A person at ZeroUp reads your letter and calls you.</li><li><b>We check it together.</b> We look at the problem and get a real price.</li><li><b>You approve the words.</b> You read the public version first. Nothing goes up until you say yes.</li><li><b>Partners join.</b> It becomes a project that people can give to.</li><li><b>The work is done.</b> You tell the partners what changed.</li></ol></section>
    <section className="block"><h2>What to have ready</h2><p>The school&apos;s name and state, a phone number or email, what is wrong, and what would fix it if you know. Photos of the problem help. Please leave out children&apos;s names and faces.</p></section>
    <Ask title="Common questions" list={Q} />
  </Article></>
