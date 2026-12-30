import { NextRequest, NextResponse } from 'next/server'
import { getAdminDb } from '@/lib/firebase/admin'
import { clean, fromElsewhere, sha, tellAdmins, tooMany } from '@/lib/server/visitor'
import type { Tracked } from '@/lib/letters'

export const dynamic = 'force-dynamic'
const no = (error: string, status = 400) => NextResponse.json({ error }, { status })
const iso = (v: any) => (v?.toDate?.() ?? new Date(v ?? 0)).toISOString()

async function find(req: NextRequest) {
  const key = req.headers.get('x-track-key') ?? '', db = getAdminDb()
  if (!/^[a-f0-9]{48}$/.test(key) || !db) return null
  const hash = await sha(key)
  const found = await Promise.all((['payments', 'cases', 'offers'] as const).map(async (c) => ({ c, d: (await db.collection(c).where('track', 'array-contains', hash).limit(1).get()).docs[0] })))
  const hit = found.find((x) => x.d)
  return hit ? { db, kind: hit.c, id: hit.d.id, d: hit.d.data() as Record<string, any> } : null
}

/** What the person holding a private link may see. The key travels in a header, so it never lands in a log. */
export async function GET(req: NextRequest) {
  if (await tooMany(req)) return no('Please wait a minute and try again.', 429)
  const t = await find(req)
  if (!t) return no('This link is not right, or it is no longer in use.', 404)
  const { d } = t
  let out: Tracked
  if (t.kind === 'payments') {
    const p = d.projectId && d.projectId !== 'general' ? ((await t.db.collection('projects').doc(d.projectId).get()).data() as Record<string, any> | undefined) : undefined
    out = { is: 'gift', name: d.contactName || d.userFullName, amount: d.amount, project: d.projectTitle, projectId: p ? d.projectId : null, often: d.often, status: d.status === 'rejected' ? 'declined' : d.status, why: d.status === 'approved' || d.status === 'pending' ? null : d.adminDescription || null, receipt: d.status === 'approved' ? `ZUP-${t.id.slice(0, 8).toUpperCase()}` : null, on: iso(d.createdAt), have: p ? Number(p.currentFunding) || 0 : null, goal: p ? Number(p.fundingGoal) || 0 : null, outcome: p?.outcomeNote || null }
  } else if (t.kind === 'offers') out = { is: 'offer', name: d.name, way: d.way, offer: d.offer, status: d.status }
  else out = { is: 'case', from: d.from ?? 'school', school: d.schoolName, title: d.title, about: d.about, say: d.narrative, stage: d.status === 'closed' ? 3 : d.projectId ? 2 : d.status === 'verified' ? 1 : 0, closed: d.status === 'rejected', private: !!d.isPrivate, share: d.share, needs: ['needs_info', 'rejected'].includes(d.status) ? d.verificationNotes || null : null, letter: d.letter ?? null, messages: (d.messages ?? []).map((m: any) => ({ from: m.from, text: m.text, at: iso(m.at) })), projectId: d.projectId || null, canReport: d.status === 'published' }
  return NextResponse.json(out, { headers: { 'Cache-Control': 'no-store' } })
}

/** What a school can do from its link: write to us, agree to its public letter, ask for changes, take it down, or tell us how it ended. */
export async function POST(req: NextRequest) {
  if (fromElsewhere(req)) return no('Please use the form on our website.', 403)
  if (await tooMany(req)) return no('Please wait a minute and try again.', 429)
  const t = await find(req)
  if (!t || t.kind !== 'cases') return no('This link is not right, or it is no longer in use.', 404)
  const b = (await req.json().catch(() => ({}))) as { do?: string; text?: string }, text = clean(b.text, 3000), { d } = t
  const ref = t.db.collection('cases').doc(t.id), link = `/admin/cases?open=${t.id}`, now = new Date()
  const plain = (d.messages ?? []).map((m: any) => ({ ...m, at: new Date(iso(m.at)) }))
  if (['rejected', 'closed'].includes(d.status) && b.do !== 'down') return no('This case is finished. Please write to us with a new one.', 409)
  switch (b.do) {
    case 'write':
      if (text.length < 2) return no('Write a few words first.')
      if (plain.length >= 200) return no('This conversation is full. Please call us.')
      await ref.update({ messages: [...plain, { from: 'school', text, at: now }], ...(d.status === 'needs_info' ? { status: 'submitted' } : {}), updatedAt: now })
      await tellAdmins(`${d.schoolName} wrote back`, text.slice(0, 120), link); break
    case 'agree':
      if (d.letter?.state !== 'asked' || d.isPrivate) return no('There is no letter waiting for your answer.', 409)
      await ref.update({ letter: { ...d.letter, state: 'approved', agreedAt: now.toISOString() }, consentConfirmed: true, updatedAt: now })
      await tellAdmins(`${d.schoolName} agreed to its letter`, 'It can now be read on the home page once the case is checked.', link); break
    case 'change':
      if (!d.letter || text.length < 2) return no('Tell us what to change.')
      await ref.update({ letter: { ...d.letter, state: 'changes' }, messages: [...plain, { from: 'school', text: `Please change the letter: ${text}`, at: now }], updatedAt: now })
      await tellAdmins(`${d.schoolName} asked for a change`, text.slice(0, 120), link); break
    case 'down':
      if (!d.letter) return no('There is no letter to take down.', 409)
      await ref.update({ letter: { ...d.letter, state: 'changes' }, share: 'no', updatedAt: now })
      await tellAdmins(`${d.schoolName} took its letter down`, 'It is no longer on the home page.', link); break
    case 'report':
      if (d.status !== 'published' || text.length < 10) return no('Tell us what changed at your school.')
      await ref.update({ status: 'outcome_submitted', outcomeNote: text, outcomePhotos: [], outcomeSubmittedAt: now, updatedAt: now })
      await tellAdmins(`${d.schoolName} told us how it ended`, text.slice(0, 120), link); break
    default: return no('Nothing to do.')
  }
  return NextResponse.json({ ok: true })
}
