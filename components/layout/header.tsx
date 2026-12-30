'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LogOut } from 'lucide-react'
import { useAuth } from '@/contexts/auth-context'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { EmailVerificationBanner } from '@/components/email-verification-banner'
import { NotificationBell } from '@/components/notification-bell'

interface HeaderProps { title: string; subtitle: string }
const PARTNER = [['Home', '/dashboard'], ['My gifts', '/dashboard/transactions'], ['Projects', '/projects'], ['Community', '/community'], ['Recognition', '/dashboard/recognition']]
const SCHOOL = [['Home', '/dashboard'], ['My cases', '/dashboard/my-cases']]

/** The signed-in header. White and quiet, so the one maroon button on each page is the thing people see. */
export default function Header({ title, subtitle }: HeaderProps) {
  const { user, logout } = useAuth(), at = usePathname()
  const links = [...(user?.role === 'school' ? SCHOOL : user?.role === 'organization' ? [['Home', '/dashboard/organization']] : PARTNER), ...(user?.role === 'admin' ? [['Admin', '/admin']] : [])]
  const nav = links.map(([t, h]) => <Link key={h} href={h} aria-current={at === h ? 'page' : undefined} className="inline-flex min-h-[44px] shrink-0 items-center border-b-[3px] border-transparent font-semibold hover:border-border aria-[current=page]:border-primary">{t}</Link>)
  return <><EmailVerificationBanner />
    <header className="sticky top-0 z-40 border-b bg-card" aria-label={`${title}, ${subtitle}`}>
      <div className="mx-auto flex max-w-[1240px] items-center gap-6 px-4 py-2 md:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2.5"><img src="/images/site/logo.png" alt="ZeroUp Initiative" className="h-8 w-auto" /><span className="border-l-2 border-primary pl-2.5 font-bold leading-tight">Partners</span></Link>
        <nav aria-label="Main" className="ml-6 hidden items-center gap-6 lg:flex">{nav}</nav>
        <div className="ml-auto flex items-center gap-1"><NotificationBell />
          <Link href="/dashboard/profile" aria-label="Your profile" className="flex min-h-[44px] min-w-[44px] items-center justify-center"><Avatar className="h-9 w-9">{user?.photoURL && <AvatarImage src={user.photoURL} alt="" />}<AvatarFallback className="bg-wall font-bold text-foreground">{(user?.firstName || user?.schoolName || user?.email || 'Z').charAt(0).toUpperCase()}</AvatarFallback></Avatar></Link>
          <button onClick={() => logout()} aria-label="Sign out" className="flex h-11 w-11 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary"><LogOut className="h-5 w-5" /></button></div>
      </div>
      <nav aria-label="Sections" className="flex gap-6 overflow-x-auto px-4 lg:hidden">{nav}</nav>
    </header></>
}
