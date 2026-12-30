'use client'

import { useState } from 'react'
import { sendEmailVerification } from 'firebase/auth'
import { doc, setDoc } from 'firebase/firestore'
import { X } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '@/contexts/auth-context'
import { auth, db } from '@/lib/firebase/client'
import { verifyEmailActionCodeSettings } from '@/lib/firebase/action-code-settings'

/** One quiet line above the header, until the email address is confirmed. */
export function EmailVerificationBanner() {
  const { user } = useAuth(), [gone, setGone] = useState(false), [busy, setBusy] = useState(false)
  if (!user || user.emailVerified || gone) return null
  const run = async (job: () => Promise<void>, failed: string) => { if (!auth.currentUser || busy) return; setBusy(true); try { await job() } catch { toast.error(failed) } finally { setBusy(false) } }
  const resend = () => run(async () => { await sendEmailVerification(auth.currentUser!, verifyEmailActionCodeSettings); toast.success('We sent the email again.') }, 'The email did not go out. Please try again in a few minutes.')
  const check = () => run(async () => {
    await auth.currentUser!.reload()
    if (!auth.currentUser!.emailVerified) { toast.error('Not confirmed yet. Open the link in your email first.'); return }
    await setDoc(doc(db, 'users', auth.currentUser!.uid), { emailVerified: true }, { merge: true }); setGone(true); toast.success('Thank you. Your email is confirmed.')
  }, 'We could not check just now. Please try again.')
  const link = 'inline-flex min-h-[44px] items-center font-semibold underline underline-offset-4 disabled:opacity-60'
  return <div className="bg-wall-soft text-editorial-navy"><div className="mx-auto flex max-w-[1240px] items-center gap-4 pl-4 text-sm md:px-8">
    <span className="hidden py-2 sm:inline">Please confirm your email address.</span>
    <button type="button" className={link} disabled={busy} onClick={resend}><span className="sm:hidden">Confirm your email</span><span className="hidden sm:inline">Send the email again</span></button>
    <button type="button" className={link} disabled={busy} onClick={check}>I&apos;ve done it</button>
    <button type="button" aria-label="Hide this" onClick={() => setGone(true)} className="ml-auto flex h-11 w-11 shrink-0 items-center justify-center"><X className="h-4 w-4" /></button>
  </div></div>
}
