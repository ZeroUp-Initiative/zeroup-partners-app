/** @jest-environment node */
import { createHmac } from 'crypto'
jest.mock('server-only', () => ({}), { virtual: true })
import { giftForFinance, signedByFinance } from '@/lib/server/finance'

const secret = 'test-secret'
const head = (message: string, t = Math.floor(Date.now() / 1000), s = secret) => `t=${t},v1=${createHmac('sha256', s).update(`${t}.${message}`).digest('hex')}`

describe('ZeroUp Finance connection', () => {
  it('accepts only a fresh signature for exactly this request', async () => {
    expect(await signedByFinance(head('contributions.'), 'contributions.', secret)).toBe(true)
    expect(await signedByFinance(head('contributions.'), 'contributions.2026-01-01', secret)).toBe(false)
    expect(await signedByFinance(head('contributions.', undefined, 'other'), 'contributions.', secret)).toBe(false)
    expect(await signedByFinance(head('contributions.', Math.floor(Date.now() / 1000) - 400), 'contributions.', secret)).toBe(false)
    expect(await signedByFinance(null, 'contributions.', secret)).toBe(false)
    expect(await signedByFinance(head('contributions.', undefined, ''), 'contributions.', '')).toBe(false)
  })
  it('sends only what the books need', () => {
    const g = giftForFinance('p1', { userId: 'u1', userFullName: 'Sample Person', userEmail: 's@example.org', amount: 5000, status: 'approved', proofURL: 'https://secret', message: 'hi', adminDescription: 'x', processedAt: new Date('2026-12-01T10:00:00Z'), createdAt: new Date('2026-11-30T10:00:00Z') })
    expect(g).toEqual({ id: 'p1', user: 'u1', name: 'Sample Person', email: 's@example.org', kind: 'person', amount: 5000, project: 'general', title: null, date: '2026-11-30T10:00:00.000Z', approved_at: '2026-12-01T10:00:00.000Z', status: 'approved' })
    expect(giftForFinance('p2', { status: 'declined' }).status).toBe('gone')
  })
})
