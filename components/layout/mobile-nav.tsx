"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { HandCoins, Home, LayoutGrid, Plus, Users } from "lucide-react"
import { LogContributionModal } from "@/components/contributions/log-contribution-modal"

const ITEMS = [["Home", "/dashboard", Home], ["Projects", "/projects", LayoutGrid], null, ["Community", "/community", Users], ["My gifts", "/dashboard/transactions", HandCoins]] as const

/** The phone's bottom bar. Partnering sits in the middle, under the thumb. */
export function MobileNav() {
  const at = usePathname()
  return <nav aria-label="Quick menu" className="fixed inset-x-0 bottom-0 z-50 grid h-16 grid-cols-5 border-t bg-card md:hidden">{ITEMS.map((x) => {
    if (!x) return <div key="give" className="flex items-center justify-center"><LogContributionModal><button type="button" aria-label="Partner now" className="flex h-12 w-12 items-center justify-center rounded-full bg-beret text-white"><Plus className="h-6 w-6" /></button></LogContributionModal></div>
    const [name, href, Icon] = x
    return <Link key={href} href={href} aria-current={at === href ? "page" : undefined} className="flex flex-col items-center justify-center gap-0.5 text-xs font-medium text-muted-foreground aria-[current=page]:font-bold aria-[current=page]:text-foreground"><Icon className="h-5 w-5" />{name}</Link>
  })}</nav>
}
