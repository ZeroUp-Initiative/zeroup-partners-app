import { NextRequest, NextResponse } from 'next/server'
import { verifyUser } from '@/lib/auth/verify-user'
import { getAdminDb } from '@/lib/firebase/admin'
import { APP_URL } from '@/lib/app-url'
import { CHECKS, notReady } from '@/lib/cases'
import { clean, newKey } from '@/lib/server/visitor'
import { sendTemplateEmail } from '@/lib/server/email-templates'

export const dynamic = 'force-dynamic'
const no = (error: string, status = 400) => NextResponse.json({ error }, { status })
const naira = (n: number) => `₦${n.toLocaleString('en-NG')}`

/** Every step an admin takes on a letter. Each one is written into the case's history with who did it. */
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const me = await verifyUser(req)
  if (!me?.isAdmin) return no('Admins only.', 401)
  const db = getAdminDb()
  if (!db) return no('Server not configured.', 503)
  const ref = db.collection('cases').doc(params.id), snap = await ref.get()
  if (!snap.exists) return no('Not found.', 404)
  const c = snap.data() as any, b = (await req.json().catch(() => ({}))) as Record<string, any>, now = new Date()
  const by = `${me.profile.firstName ?? ''} ${me.profile.lastName ?? ''}`.trim() || me.email || 'An admin'
  const dated = (list: any[] | undefined) => (list ?? []).map((m) => ({ ...m, at: m.at?.toDate?.() ?? new Date(m.at) }))
  const over = ['rejected', 'closed'].includes(c.status), text = clean(b.text, 3000)
  if (over && b.do !== 'link') return no('This one is finished.', 409)

  let change: Record<string, unknown> = {}, what = '', tell = ''
  switch (b.do) {
    case 'take': change = { handler: { id: me.uid, name: by } }; what = 'took this on'; break
    case 'call': {
      const who = clean(b.who, 120)
      if (who.length < 2 || text.length < 5) return no('Write who you spoke to and what they said.')
      change = { calls: [...dated(c.calls), { at: now, by, who, text }], ...(c.handler ? {} : { handler: { id: me.uid, name: by } }) }; what = `spoke to ${who}`; break
    }
    case 'check': {
      if (!(b.check in CHECKS)) return no('Choose one of the checks.')
      if (c.projectId) return no('This is already a project.', 409)
      const checks = { ...(c.checks ?? {}) }, name = CHECKS[b.check as keyof typeof CHECKS]
      if (b.on) checks[b.check] = by; else delete checks[b.check]
      // Taking a check back means it is no longer checked.
      change = { checks, ...(!b.on && c.status === 'verified' ? { status: 'submitted' } : {}) }; what = `${b.on ? 'ticked' : 'took back'}: ${name}`; break
    }
    case 'cost': {
      if (c.projectId) return no('This is already a project. Change its goal under Projects.', 409)
      const items = (Array.isArray(b.items) ? b.items : []).slice(0, 40).map((x: any) => ({ id: clean(x.id, 40) || crypto.randomUUID(), name: clean(x.name, 120), amount: Math.round(Number(x.amount)) || 0 })).filter((x: any) => x.name || x.amount)
      if (!items.length || items.some((x: any) => x.name.length < 2 || !(x.amount > 0 && x.amount < 1e9))) return no('Give every line a name and an amount.')
      const total = items.reduce((n: number, x: any) => n + x.amount, 0)
      change = { budgetItems: items, estimatedCost: total }; what = `set the cost to ${naira(total)}`; break
    }
    case 'verify': {
      const why = notReady(c)
      if (why) return no(why, 409)
      if (c.projectId) return no('This is already a project.', 409)
      change = { status: 'verified', verificationNotes: 'ZeroUp spoke to the school, saw the need and confirmed the price.', reviewedAt: now, reviewedBy: me.uid }
      what = 'marked it as checked'; tell = 'We have checked everything with you. Next, please read the letter we will show the public.'; break
    }
    case 'info':
      if (text.length < 5) return no('Write what you need from them.')
      if (c.projectId) return no('This is already a project.', 409)
      change = { status: 'needs_info', verificationNotes: text }; what = `asked them for: ${text}`; tell = `We need something from you: ${text}`; break
    case 'reject':
      if (text.length < 5) return no('Tell them why, kindly.')
      if (c.projectId) return no('This is already a project, so it cannot be turned down here.', 409)
      change = { status: 'rejected', verificationNotes: text }; what = `turned it down: ${text}`; tell = text; break
    case 'write':
      if (text.length < 2) return no('Write a few words first.')
      change = { messages: [...dated(c.messages), { from: 'zeroup', text, at: now }] }; what = 'wrote to them'; tell = text; break
    case 'share':
      if (c.isPrivate) return no('This is about a child\'s safety. It stays private.', 409)
      change = { share: 'anon', anonymize: true }; what = 'recorded that they now let us share it, without names'; break
    case 'ask': {
      if (c.isPrivate || c.share === 'no') return no('They asked us to keep this private.', 409)
      const letter = { title: clean(b.title, 60), who: clean(b.who, 80), say: clean(b.say, 420), ask: clean(b.ask, 160), state: 'asked' }
      if (letter.title.length < 3 || letter.who.length < 3 || letter.say.length < 20 || letter.ask.length < 3) return no('Fill in every part of the letter.')
      if (c.share === 'anon' && `${letter.title} ${letter.who} ${letter.say} ${letter.ask}`.toLowerCase().includes(String(c.schoolName).toLowerCase())) return no("They asked us not to use the school's name. Please take it out of the letter.")
      change = { letter }; what = 'asked them to agree to the public letter'; tell = 'Your letter is ready. Please read it on your page and tell us if we can share it.'; break
    }
    case 'agreed':
      if (c.letter?.state !== 'asked') return no('There is no letter waiting for an answer.', 409)
      if (text.length < 2) return no('Write who said yes.')
      change = { letter: { ...c.letter, state: 'approved', agreedAt: now.toISOString() }, consentConfirmed: true }; what = `recorded that ${text} said yes to the letter by phone`; break
    case 'delivered':
      if (!c.projectId) return no('Make it a project first.', 409)
      if (text.length < 5) return no('Write what was done.')
      change = { delivered: { at: now, by, text } }; what = `recorded the finished work: ${text}`; break
    case 'settle':
      if (c.projectId) return no('Partners gave to this one. Show them what it did instead.', 409)
      if (!c.calls?.length) return no('Call them first.', 409)
      if (text.length < 5) return no('Write how it ended.')
      change = { status: 'closed', outcomeNote: text }; what = `closed it: ${text}`; break
    case 'link': break
    default: return no('Nothing to do.')
  }

  // They are told by email when they left one. Otherwise the admin gets a message ready to send on WhatsApp.
  let key = '', sent: { email?: string; phone?: string; text?: string } | null = null
  if (tell || b.do === 'link') { const k = await newKey(); key = k.key; change.track = [...(c.track ?? []), k.hash].slice(-40) }
  await ref.update({ ...change, ...(what ? { log: [...dated(c.log), { at: now, by, what: what.slice(0, 400) }].slice(-200) } : {}), updatedAt: now })
  const url = key ? `${APP_URL}/track#${key}` : ''
  if (tell) {
    // A child's safety is never written into an email or a message.
    const words = c.isPrivate ? 'We have written to you on your private page.' : tell, first = String(c.schoolContactName || '').split(/[,\s]+/).filter((w: string) => !/^(mr|mrs|miss|ms|dr|pastor|rev)\.?$/i.test(w))[0] || 'there'
    // Cases from the old school accounts have no private page, so the note goes to that account's bell.
    if (c.source !== 'letter') await db.collection('notifications').add({ userId: c.schoolId, type: 'general', title: 'ZeroUp has written to you', message: words, link: '/dashboard', read: false, createdAt: now })
    else if (c.contactEmail) sent = await sendTemplateEmail(c.contactEmail, 'case_update', { contactName: first, message: words, trackUrl: url }).then(() => ({ email: c.contactEmail }), (e) => { console.error('[case email]', e); return { text: `Hello ${first}, this is ZeroUp. ${words} Your private page: ${url}` } })
    else if (c.contactPhone) sent = { phone: String(c.contactPhone).replace(/\D/g, ''), text: `Hello ${first}, this is ZeroUp. ${words} Your private page: ${url}` }
  }
  return NextResponse.json({ ok: true, url, sent })
}
