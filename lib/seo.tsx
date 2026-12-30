import type { Metadata } from 'next'
import { FAQ, SITE, WHAT, ZEROUP } from '@/lib/facts'

/** Title, description and one true address for a public page. */
export function pageMeta(path: string, title: string, description: string, image?: string): Metadata {
  const url = SITE + (path === '/' ? '' : path), images = image ? [image] : [{ url: '/images/site/share.jpg', width: 1200, height: 630, alt: 'A student holds up the poster his class drew. ZeroUp Partners.' }]
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url, images, siteName: 'ZeroUp Partners', type: 'website', locale: 'en_GB' }, twitter: { card: 'summary_large_image', title, description, images: images.map((i) => typeof i === 'string' ? i : i.url) } }
}

const ORG = `${ZEROUP}/#organization`
const org = {
  '@type': 'NGO', '@id': ORG, name: 'ZeroUp Initiative', alternateName: ['ZeroUp', 'ZeroUp Africa'], url: ZEROUP, logo: `${SITE}/images/site/logo.png`,
  description: 'A youth-led organisation working to improve education across Africa through skill-based learning, storytelling, technology and support for schools.',
  founder: { '@type': 'Person', name: 'Magnus Imam', url: `${ZEROUP}/team/magnus-imam` }, areaServed: { '@type': 'Place', name: 'Africa' },
  address: { '@type': 'PostalAddress', addressRegion: 'Cross River', addressCountry: 'NG' },
  sameAs: ['https://instagram.com/zeroupinitiative', 'https://linkedin.com/company/zeroup-initiative', 'https://youtube.com/@zeroupinitiative'],
}
const site = { '@type': 'WebSite', '@id': `${SITE}/#website`, name: 'ZeroUp Partners', url: SITE, description: WHAT, inLanguage: 'en', publisher: { '@id': ORG } }
export const faqData = (list: [string, string][]) => ({ '@type': 'FAQPage', mainEntity: list.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) })
export const homeFacts = [org, site, faqData(FAQ)]
export const crumbs = (...items: [string, string][]) => ({ '@type': 'BreadcrumbList', itemListElement: [['ZeroUp Partners', '/'], ...items].map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + path })) })
export const orgAndSite = [org, site]

/** Facts in the form search engines read. `<` is escaped so no text can close the script. */
export const Facts = ({ graph }: { graph: object[] }) => <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c') }} />
