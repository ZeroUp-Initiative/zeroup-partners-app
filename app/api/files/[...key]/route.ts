import { NextRequest, NextResponse } from 'next/server'
import { verifyAdmin } from '@/lib/auth/verify-admin'
import { readFile } from '@/lib/server/files'

export const dynamic = 'force-dynamic'
/** Proofs of payment and school photos, for admins only. */
export async function GET(req: NextRequest, { params }: { params: { key: string[] } }) {
  if (!(await verifyAdmin(req))) return NextResponse.json({ error: 'Admins only.' }, { status: 401 })
  const key = params.key.join('/')
  if (!/^(proofs|letters)\/\d{4}-\d{2}\/[a-f0-9-]{36}\.\w{3,4}$/.test(key)) return NextResponse.json({ error: 'Not found.' }, { status: 404 })
  const f = await readFile(key)
  if (!f) return NextResponse.json({ error: 'Not found.' }, { status: 404 })
  return new NextResponse(f.body, { headers: { 'Content-Type': f.type, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox" } })
}
