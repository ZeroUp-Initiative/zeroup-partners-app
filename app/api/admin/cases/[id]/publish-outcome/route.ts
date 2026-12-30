import { NextRequest, NextResponse } from 'next/server'
import { verifyAdmin } from '@/lib/auth/verify-admin'
import { getAdminDb } from '@/lib/firebase/admin'
import { clean } from '@/lib/server/visitor'

const no = (error: string, status = 400) => NextResponse.json({ error }, { status })

/**
 * Shows partners what their money did, in the school's words or ours, and
 * closes the case. An admin reads it first: nothing about a child goes public
 * without a person checking it.
 */
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  if (!(await verifyAdmin(req))) return no('Admins only.', 401)
  const db = getAdminDb()
  if (!db) return no('Server Firestore is not configured.', 500)
  const b = (await req.json().catch(() => ({}))) as { note?: string; photos?: unknown }
  const note = clean(b.note, 3000), photos = (Array.isArray(b.photos) ? b.photos : []).filter((p): p is string => typeof p === 'string' && /^https:\/\//.test(p)).slice(0, 8)
  if (note.length < 10) return no('Write what changed.')
  try {
    const caseRef = db.collection('cases').doc(params.id), now = new Date()
    const { projectId, title } = await db.runTransaction(async (tx) => {
      const snap = await tx.get(caseRef)
      if (!snap.exists) throw new Error('Case not found.')
      const c = snap.data() as Record<string, any>
      if (!['published', 'outcome_submitted'].includes(c.status) || !c.projectId) throw new Error('There is no open project to report on.')
      if (!c.delivered) throw new Error('First record that the work is done.')
      if (c.share !== 'yes' && note.toLowerCase().includes(String(c.schoolName).toLowerCase())) throw new Error("They asked us not to use the school's name. Please take it out first.")
      const projectRef = db.collection('projects').doc(c.projectId), p = (await tx.get(projectRef)).data() as Record<string, any> | undefined
      if (!p) throw new Error('The project was removed.')
      tx.update(projectRef, { outcomeNote: note, outcomePhotos: photos, outcomeConfirmedAt: now })
      tx.update(caseRef, { status: 'closed', outcomeNote: note, outcomePhotos: photos, updatedAt: now, log: [...(c.log ?? []).map((l: any) => ({ ...l, at: l.at?.toDate?.() ?? new Date(l.at) })), { at: now, by: 'ZeroUp', what: 'showed partners what it did' }] })
      return { projectId: c.projectId as string, title: String(p.title || 'your project') }
    })
    // Everyone with an account who gave hears about it. Guests see it on their private page.
    let told = 0
    try {
      const gifts = await db.collection('payments').where('projectId', '==', projectId).get()
      const people = [...new Set(gifts.docs.map((d) => d.data() as Record<string, any>).filter((g) => g.status === 'approved' && g.userId && !String(g.userId).startsWith('guest_')).map((g) => g.userId as string))]
      for (let i = 0; i < people.length; i += 20) await Promise.all(people.slice(i, i + 20).map((userId) => db.collection('notifications').add({ userId, type: 'general', title: 'See what your gift did', message: `${title}: ${note.slice(0, 140)}`, link: `/projects/${projectId}`, read: false, createdAt: now })))
      told = people.length
    } catch (e) { console.error('[outcome] could not tell partners', e) }
    return NextResponse.json({ success: true, projectId, told })
  } catch (err: any) {
    return no(err?.message || 'That was not saved.', 409)
  }
}
