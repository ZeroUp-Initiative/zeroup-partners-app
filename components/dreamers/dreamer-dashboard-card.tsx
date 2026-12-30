'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { auth } from '@/lib/firebase/client'

/** Dreamers see their coins here. Everyone else sees one quiet line, because the coins and the card are only for Dreamers. */
export function DreamerDashboardCard() {
  const [me, setMe] = useState<{ balance: number; streak: number } | null>(null)
  useEffect(() => {
    let on = true
    auth?.currentUser?.getIdToken().then((t: string) => fetch('/api/dreamers/me', { headers: { Authorization: `Bearer ${t}` } })).then((r: Response) => r.json()).then((d: any) => { if (on && d.linked) setMe({ balance: d.me?.balance || 0, streak: d.me?.streak || 0 }) }).catch(() => {})
    return () => { on = false }
  }, [])
  if (!me) return <p>In the Dreamers Community? <Link className="link" href="/dreamers-coin">Connect your account and earn Dream Coins when you give</Link></p>
  return <Link href="/dreamers-coin" className="coins"><div><p>Your Dream Coins</p><p className="n">{me.balance.toLocaleString()}</p></div><div><p>{me.streak}-day streak</p><p><b>See my Dream Card</b></p></div></Link>
}
