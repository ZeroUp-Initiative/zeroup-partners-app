"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { LayoutDashboard, FolderKanban, LogOut, Menu, Receipt, Users, Settings, CreditCard, CalendarCheck, Store, Mail, FileHeart, Building2, PanelsTopLeft, HeartHandshake } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/contexts/auth-context"
import { useState } from "react"
import { BAR, TAB } from "@/components/layout/mobile-nav"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"

const sidebarItems: { title: string; href: string; icon: typeof LayoutDashboard; group?: string }[] = [
  { title: "Overview", href: "/admin", icon: LayoutDashboard },
  { title: "Gifts", href: "/admin/transactions", icon: Receipt },
  { title: "School cases", href: "/admin/cases", icon: FileHeart },
  { title: "Offers to help", href: "/admin/offers", icon: HeartHandshake },
  { title: "Home page", href: "/admin/home", icon: PanelsTopLeft, group: "What people see" },
  { title: "Projects", href: "/admin/projects", icon: FolderKanban },
  { title: "Users", href: "/admin/users", icon: Users, group: "People" },
  { title: "Organizations", href: "/admin/organizations", icon: Building2 },
  { title: "Dream Cards", href: "/admin/dream-cards", icon: CreditCard, group: "Dreamers" },
  { title: "Events", href: "/admin/events", icon: CalendarCheck },
  { title: "Merchants", href: "/admin/merchants", icon: Store },
  { title: "Email Templates", href: "/admin/email-templates", icon: Mail, group: "Settings" },
  { title: "Settings", href: "/admin/settings", icon: Settings },
]

const DAILY = [["Gifts", "/admin/transactions", Receipt], ["Schools", "/admin/cases", FileHeart], ["Offers", "/admin/offers", HeartHandshake], ["Home page", "/admin/home", PanelsTopLeft]] as const

export function AdminSidebar() {
  const pathname = usePathname()
  const { logout } = useAuth()
  const [open, setOpen] = useState(false)

  const SidebarContent = () => (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="px-6 pb-3 pt-6">
        <h2 className="font-display text-3xl font-extrabold">
          Admin
        </h2>
        <Link href="/" className="inline-flex min-h-[44px] items-center text-sm underline underline-offset-4">See the website</Link>
      </div>
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto min-h-0">
        {sidebarItems.map((item) => {
          const isActive = pathname === item.href
          return (
            <div key={item.href}>
            {item.group && <p className="px-4 pb-1 pt-5 text-sm opacity-70">{item.group}</p>}
            <Link
              href={item.href}
              onClick={() => setOpen(false)}
              className={cn(
                "flex items-center gap-3 px-4 py-3 min-h-[48px] text-base md:min-h-[44px] md:text-sm font-medium rounded-lg transition-all duration-200",
                isActive
                  ? "bg-wall text-editorial-navy font-bold"
                  : "hover:bg-sidebar-accent"
              )}
            >
              <item.icon className="w-4 h-4 shrink-0" />
              <span>{item.title}</span>
            </Link>
            </div>
          )
        })}
      </nav>
      <div className="p-4 shrink-0">
        <Button
          variant="outline"
          className="w-full justify-start border-white/25 bg-transparent min-h-[44px] hover:bg-sidebar-accent hover:text-sidebar-foreground"
          onClick={() => logout()}
        >
          <LogOut className="w-4 h-4 mr-2" />
          Logout
        </Button>
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden md:block w-64 fixed inset-y-0 left-0 z-50">
        <SidebarContent />
      </aside>

      {/* Phone: the page's name on top, and the four daily jobs under the thumb */}
      <div className="sticky top-0 z-30 flex h-14 items-center gap-2.5 border-b bg-card px-4 md:hidden">
        <img src="/images/site/logo.png" alt="ZeroUp Initiative" className="h-7 w-auto" /><span className="border-l-2 border-primary pl-2.5 font-bold">Admin</span>
        <Link href="/dashboard" className="ml-auto inline-flex min-h-[44px] items-center text-sm font-semibold underline underline-offset-4">Leave admin</Link>
      </div>
      <Sheet open={open} onOpenChange={setOpen}>
        <nav aria-label="Admin quick menu" className={`${BAR} md:hidden`}>
          {DAILY.map(([name, href, Icon]) => <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined} className={TAB}><Icon className="h-5 w-5" />{name}</Link>)}
          <SheetTrigger asChild><button type="button" className={TAB}><Menu className="h-5 w-5" />More</button></SheetTrigger>
        </nav>
        <SheetContent side="right" aria-describedby={undefined} className="w-[84vw] max-w-sm border-0 bg-sidebar p-0 text-sidebar-foreground">
          <SheetTitle className="sr-only">Admin menu</SheetTitle>
          <SidebarContent />
        </SheetContent>
      </Sheet>
    </>
  )
}
