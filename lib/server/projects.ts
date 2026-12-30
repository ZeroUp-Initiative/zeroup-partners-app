import 'server-only'
import { getAdminDb } from '@/lib/firebase/admin'
import type { Project } from '@/lib/types'

const PUBLIC = new Set(['open', 'fully-funded', 'closed'])
const time = (v: any) => { const t = v?.toDate?.() ?? (v ? new Date(v) : null); return t && !isNaN(t.getTime()) ? (t as Date) : null }
export type PublicProject = Project & { changed: Date | null; made: Date | null; partners: number }

let kept: { at: number; list: PublicProject[] } | null = null
/** Every project the public may read, newest first. Contact details never leave here. */
export async function publicProjects(): Promise<PublicProject[]> {
  if (kept && Date.now() - kept.at < 60_000) return kept.list
  const db = getAdminDb()
  if (!db) return kept?.list ?? []
  try {
    const [p, g] = await Promise.all([db.collection('projects').get(), db.collection('payments').where('status', '==', 'approved').get()]), gave = new Map<string, Set<string>>()
    for (const d of g.docs) { const x = d.data() as any; if (x.projectId && x.userId) (gave.get(x.projectId) ?? gave.set(x.projectId, new Set()).get(x.projectId)!).add(x.userId) }
    const list = p.docs.map((d) => { const { contactName, contactEmail, contactPhone, submittedByEmail, adminNotes, ...x } = d.data() as any; return { ...x, id: d.id, title: String(x.title || '').trim(), made: time(x.createdAt), changed: time(x.outcomeConfirmedAt) ?? time(x.updatedAt) ?? time(x.createdAt), partners: gave.get(d.id)?.size ?? 0 } as PublicProject })
      .filter((x) => x.title && PUBLIC.has(x.status as string)).sort((a, b) => Number(b.made) - Number(a.made))
    kept = { at: Date.now(), list }
    return list
  } catch (e) { console.error('[projects]', e); return kept?.list ?? [] }
}
export const plain = (t: unknown, max = 155) => { const s = String(t || '').replace(/\s+/g, ' ').trim(); return s.length <= max ? s : `${s.slice(0, max - 1).replace(/\s+\S*$/, '').replace(/[,;:.]$/, '')}…` }
