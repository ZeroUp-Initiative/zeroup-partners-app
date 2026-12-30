'use client'

import { useEffect, useState } from 'react'
import { authedFetch } from '@/lib/authed-fetch'

/** Shows a proof or photo. Private files are fetched as the signed-in person, who must be an admin or the one who sent it. */
export function PrivateFile({ src, alt, className = 'w-full rounded-lg' }: { src: string; alt: string; className?: string }) {
  const own = src.startsWith('/api/files/'), [got, setGot] = useState<{ url: string; type: string } | null>(null), [bad, setBad] = useState(false)
  useEffect(() => {
    if (!own) return
    let url = '', gone = false
    setGot(null); setBad(false)
    authedFetch(src).then(async (r) => { if (!r.ok) throw 0; const b = await r.blob(); if (gone) return; url = URL.createObjectURL(b); setGot({ url, type: b.type }) }).catch(() => !gone && setBad(true))
    return () => { gone = true; if (url) URL.revokeObjectURL(url) }
  }, [src, own])
  if (bad) return <p className="text-sm text-destructive">This file could not be opened. Please try again.</p>
  const url = own ? got?.url : src, pdf = own ? got?.type === 'application/pdf' : /\.pdf($|\?)/i.test(src)
  if (!url) return <p className="text-sm text-muted-foreground">Opening the file…</p>
  return <div className="space-y-2">{pdf ? <iframe src={url} title={alt} className="h-[60vh] w-full rounded-lg border" /> : <img src={url} alt={alt} className={className} />}<a href={url} target="_blank" rel="noreferrer" className="inline-flex min-h-[44px] items-center text-sm font-semibold underline">Open it full size</a></div>
}
