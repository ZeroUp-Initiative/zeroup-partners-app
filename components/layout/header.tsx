'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LogOut, Menu } from 'lucide-react'
import { useAuth } from '@/contexts/auth-context'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { EmailVerificationBanner } from '@/components/email-verification-banner'
import { NotificationBell } from '@/components/notification-bell'

interface HeaderProps { title: string; subtitle: string }
const PARTNER = [['Home', '/dashboard'], ['My gifts', '/dashboard/transactions'], ['Projects', '/projects'], ['Community', '/community']]
const MORE = [['My profile', '/dashboard/profile'], ['Dreamers', '/dreamers-coin'], ['My badges', '/badges'], ['Notifications', '/notifications']]

/** The signed-in header. White and quiet, so the one maroon button on each page is the thing people see.
    On a phone the main pages live in the bottom bar, and everything else is behind the menu button. */
export default function Header({ title, subtitle }: HeaderProps) {
  const { user, logout } = useAuth(), at = usePathname(), org = user?.role === 'organization'
  const admin = user?.role === 'admin' ? [['Admin', '/admin']] : [], links = [...(org ? [['Home', '/dashboard/organization']] : PARTNER), ...admin], more = [...(org ? [['Home', '/dashboard/organization'], MORE[0]] : MORE), ...admin]
  return <><EmailVerificationBanner />
    <header className="sticky top-0 z-40 border-b bg-card" aria-label={`${title}, ${subtitle}`}>
      <div className="mx-auto flex max-w-[1240px] items-center gap-6 px-4 py-1.5 md:px-8 md:py-2">
        <Link href="/dashboard" className="flex min-h-[44px] shrink-0 items-center gap-2.5"><img src="/images/site/logo.png" alt="ZeroUp Initiative" className="h-7 w-auto md:h-8" /><span className="border-l-2 border-primary pl-2.5 font-bold leading-tight">Partners</span></Link>
        <nav aria-label="Main" className="ml-6 hidden items-center gap-6 lg:flex">{links.map(([t, h]) => <Link key={h} href={h} aria-current={at === h ? 'page' : undefined} className="inline-flex min-h-[44px] shrink-0 items-center border-b-[3px] border-transparent font-semibold hover:border-border aria-[current=page]:border-primary">{t}</Link>)}</nav>
        <div className="ml-auto flex items-center gap-1"><NotificationBell />
          <Link href="/dashboard/profile" aria-label="Your profile" className="hidden min-h-[44px] min-w-[44px] items-center justify-center lg:flex"><Avatar className="h-9 w-9">{user?.photoURL && <AvatarImage src={user.photoURL} alt="" />}<AvatarFallback className="bg-wall font-bold text-foreground">{(user?.firstName || user?.email || 'Z').charAt(0).toUpperCase()}</AvatarFallback></Avatar></Link>
          <button onClick={() => logout()} aria-label="Sign out" className="hidden h-11 w-11 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary lg:flex"><LogOut className="h-5 w-5" /></button>
          <Sheet><SheetTrigger asChild><button type="button" aria-label="Open the menu" className="flex h-11 w-11 items-center justify-center lg:hidden"><Menu className="h-6 w-6" /></button></SheetTrigger>
            <SheetContent side="right" aria-describedby={undefined} className="flex w-[84vw] max-w-sm flex-col overflow-y-auto bg-card px-6 pb-8 pt-5"><SheetTitle className="font-display text-3xl font-extrabold">{user?.firstName || 'Menu'}</SheetTitle>
              <nav aria-label="More" className="mt-3 flex flex-col">{more.map(([t, h]) => <SheetClose asChild key={h}><Link href={h} aria-current={at === h ? 'page' : undefined} className="flex min-h-[54px] items-center border-b text-lg font-semibold aria-[current=page]:text-beret">{t}</Link></SheetClose>)}</nav>
              <button type="button" onClick={() => logout()} className="mt-4 flex min-h-[54px] items-center gap-3 text-lg font-semibold"><LogOut className="h-5 w-5" />Sign out</button></SheetContent></Sheet></div>
      </div>
    </header></>
}
