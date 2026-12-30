import { ABOUT_FAQ, FAQ, PROGRAMS, SITE, WHAT, ZEROUP } from '@/lib/facts'
import { plain, publicProjects } from '@/lib/server/projects'

export const dynamic = 'force-dynamic'
const naira = (n: number) => `₦${Number(n || 0).toLocaleString('en-NG')}`
/** A plain summary for AI assistants, made from the same facts as the pages, so it is never out of date. */
export async function GET() {
  const projects = await publicProjects()
  const text = `# ZeroUp Partners\n\n> ${WHAT}\n\n## Pages\n\n- [Give or offer help](${SITE}/)\n- [Projects](${SITE}/projects)\n- [About](${SITE}/about)\n- [How to support a school](${SITE}/support-a-school)\n- [Help for schools](${SITE}/for-schools)\n- [Companies and groups](${SITE}/for-companies)\n- [ZeroUp Initiative, the organisation](${ZEROUP}/)\n\n## Projects\n\n${projects.map((p) => `- [${p.title}](${SITE}/projects/${p.id}): ${plain(p.poster?.line || p.description, 200)} ${naira(p.currentFunding)} given of ${naira(p.fundingGoal)}. ${p.status === 'open' ? 'Open for gifts' : p.status === 'closed' ? 'Finished' : 'Fully funded'}.`).join('\n') || 'None are open right now.'}\n\n## What ZeroUp Initiative runs\n\n${PROGRAMS.map(([a, b]) => `- ${a}: ${b}`).join('\n')}\n\n## Questions and answers\n\n${[...ABOUT_FAQ, ...FAQ].map(([q, a]) => `### ${q}\n\n${a}`).join('\n\n')}\n`
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=600' } })
}
