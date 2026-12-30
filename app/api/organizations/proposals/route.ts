import { NextRequest, NextResponse } from 'next/server'
import { getAdminDb } from '@/lib/firebase/admin'
import { verifyUser } from '@/lib/auth/verify-user'
import { activeOrgFor, toIso } from '@/lib/server/organizations'

export const dynamic = 'force-dynamic'

const MAX_OPEN = 5

export async function GET(req: NextRequest) {
  const caller = await verifyUser(req)
  if (!caller) return NextResponse.json({ error: 'You must be signed in.' }, { status: 401 })
  const db = getAdminDb()!
  const org = await activeOrgFor(db, caller.uid)
  if (!org) return NextResponse.json({ error: 'This organization account is not active.' }, { status: 403 })
  const [props, projs] = await Promise.all([
    db.collection('orgProposals').where('uid', '==', caller.uid).get(),
    db.collection('projects').where('ownerOrgId', '==', org.id).get(),
  ])
  const proposals = props.docs.map((d) => {
    const p = d.data() as Record<string, any>
    return { id: d.id, title: p.title, fundingGoal: p.fundingGoal, status: p.status, notes: p.notes || '', projectId: p.projectId || null, createdAt: toIso(p.createdAt) }
  }).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
  const projects = projs.docs.map((d) => {
    const p = d.data() as Record<string, any>
    return { id: d.id, title: p.title, fundingGoal: p.fundingGoal || 0, currentFunding: p.currentFunding || 0, status: p.status }
  })
  return NextResponse.json({ organization: { name: org.data.name, contactName: org.data.contactName }, proposals, projects })
}

// There is no POST: only ZeroUp creates projects (Admin > Home page).
