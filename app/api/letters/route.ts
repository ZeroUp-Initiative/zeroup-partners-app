import { NextRequest, NextResponse } from 'next/server'
import { getAdminDb } from '@/lib/firebase/admin'
import { saveFile } from '@/lib/server/files'
import { clean, contactOf, fromElsewhere, newKey, tellAdmins, tooMany } from '@/lib/server/visitor'
import { ABOUT, type About } from '@/lib/letters'
import { FROM, type From } from '@/lib/cases'

export const dynamic = 'force-dynamic'
const no = (error: string, status = 400) => NextResponse.json({ error }, { status })

/** A school, or anyone who knows of a need, tells us about it. No account: they get a private link to follow it. */
export async function POST(req: NextRequest) {
  if (fromElsewhere(req)) return no('Please use the form on our website.', 403)
  if (await tooMany(req)) return no('That was a lot of tries. Please wait a minute and try again.', 429)
  let f: FormData
  try { f = await req.formData() } catch { return no('Please fill in the form again.') }
  if (clean(f.get('website'), 50)) return NextResponse.json({ ok: true, key: 'x' })
  const about = clean(f.get('about'), 30) as About, narrative = clean(f.get('story'), 5000), contact = contactOf(f.get('reach'))
  const schoolName = clean(f.get('school'), 160), state = clean(f.get('state'), 60), schoolContactName = clean(f.get('person'), 160)
  const from = (String(f.get('from')) in FROM ? String(f.get('from')) : 'school') as From, itself = from === 'school'
  if (!(about in ABOUT)) return no("Choose what it's about.")
  if (narrative.length < 15) return no("Tell us a little more about what's happening.")
  if (schoolName.length < 3) return no(itself ? "Add your school's name." : 'Tell us which school or place this is about.')
  if (!state) return no('Add your state.')
  if (schoolContactName.length < 2) return no('Add your name.')
  if (!contact) return no('Add a phone number or email we can use.')
  // A child's safety is private whatever else the form says.
  // Only a school can let us use its name. Anyone else can only let us share the story without names.
  const asked = String(f.get('share')), isPrivate = about === 'safety', share = isPrivate || !['yes', 'anon'].includes(asked) ? 'no' : itself ? asked : 'anon'
  const db = getAdminDb()
  if (!db) return no('We could not save this just now. Please try again.', 503)
  try {
    const photos: string[] = []
    for (const p of f.getAll('photos').slice(0, 4)) if (p instanceof File && p.size) {
      const s = await saveFile('letters', p)
      if ('error' in s) return no(s.error)
      photos.push(s.url)
    }
    const { key, hash } = await newKey(), now = new Date()
    const doc = await db.collection('cases').add({
      source: 'letter', from, schoolId: `letter_${hash.slice(0, 20)}`, schoolName, state, schoolContactName, contactEmail: contact.email, contactPhone: contact.phone,
      title: `${ABOUT[about][0]} at ${schoolName}`.slice(0, 160), about, caseType: ABOUT[about][1], narrative, ask: clean(f.get('fix'), 500),
      share, isPrivate, letter: null, urgency: isPrivate ? 'high' : 'medium', beneficiaryDisplayName: '', anonymize: share !== 'yes', estimatedCost: 0, budgetItems: [],
      photos, documents: [], consentConfirmed: false, status: 'submitted', adminNotes: '', messages: [], calls: [], checks: {}, log: [{ at: now, by: schoolContactName, what: 'wrote to us' }], track: [hash], createdAt: now, updatedAt: now,
    })
    await tellAdmins(isPrivate ? "URGENT: a child's safety" : `${FROM[from]} has written to us`, isPrivate ? 'Please open it now. It is private.' : `${schoolName}, ${state}: ${ABOUT[about][0].toLowerCase()}.`, `/admin/cases?open=${doc.id}`)
    return NextResponse.json({ ok: true, key })
  } catch (e) {
    console.error('[letters]', e)
    return no('We could not save this just now. Please try again.', 500)
  }
}
