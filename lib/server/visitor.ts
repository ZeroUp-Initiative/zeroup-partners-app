import 'server-only'
import type { NextRequest } from 'next/server'
import { getCloudflareContext } from '@opennextjs/cloudflare'
import { getAdminDb } from '@/lib/firebase/admin'

// Shared by every form a person can send without an account.

export const clean = (v: unknown, max: number) => String(v ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, max)
const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/
/** One field takes a phone number or an email address. */
export function contactOf(v: unknown): { email: string | null; phone: string | null } | null {
  const s = clean(v, 200)
  if (EMAIL.test(s)) return { email: s.toLowerCase(), phone: null }
  const n = s.replace(/[\s()-]/g, '')
  return /^\+?\d{10,15}$/.test(n) ? { email: null, phone: n.replace(/^0(\d{10})$/, '+234$1') } : null
}

export async function sha(text: string) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, '0')).join('')
}
/** A private link's key. Only its fingerprint is stored, so the database alone cannot open the page. */
export async function newKey() {
  const key = Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, '0')).join('')
  return { key, hash: await sha(key) }
}

/** True when this address has sent too many forms in the last minute. */
export async function tooMany(req: NextRequest): Promise<boolean> {
  if (process.env.NODE_ENV !== 'production') return false
  const limit = (getCloudflareContext().env as any).FORMS as { limit(o: { key: string }): Promise<{ success: boolean }> } | undefined
  if (!limit) return false
  return !(await limit.limit({ key: req.headers.get('cf-connecting-ip') || 'unknown' })).success
}
/** Refuses a form sent from another website's page. */
export const fromElsewhere = (req: NextRequest) => {
  const o = req.headers.get('origin')
  return !!o && new URL(o).host !== req.headers.get('host')
}

/** Puts a note in the bell of every admin. Never stops the visitor's form from going through. */
export async function tellAdmins(title: string, message: string, link: string) {
  try {
    const db = getAdminDb()!
    const admins = await db.collection('users').where('role', '==', 'admin').get()
    await Promise.all(admins.docs.map((a) => db.collection('notifications').add({ userId: a.id, type: 'general', title, message, link, read: false, createdAt: new Date() })))
  } catch (e) { console.error('[tellAdmins]', e) }
}
