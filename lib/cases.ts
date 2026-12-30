import type { EducationCase } from '@/lib/types'

/** Who can write to us. A school speaks for itself; anyone else never has a school named in public. */
export const FROM = { school: 'A school', parent: 'A parent', teacher: 'A teacher', student: 'A student', other: 'Someone else' } as const
export type From = keyof typeof FROM

/** What must be true before a letter can become a project people give to. */
export const CHECKS = {
  real: 'The school or place is real, and we know where it is',
  head: 'We spoke to the head teacher, or whoever is in charge',
  seen: 'We saw the problem: a visit, a video call or clear photos',
  price: 'We have a real price from a seller or a builder',
  safe: 'No child can be recognised in what we will share',
} as const
export type Check = keyof typeof CHECKS

type Case = Pick<EducationCase, 'status' | 'handler' | 'calls' | 'checks' | 'estimatedCost' | 'isPrivate' | 'share' | 'letter' | 'projectId' | 'delivered'>
const checked = (c: Case) => (Object.keys(CHECKS) as Check[]).every((k) => c.checks?.[k])

/** The steps in order, and whether each is done. The admin page and the server both use this. */
export function stepsOf(c: Case) {
  const over = c.status === 'closed'
  const first = [
    { id: 'take', name: 'Someone takes it', done: !!c.handler },
    { id: 'call', name: 'Call them', done: !!c.calls?.length },
  ]
  if (c.isPrivate) return [...first, { id: 'settle', name: 'Keep the child safe, then close it', done: over }]
  return [...first,
    { id: 'check', name: 'Check that it is true', done: checked(c) },
    { id: 'cost', name: 'Agree what it costs', done: (c.estimatedCost || 0) > 0 },
    { id: 'verify', name: 'Mark it as checked', done: ['verified', 'published', 'outcome_submitted', 'closed'].includes(c.status) },
    { id: 'letter', name: 'They agree to the public letter', done: c.letter?.state === 'approved' || !!c.projectId },
    { id: 'project', name: 'Make it a project', done: !!c.projectId },
    { id: 'work', name: 'Partners give, then the work is done', done: !!c.delivered },
    { id: 'outcome', name: 'Show what it did', done: over },
  ]
}
export const nextOf = (c: Case) => c.status === 'rejected' || c.status === 'closed' ? null : stepsOf(c).find((s) => !s.done) ?? null

/** Why a letter cannot be marked as checked yet, or '' when it can. */
export function notReady(c: Case): string {
  if (c.isPrivate) return 'This is about a child\'s safety. It can never become a public project.'
  const s = stepsOf(c).slice(0, 4).find((x) => !x.done)
  return s ? `First finish this step: ${s.name.toLowerCase()}.` : ''
}
/** Why a letter cannot become a project yet, or '' when it can. */
export function notPublic(c: Case): string {
  if (c.projectId) return 'This is already a project.'
  if (c.status !== 'verified') return notReady(c) || 'First mark it as checked.'
  if (c.isPrivate || c.share === 'no') return 'They asked us to keep this private. Ask them first.'
  return c.letter?.state === 'approved' ? '' : 'They have not agreed to their public letter yet.'
}
