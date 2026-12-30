import type { MetadataRoute } from 'next'
import { SITE } from '@/lib/facts'
import { publicProjects } from '@/lib/server/projects'

export const dynamic = 'force-dynamic'
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const projects = await publicProjects()
  return [...['', '/projects', '/about', '/support-a-school', '/for-schools', '/for-companies'].map((p) => ({ url: SITE + p })), ...projects.map((p) => ({ url: `${SITE}/projects/${p.id}`, ...(p.changed ? { lastModified: p.changed } : {}) }))]
}
