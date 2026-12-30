"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { HandCoins, Home, LayoutGrid, Plus, Users } from "lucide-react"
import { LogContributionModal } from "@/components/contributions/log-contribution-modal"
import { useAuth } from "@/contexts/auth-context"

const ITEMS = [["Home", "/dashboard", Home], ["Projects", "/projects", LayoutGrid], null, ["My gifts", "/dashboard/transactions", HandCoins], ["Community", "/community", Users]] as const
export const BAR = "fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t bg-card pb-[env(safe-area-inset-bottom)]"
export const TAB = "flex h-16 flex-col items-center justify-center gap-1 border-t-[3px] border-transparent text-xs font-medium min-[380px]:text-[13px] leading-none text-muted-foreground aria-[current=page]:border-primary aria-[current=page]:font-bold aria-[current=page]:text-foreground"

/** The phone's bottom bar. Partnering sits in the middle, under the thumb. The admin pages bring their own. */
export function MobileNav() {
  const at = usePathname(), { user } = useAuth()
  if (at.startsWith("/admin") || user?.role === "organization") return null
  return <nav aria-label="Quick menu" className={`${BAR} lg:hidden`}>{ITEMS.map((x) => {
    if (!x) return <LogContributionModal key="give"><button type="button" className="flex h-16 flex-col items-center justify-center gap-0.5 text-[13px] font-bold leading-none text-beret"><span className="flex h-9 w-12 items-center justify-center rounded-full bg-beret text-white"><Plus className="h-6 w-6" /></span>Partner</button></LogContributionModal>
    const [name, href, Icon] = x
    return <Link key={href} href={href} aria-current={at === href || (href === "/projects" && at.startsWith("/projects/")) ? "page" : undefined} className={TAB}><Icon className="h-5 w-5" />{name}</Link>
  })}</nav>
}
