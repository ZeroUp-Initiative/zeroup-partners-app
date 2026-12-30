import { NextRequest, NextResponse } from 'next/server'
import { getAdminDb } from '@/lib/firebase/admin'
import { saveFile } from '@/lib/server/files'
import { clean, contactOf, fromElsewhere, newKey, sha, tellAdmins, tooMany } from '@/lib/server/visitor'

export const dynamic = 'force-dynamic'
const WAYS = ['Skills', 'Mentorship', 'Technology', 'Networks', 'Research', 'Summit']
const no = (error: string, status = 400) => NextResponse.json({ error }, { status })

/**
 * Partner without an account. Money becomes a pending contribution exactly like
 * one logged by a signed-in partner: an admin checks the proof and approves it,
 * and ZeroUp Finance then reads it. Any other way of helping becomes an offer.
 */
export async function POST(req: NextRequest) {
  if (fromElsewhere(req)) return no('Please use the form on our website.', 403)
  if (await tooMany(req)) return no('That was a lot of tries. Please wait a minute and try again.', 429)
  let f: FormData
  try { f = await req.formData() } catch { return no('Please fill in the form again.') }
  if (clean(f.get('website'), 50)) return NextResponse.json({ ok: true, key: 'x' }) // only a robot fills this in
  const db = getAdminDb()
  if (!db) return no('We could not save this just now. Please try again.', 503)

  const name = clean(f.get('name'), 120), org = clean(f.get('org'), 160), who = f.get('who') === 'org' ? 'organisation' : 'person'
  const contact = contactOf(f.get('reach')), way = clean(f.get('way'), 20) || 'Money'
  if (name.length < 2) return no('Add your name.')
  if (!contact) return no('Add a phone number or email we can use.')
  if (who === 'organisation' && org.length < 2) return no("Add the organisation's name.")
  const shownName = who === 'organisation' ? org : name
  const { key, hash } = await newKey()

  try {
    if (way !== 'Money') {
      const offer = clean(f.get('offer'), 1500)
      if (!WAYS.includes(way) || offer.length < 3) return no('Tell us in a few words what you could offer.')
      await db.collection('offers').add({ way, offer, name, organisation: org || null, ...contact, status: 'new', track: [hash], createdAt: new Date() })
      await tellAdmins(`New offer: ${way}`, `${shownName} would like to help with ${way.toLowerCase()}.`, '/admin/offers')
      return NextResponse.json({ ok: true, key })
    }

    const amount = Math.round(Number(clean(f.get('amount'), 20).replace(/[,₦\s]/g, '')) * 100) / 100
    if (!(amount >= 100) || amount > 1e9) return no('Choose an amount of ₦100 or more.')
    const proof = f.get('proof')
    if (!(proof instanceof File)) return no('Add your proof of payment, so we can match it to you.')
    const cause = clean(f.get('cause'), 100) || 'general'
    let projectTitle = 'General Contribution'
    if (cause !== 'general') {
      const p = /^[\w-]+$/.test(cause) ? await db.collection('projects').doc(cause).get() : null
      if (!p?.exists || (p.data() as any).status !== 'open') return no('That project has just closed. Please choose another one.', 409)
      projectTitle = String((p.data() as any).title || '')
    }
    // Pressing the button twice must not record the money twice.
    const once = clean(f.get('once'), 64)
    const id = /^[\w-]{16,64}$/.test(once) ? `g_${(await sha(once)).slice(0, 24)}` : `g_${hash.slice(0, 24)}`
    if ((await db.collection('payments').doc(id).get()).exists) return NextResponse.json({ ok: true, again: true })
    // A partner who already has an account keeps one history, signed in or not.
    const known = contact.email ? (await db.collection('users').where('email', '==', contact.email).limit(1).get()).docs[0] : undefined
    const saved = await saveFile('proofs', proof, known?.id)
    if ('error' in saved) return no(saved.error)
    const [first, ...rest] = shownName.split(/\s+/), often = f.get('often') === 'Monthly' ? 'monthly' : 'once'
    await db.collection('payments').doc(id).create({
      userId: known?.id ?? `guest_${(await sha(contact.email ?? contact.phone!)).slice(0, 24)}`, guest: true, kind: who,
      userFirstName: first, userLastName: rest.join(' '), userFullName: shownName, contactName: name,
      hideName: f.get('hide') === '1', userEmail: contact.email, userPhone: contact.phone, amount, date: new Date(), often,
      description: often === 'monthly' ? 'Given on the website, wants to give every month' : 'Given on the website',
      projectId: cause, projectTitle, proofURL: saved.url, status: 'pending', referrerDreamerId: clean(f.get('ref'), 64) || null, track: [hash], createdAt: new Date(),
    })
    await tellAdmins('New gift to check', `${shownName} sent ₦${amount.toLocaleString('en-NG')} for ${projectTitle}.`, '/admin/transactions')
    return NextResponse.json({ ok: true, key })
  } catch (e) {
    console.error('[partner]', e)
    return no('We could not save this just now. Nothing was lost on your side, please try again.', 500)
  }
}
