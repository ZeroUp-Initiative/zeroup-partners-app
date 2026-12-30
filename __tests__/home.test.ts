/** @jest-environment node */
jest.mock('server-only', () => ({}))
jest.mock('@/lib/firebase/admin', () => ({ getAdminDb: () => null }))
import { arrange, short } from '@/lib/server/home'

const now = Date.UTC(2027, 1, 10, 12)
const poster = (x: object = {}) => ({ show: true, line: 'A line', kind: 'bags', count: 300, color: 'teal', ...x })
const p = (id: string, x: object = {}) => ({ id, title: id, status: 'open', fundingGoal: 300000, currentFunding: 100000, poster: poster(), ...x })

test('a poster fills by the share of the money raised and never past full', () => {
  const [a, b] = arrange([p('a'), p('b', { currentFunding: 900000 })], [], [], now).posters
  expect([a.have, a.goal, a.unit]).toEqual([100, 300, 'school bags']); expect(b.have).toBe(300)
})
test('an event invites, happens, thanks for 30 days, then leaves', () => {
  const at = (starts: string, ends: string) => arrange([p('s', { status: 'fully-funded', poster: poster({ lead: true, event: { starts, ends } }) })], [], [], now).lead
  expect(at('2027-03-01', '2027-03-02')?.event?.stage).toBe('before'); expect(at('2027-02-10', '2027-02-11')?.event?.stage).toBe('during')
  expect(at('2027-02-01', '2027-02-02')?.event?.stage).toBe('after'); expect(at('2026-12-01', '2026-12-02')).toBeNull()
})
test('hidden, finished and past-their-date projects are not shown; a funded one joins the report card', () => {
  const d = arrange([p('off', { poster: poster({ show: false }) }), p('late', { poster: poster({ until: '2027-02-09' }) }), p('full', { status: 'fully-funded', currentFunding: 300000 })], [{ projectId: 'full', userId: 'x' }, { projectId: 'full', userId: 'x' }, { projectId: 'full', userId: 'y' }], [], now)
  expect(d.posters).toEqual([]); expect(d.done.map((x) => [x.id, x.partners])).toEqual([['full', 2]])
})
test('a letter shows only when agreed, checked, and never when private', () => {
  const letter = { title: 't', who: 'w', say: 's', ask: 'a', state: 'approved' }, c = { id: 'c', status: 'verified', share: 'yes', letter }
  const shown = (x: object) => arrange([], [], [{ ...c, ...x }], now).letters.length
  expect(shown({})).toBe(1)
  for (const x of [{ isPrivate: true }, { share: 'no' }, { status: 'submitted' }, { letter: { ...letter, state: 'asked' } }, { letter: { ...letter, state: 'changes' } }, { letter: null }]) expect(shown(x)).toBe(0)
})
test('a long description never stops inside a word', () => {
  expect(short('one two three four', 9)).toBe('one two…'); expect(short('short')).toBe('short')
  expect(short(`${'word '.repeat(12).trim()}. ${'more '.repeat(30)}`)).toBe(`${'word '.repeat(12).trim()}.`)
})
