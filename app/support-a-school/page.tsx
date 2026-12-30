import Link from 'next/link'
import { Article, Ask } from '@/components/site/article'
import { crumbs, Facts, faqData, orgAndSite, pageMeta } from '@/lib/seo'

const Q: [string, string][] = [
  ['How much does it cost to support a school?', 'You choose the amount. Projects are paid for by many partners together, so a small gift counts. You can also pay for all of one school need when it is open.'],
  ['Can I support a school from outside Africa?', 'Yes. Gifts are sent by bank transfer in naira, so ask your bank or transfer service to pay a Nigerian account. If that is hard, offer your help on this website and we will work it out with you.'],
  ['Can I choose which school gets my money?', 'You can choose a project. When a school has agreed to share its need, its project says what is needed and what it costs.'],
  ['Will I hear what my gift did?', 'Yes. You get a private link that shows your gift, your receipt number and the result when the work is done.'],
]
export const metadata = pageMeta('/support-a-school', 'How to Support a School in Africa | ZeroUp Partners', 'Pay for classrooms, desks, books, uniforms, school fees or teacher training. See how ZeroUp checks each need, where the money goes and how to start.')
export default () => <><Facts graph={[...orgAndSite, crumbs(['Support a school', '/support-a-school']), faqData(Q)]} />
  <Article title="How to support a school in Africa." lead="Choose a school project, give any amount by bank transfer, and follow it until the work is done. ZeroUp speaks to the school and checks the need and the price first." photo={['/images/site/class.jpg', 'Students in a yellow classroom clapping for their facilitator']} end={<Link className="btn" href="/#partner">Start here</Link>}>
    <section className="block"><h2>What you can help with</h2><ul className="gifts">
      <li><div><b>The building</b><span>Classrooms, roofs, water, light and toilets</span></div></li><li><div><b>Learning</b><span>Books, notebooks, desks, laptops and science kits</span></div></li><li><div><b>Each child</b><span>School fees, scholarships, uniforms, bags, shoes and meals</span></div></li><li><div><b>Teachers</b><span>Training and support for the people in front of the class</span></div></li></ul><p style={{ marginTop: 16 }}>What is open changes as schools write in and projects are paid for. <Link href="/projects">See the projects now</Link>.</p></section>
    <section className="block"><h2>How it works</h2><ol className="steps"><li><b>Choose.</b> Pick a project, or let us use your gift where it&apos;s needed most.</li><li><b>Give.</b> Send it by bank transfer and add your proof of payment. No account needed.</li><li><b>Follow.</b> Your private link shows your receipt number and what your gift did.</li></ol></section>
    <section className="block"><h2>How we know the need is real</h2><p>Before a school&apos;s letter can become a project, someone at ZeroUp speaks to the head teacher or whoever is in charge, sees the problem through a visit, a video call or clear photos, and gets a real price from a seller or builder. The school must also agree to what the public will read.</p></section>
    <section className="block"><h2>If you can&apos;t give money</h2><p>Teach, mentor, design, film, lend equipment, or introduce us to someone who can help. <Link href="/#more">See the other ways to help</Link>.</p></section>
    <Ask title="Common questions" list={Q} />
  </Article></>
