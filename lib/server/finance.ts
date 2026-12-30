import 'server-only'

// ZeroUp Finance reads approved contributions from this app. Each request is
// signed with a secret only the two apps hold, and is refused after 5 minutes.

const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('')

export async function signedByFinance(header: string | null, message: string, secret = process.env.FINANCE_SECRET): Promise<boolean> {
  const m = header?.match(/^t=(\d+),v1=([a-f0-9]{64})$/)
  if (!secret || !m || Math.abs(Date.now() / 1000 - Number(m[1])) > 300) return false
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const ours = hex(await crypto.subtle.sign('HMAC', key, enc.encode(`${m[1]}.${message}`)))
  let diff = 0
  for (let i = 0; i < ours.length; i++) diff |= ours.charCodeAt(i) ^ m[2].charCodeAt(i)
  return diff === 0
}

const iso = (v: any): string | null => {
  const d = v?.toDate?.() ?? (v ? new Date(v) : null)
  return d && !isNaN(d.getTime()) ? d.toISOString() : null
}

/** Only what the books need. No receipts, notes, messages, phone numbers or coins. */
export function giftForFinance(id: string, p: Record<string, any>) {
  return {
    id,
    user: String(p.userId || 'unknown'),
    name: String(p.userFullName || `${p.userFirstName || ''} ${p.userLastName || ''}`.trim() || 'A partner').slice(0, 200),
    email: p.userEmail ? String(p.userEmail).slice(0, 200) : null,
    kind: p.kind === 'organisation' ? ('organisation' as const) : ('person' as const),
    amount: Number(p.amount) || 0,
    project: String(p.projectId || 'general'),
    title: p.projectTitle ? String(p.projectTitle).trim().slice(0, 200) : null,
    date: iso(p.date) ?? iso(p.createdAt),
    approved_at: iso(p.processedAt) ?? iso(p.approvedAt),
    status: p.status === 'approved' ? 'approved' : 'gone',
  }
}
