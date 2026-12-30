import 'server-only'
import { getCloudflareContext } from '@opennextjs/cloudflare'

// Proofs of payment and school photos. Kept in a private bucket: nothing here
// has a public address. An admin can open any file, and a partner can open the
// proofs they sent themselves (app/api/files).

interface Bucket {
  put(key: string, body: ArrayBuffer, o: { httpMetadata: { contentType: string }; customMetadata?: Record<string, string> }): Promise<unknown>
  get(key: string): Promise<{ arrayBuffer(): Promise<ArrayBuffer>; httpMetadata?: { contentType?: string }; customMetadata?: Record<string, string> } | null>
}
const memory = ((globalThis as any).__files ??= new Map()) as Map<string, { body: ArrayBuffer; type: string; meta?: Record<string, string> }>
const local: Bucket = {
  put: async (k, body, o) => void memory.set(k, { body, type: o.httpMetadata.contentType, meta: o.customMetadata }),
  get: async (k) => { const f = memory.get(k); return f ? { arrayBuffer: async () => f.body, httpMetadata: { contentType: f.type }, customMetadata: f.meta } : null },
}
function bucket(): Bucket {
  if (process.env.NODE_ENV !== 'production') return local
  const b = (getCloudflareContext().env as unknown as { FILES?: Bucket }).FILES
  if (!b) throw new Error('File storage is not connected.')
  return b
}

const MAX = 10 * 1024 * 1024
/** Decided from the first bytes, never from the name or type the browser claims. */
function kindOf(b: Uint8Array): [string, string] | null {
  const at = (i: number, ...x: number[]) => x.every((v, n) => b[i + n] === v)
  if (at(0, 0xff, 0xd8, 0xff)) return ['image/jpeg', 'jpg']
  if (at(0, 0x89, 0x50, 0x4e, 0x47)) return ['image/png', 'png']
  if (at(0, 0x25, 0x50, 0x44, 0x46)) return ['application/pdf', 'pdf']
  if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return ['image/webp', 'webp']
  if (at(4, 0x66, 0x74, 0x79, 0x70) && ['heic', 'heix', 'mif1'].includes(String.fromCharCode(...b.slice(8, 12)))) return ['image/heic', 'heic']
  return null
}

/** Saves a file and returns the address it is opened with, or why it was refused. The owner may open it too. */
export async function saveFile(folder: 'proofs' | 'letters', file: File, owner?: string): Promise<{ url: string } | { error: string }> {
  if (!file.size) return { error: 'That file is empty. Please choose it again.' }
  if (file.size > MAX) return { error: 'That file is too big. Please keep it under 10 MB.' }
  const body = await file.arrayBuffer()
  const kind = kindOf(new Uint8Array(body, 0, Math.min(16, body.byteLength)))
  if (!kind) return { error: 'Please send a photo, a screenshot or a PDF.' }
  const key = `${folder}/${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}.${kind[1]}`
  await bucket().put(key, body, { httpMetadata: { contentType: kind[0] }, ...(owner ? { customMetadata: { owner } } : {}) })
  return { url: `/api/files/${key}` }
}
export async function readFile(key: string) {
  const f = await bucket().get(key)
  return f ? { body: await f.arrayBuffer(), type: f.httpMetadata?.contentType || 'application/octet-stream', owner: f.customMetadata?.owner ?? null } : null
}
