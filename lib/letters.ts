import type { CaseType } from '@/lib/types'

/** What a school can write to us about, and the case type it becomes. */
export const ABOUT = {
  building: ['Building', 'infrastructure'], materials: ['Learning materials', 'materials'], teachers: ['Teachers', 'teacher_support'],
  fees: ['Children leaving school', 'fees'], feeding: ['Food at school', 'feeding'], needs: ['Special needs', 'special_needs'],
  safety: ["A child's safety", 'other'], other: ['Something else', 'other'],
} as const satisfies Record<string, readonly [string, CaseType]>
export type About = keyof typeof ABOUT
export const SHARE = { yes: "Yes, with our school's name", anon: 'Yes, but without our name', no: 'No, keep it between us' } as const

export interface TrackCase { is: 'case'; from: string; school: string; title: string; about: string; say: string; stage: 0 | 1 | 2 | 3; closed: boolean; private: boolean; share: string; needs: string | null; letter: { title: string; who: string; say: string; ask: string; state: 'asked' | 'approved' | 'changes' } | null; messages: { from: 'school' | 'zeroup'; text: string; at: string }[]; projectId: string | null; canReport: boolean }
export interface TrackGift { is: 'gift'; name: string; amount: number; project: string; projectId: string | null; often: string; status: 'pending' | 'approved' | 'declined'; why: string | null; receipt: string | null; on: string; have: number | null; goal: number | null; outcome: string | null }
export interface TrackOffer { is: 'offer'; name: string; way: string; offer: string; status: string }
export type Tracked = TrackCase | TrackGift | TrackOffer
