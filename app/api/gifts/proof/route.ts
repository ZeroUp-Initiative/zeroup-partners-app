import { NextRequest, NextResponse } from 'next/server'
import { verifyUser } from '@/lib/auth/verify-user'
import { saveFile } from '@/lib/server/files'
import { fromElsewhere, tooMany } from '@/lib/server/visitor'

export const dynamic = 'force-dynamic'
const no = (error: string, status = 400) => NextResponse.json({ error }, { status })

/** Keeps a signed-in partner's proof of payment where only that partner and admins can open it. */
export async function POST(req: NextRequest) {
  if (fromElsewhere(req)) return no('Please use the form on our website.', 403)
  const user = await verifyUser(req)
  if (!user) return no('Please sign in again.', 401)
  if (await tooMany(req)) return no('That was a lot of tries. Please wait a minute and try again.', 429)
  try {
    const proof = (await req.formData()).get('proof')
    if (!(proof instanceof File)) return no('Add your proof of payment, so we can match it to you.')
    const saved = await saveFile('proofs', proof, user.uid)
    return 'error' in saved ? no(saved.error) : NextResponse.json(saved)
  } catch (e) {
    console.error('[gifts/proof]', e)
    return no('Your proof did not upload. Please try again.', 500)
  }
}
