import Link from 'next/link'
import { Article, Ask } from '@/components/site/article'
import { crumbs, Facts, faqData, orgAndSite, pageMeta } from '@/lib/seo'

const Q: [string, string][] = [
  ['Can we give in our company\'s name?', 'Yes. Choose "An organisation" in the second step and add its name. No account is needed.'],
  ['Can a church, alumni group or foundation partner?', 'Yes. Any group can, in the same way as a company.'],
  ['Do we get a receipt?', 'Yes. When a person at ZeroUp confirms the payment, your private page shows the receipt number.'],
  ['Can we support an event?', 'Yes. The LENS Education Summit is open to partners. Tell us you are interested and someone at ZeroUp will be in touch.'],
]
export const metadata = pageMeta('/for-companies', 'Education CSR and Company Partnerships | ZeroUp Partners', 'Companies, foundations, churches and alumni groups can fund a school project, sponsor the LENS Education Summit or share staff skills with ZeroUp Initiative.')
export default () => <><Facts graph={[...orgAndSite, crumbs(['For companies', '/for-companies']), faqData(Q)]} />
  <Article title="Partner as a company or group." lead="Fund a school project, back an education summit, or share what your people know. ZeroUp does the checking and shows you what it did." photo={['/images/site/team.jpg', 'Three TechChange volunteers laughing together in a classroom']} end={<Link className="btn" href="/#partner">Partner with us</Link>}>
    <section className="block"><h2>Ways to partner</h2><ul className="gifts"><li><div><b>Fund a project</b><span>Pay for part or all of a project, in your organisation&apos;s name</span></div></li><li><div><b>Back the LENS Education Summit</b><span>Policymakers, school leaders, teachers and students in one room, in Calabar</span></div></li><li><div><b>Share skills</b><span>Let your staff teach, mentor, design, film, write or build</span></div></li><li><div><b>Give technology</b><span>Devices, tools or internet access for learning</span></div></li></ul></section>
    <section className="block"><h2>What you can show for it</h2><p>A receipt number for each gift, a project page that shows what came in, and a written result when the work is done. Money for a project is kept in that project&apos;s own fund.</p></section>
    <Ask title="Common questions" list={Q} />
  </Article></>
