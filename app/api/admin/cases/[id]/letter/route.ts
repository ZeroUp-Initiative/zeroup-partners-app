import { NextRequest, NextResponse } from 'next/server'
import { verifyAdmin } from '@/lib/auth/verify-admin'
import { getAdminDb } from '@/lib/firebase/admin'
import { clean, newKey } from '@/lib/server/visitor'

const no = (error: string, status = 400) => NextResponse.json({ error }, { status })
/** Admin side of a school's letter: write to the school, prepare the public version, or make a fresh private link. */
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  if (!(await verifyAdmin(req))) return no('Admins only.', 401)
  const db = getAdminDb()
  if (!db) return no('Server not configured.', 503)
  const ref = db.collection('cases').doc(params.id), snap = await ref.get()
  if (!snap.exists) return no('Not found.', 404)
  const d = snap.data() as Record<string, any>, b = (await req.json().catch(() => ({}))) as Record<string, unknown>, now = new Date()
  if (d.source !== 'letter') return no('This case came from an older school account.', 409)
  if (b.do === 'write') {
    const text = clean(b.text, 3000)
    if (text.length < 2) return no('Write a few words first.')
    await ref.update({ messages: [...(d.messages ?? []).map((m: any) => ({ ...m, at: m.at?.toDate?.() ?? new Date(m.at) })), { from: 'zeroup', text, at: now }], updatedAt: now })
  } else if (b.do === 'ask') {
    if (d.isPrivate || d.share === 'no') return no('The school asked us to keep this private.', 409)
    const letter = { title: clean(b.title, 60), who: clean(b.who, 80), say: clean(b.say, 420), ask: clean(b.ask, 160), state: 'asked' }
    if (letter.title.length < 3 || letter.who.length < 3 || letter.say.length < 20 || letter.ask.length < 3) return no('Fill in every part of the letter.')
    if (d.share === 'anon' && `${letter.title} ${letter.who} ${letter.say} ${letter.ask}`.toLowerCase().includes(String(d.schoolName).toLowerCase())) return no("This school asked us not to use its name. Please take it out of the letter.")
    await ref.update({ letter, updatedAt: now })
  } else if (b.do === 'link') {
    const { key, hash } = await newKey()
    await ref.update({ track: [...(d.track ?? []), hash].slice(-5), updatedAt: now })
    return NextResponse.json({ ok: true, key })
  } else return no('Nothing to do.')
  return NextResponse.json({ ok: true })
}
