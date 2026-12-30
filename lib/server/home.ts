import 'server-only'
import { getAdminDb } from '@/lib/firebase/admin'
import { FILL, type HomeData, type HomeProject, type Poster } from '@/lib/fill'

const DAY = 86_400_000
const EMPTY: HomeData = { lead: null, posters: [], done: [], doneTotal: 0, letters: [], causes: [] }
/** Today in Nigeria, as YYYY-MM-DD. */
const dayAt = (t: number) => new Date(t + 3_600_000).toISOString().slice(0, 10)

/** A long description, cut at the end of a sentence or a word and never inside one. */
export function short(text: unknown, max = 130) {
  const t = String(text || '').replace(/\s+/g, ' ').trim()
  if (t.length <= max) return t
  const cut = t.slice(0, max + 1), stop = cut.lastIndexOf('. ')
  return stop > 50 ? cut.slice(0, stop + 1) : `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:]$/, '')}…`
}

/** Pure, so the date rules can be tested: which project leads, which wait beside it, what is finished. */
export function arrange(projects: Record<string, any>[], gifts: { userId?: string; projectId?: string; amount?: number }[], cases: Record<string, any>[], now = Date.now()): HomeData {
  const today = dayAt(now), monthAgo = dayAt(now - 30 * DAY)
  const shown: { p: HomeProject; lead: boolean }[] = []
  for (const d of projects) {
    const s = d.poster as Poster | undefined
    if (!s?.show || (s.until && s.until < today) || !(d.status === 'open' || (s.event && d.status === 'fully-funded'))) continue
    const ends = s.event?.ends || s.event?.starts || null
    if (ends && ends < monthAgo) continue
    const kind = s.kind in FILL ? s.kind : 'naira', goalMoney = Number(d.fundingGoal) || 0, given = Number(d.currentFunding) || 0
    const goal = kind === 'naira' ? goalMoney : Math.max(1, Math.round(Number(s.count) || 1))
    shown.push({ lead: !!s.lead, p: {
      id: d.id, title: String(d.title || ''), line: s.line || short(d.description), kind, unit: s.unit || FILL[kind][2], goal,
      have: kind === 'naira' ? given : goalMoney ? Math.min(goal, Math.floor((given / goalMoney) * goal + 1e-9)) : 0,
      color: s.color || 'teal', photo: s.photo || d.imageUrl || null,
      event: s.event ? { starts: s.event.starts || null, ends, place: s.event.place || null, stage: ends && ends < today ? 'after' : s.event.starts && s.event.starts <= today ? 'during' : 'before' } : null,
    } })
  }
  const lead = (shown.find((x) => x.lead) ?? null)?.p ?? null
  const posters = shown.map((x) => x.p).filter((p) => p !== lead && p.event?.stage !== 'after').slice(0, 4)

  const givers = new Map<string, Set<string>>()
  for (const g of gifts) if (g.projectId && g.userId) (givers.get(g.projectId) ?? givers.set(g.projectId, new Set()).get(g.projectId)!).add(g.userId)
  const done = projects.filter((d) => ['fully-funded', 'closed'].includes(d.status) && Number(d.currentFunding) >= 5000 && !(d.poster?.event && shown.some((x) => x.p.id === d.id)))
    .map((d) => ({ id: d.id, title: String(d.title || '').trim(), line: d.poster?.line || short(d.description), goal: Number(d.fundingGoal) || 0, given: Number(d.currentFunding) || 0, partners: givers.get(d.id)?.size ?? 0 }))
    .sort((a, b) => b.given - a.given)

  // Only a version the school has read and agreed to. A private case never gets this far.
  const letters = cases.filter((c) => c.letter?.state === 'approved' && c.share !== 'no' && !c.isPrivate && ['verified', 'published', 'outcome_submitted', 'closed'].includes(c.status))
    .slice(0, 5).map((c) => ({ id: c.id, title: c.letter.title, who: c.letter.who, say: c.letter.say, ask: c.letter.ask, at: (c.status === 'closed' ? 3 : c.projectId ? 2 : 1) as 1 | 2 | 3, projectId: c.projectId || null }))
  const open = projects.filter((d) => d.status === 'open')
  return { lead, posters, done: done.slice(0, 6), doneTotal: done.reduce((n, d) => n + d.given, 0), letters, causes: open.map((d) => ({ id: d.id, title: String(d.title || '') })) }
}

let kept: { at: number; data: HomeData } | null = null
export async function homeData(fresh = false): Promise<HomeData> {
  if (!fresh && kept && Date.now() - kept.at < 30_000) return kept.data
  try {
    const db = getAdminDb()
    if (!db) return kept?.data ?? EMPTY
    const [p, g, c] = await Promise.all([db.collection('projects').get(), db.collection('payments').where('status', '==', 'approved').get(), db.collection('cases').get()])
    const rows = (s: { docs: { id: string; data(): any }[] }): Record<string, any>[] => s.docs.map((d) => ({ ...(d.data() as Record<string, any>), id: d.id }))
    const data = arrange(rows(p), rows(g), rows(c))
    kept = { at: Date.now(), data }
    return data
  } catch (e) {
    console.error('[home]', e)
    return kept?.data ?? EMPTY
  }
}
