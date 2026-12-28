import { NextRequest, NextResponse } from 'next/server'
import { getAdminDb } from '@/lib/firebase/admin'
import { giftForFinance, signedByFinance } from '@/lib/server/finance'

export const dynamic = 'force-dynamic'

/**
 * Read-only, for ZeroUp Finance. Without `since` it returns every approved
 * contribution. With `since` it returns only what an admin decided after that
 * moment, so the usual five-minute check reads almost nothing.
 */
export async function GET(req: NextRequest) {
  const since = req.nextUrl.searchParams.get('since') ?? ''
  if (!(await signedByFinance(req.headers.get('x-finance-signature'), `contributions.${since}`))) {
    return NextResponse.json({ error: 'Not allowed.' }, { status: 401 })
  }
  const from = since ? new Date(since) : null
  if (from && isNaN(from.getTime())) return NextResponse.json({ error: 'Bad date.' }, { status: 400 })
  const db = getAdminDb()
  if (!db) return NextResponse.json({ error: 'Server not configured.' }, { status: 503 })
  try {
    const payments = db.collection('payments')
    const [paySnap, projSnap] = await Promise.all([
      (from ? payments.where('processedAt', '>=', from) : payments.where('status', '==', 'approved')).get(),
      from ? null : db.collection('projects').get(),
    ])
    const gifts = paySnap.docs
      .map((d) => giftForFinance(d.id, d.data() as Record<string, any>))
      .filter((g) => g.amount > 0)
    const projects = (projSnap?.docs ?? []).map((d) => {
      const p = d.data() as Record<string, any>
      return {
        id: d.id,
        title: String(p.title || 'Untitled project').trim().slice(0, 200),
        owner: p.ownerOrgName ? String(p.ownerOrgName).slice(0, 200) : null,
        goal: Number(p.fundingGoal) || null,
        raised: Number(p.currentFunding) || null,
        status: p.status ? String(p.status).slice(0, 40) : null,
      }
    })
    return NextResponse.json(
      { at: new Date().toISOString(), full: !from, gifts, projects },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  } catch (e) {
    console.error('[finance/contributions] failed:', e)
    return NextResponse.json({ error: 'Could not load contributions.' }, { status: 500 })
  }
}
