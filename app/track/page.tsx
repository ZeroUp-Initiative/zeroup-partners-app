import type { Metadata } from 'next'
import { Track } from '@/components/site/track'

export const metadata: Metadata = { title: 'Your page | ZeroUp Partners', robots: { index: false, follow: false }, referrer: 'no-referrer' }
export default function TrackPage() { return <Track /> }
