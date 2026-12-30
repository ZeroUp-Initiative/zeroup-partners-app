import { NextRequest, NextResponse } from 'next/server'
import { verifyUser } from '@/lib/auth/verify-user'
import { readFile } from '@/lib/server/files'

export const dynamic = 'force-dynamic'
/** Proofs of payment and school photos. For admins, and for the partner who sent the proof. */
export async function GET(req: NextRequest, { params }: { params: { key: string[] } }) {
  const user = await verifyUser(req)
  if (!user) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 })
  const key = params.key.join('/')
  if (!/^(proofs|letters)\/\d{4}-\d{2}\/[a-f0-9-]{36}\.\w{3,4}$/.test(key)) return NextResponse.json({ error: 'Not found.' }, { status: 404 })
  const f = await readFile(key)
  // A file that is not theirs looks exactly like one that does not exist.
  if (!f || (f.owner !== user.uid && !user.isAdmin)) return NextResponse.json({ error: 'Not found.' }, { status: 404 })
  return new NextResponse(f.body, { headers: { 'Content-Type': f.type, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox" } })
}
