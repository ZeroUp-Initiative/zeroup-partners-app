import type { MetadataRoute } from 'next'
import { SITE } from '@/lib/facts'

// Everyone may read the public pages, AI assistants included. Private pages carry their own
// "keep out of search" header (next.config.mjs), which a search engine has to be able to see.
export default (): MetadataRoute.Robots => ({ rules: { userAgent: '*', allow: '/', disallow: '/api/' }, sitemap: `${SITE}/sitemap.xml` })
