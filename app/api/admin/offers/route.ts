import { NextRequest, NextResponse } from 'next/server'
import { verifyAdmin } from '@/lib/auth/verify-admin'
import { getAdminDb } from '@/lib/firebase/admin'

export const dynamic = 'force-dynamic'
/** People who offered something other than money. */
export async function GET(req: NextRequest) {
  if (!(await verifyAdmin(req))) return NextResponse.json({ error: 'Admins only.' }, { status: 401 })
  const s = await getAdminDb()!.collection('offers').orderBy('createdAt', 'desc').limit(300).get()
  return NextResponse.json({ offers: s.docs.map((d) => { const { track, createdAt, ...o } = d.data() as Record<string, any>; return { ...o, id: d.id, createdAt: createdAt?.toDate?.().toISOString() ?? null } }) })
}
export async function PATCH(req: NextRequest) {
  if (!(await verifyAdmin(req))) return NextResponse.json({ error: 'Admins only.' }, { status: 401 })
  const b = (await req.json().catch(() => ({}))) as { id?: string; status?: string }
  if (!/^[\w-]+$/.test(b.id ?? '') || !['new', 'talking', 'done'].includes(b.status ?? '')) return NextResponse.json({ error: 'Nothing to do.' }, { status: 400 })
  await getAdminDb()!.collection('offers').doc(b.id!).update({ status: b.status, updatedAt: new Date() })
  return NextResponse.json({ ok: true })
}
