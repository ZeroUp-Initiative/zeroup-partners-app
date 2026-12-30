"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { LayoutDashboard, FolderKanban, LogOut, Menu, X, Receipt, Users, Settings, CreditCard, CalendarCheck, Vote, Store, Mail, School, FileHeart, Building2, PanelsTopLeft, HeartHandshake } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/contexts/auth-context"
import { useState } from "react"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"

const sidebarItems: { title: string; href: string; icon: typeof LayoutDashboard; group?: string }[] = [
  { title: "Overview", href: "/admin", icon: LayoutDashboard },
  { title: "Gifts", href: "/admin/transactions", icon: Receipt },
  { title: "School cases", href: "/admin/cases", icon: FileHeart },
  { title: "Offers to help", href: "/admin/offers", icon: HeartHandshake },
  { title: "Home page", href: "/admin/home", icon: PanelsTopLeft, group: "What people see" },
  { title: "Projects", href: "/admin/projects", icon: FolderKanban },
  { title: "Users", href: "/admin/users", icon: Users, group: "People" },
  { title: "Organizations", href: "/admin/organizations", icon: Building2 },
  { title: "Schools", href: "/admin/schools", icon: School },
  { title: "Dream Cards", href: "/admin/dream-cards", icon: CreditCard, group: "Dreamers" },
  { title: "Events", href: "/admin/events", icon: CalendarCheck },
  { title: "Project Votes", href: "/admin/proposals", icon: Vote },
  { title: "Merchants", href: "/admin/merchants", icon: Store },
  { title: "Email Templates", href: "/admin/email-templates", icon: Mail, group: "Settings" },
  { title: "Settings", href: "/admin/settings", icon: Settings },
]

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
                "flex items-center gap-3 px-4 py-3 min-h-[44px] text-sm font-medium rounded-lg transition-all duration-200",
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

      {/* Mobile Trigger */}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
            <Button 
              variant="outline" 
              size="icon" 
              aria-label="Open Admin Menu"
              className="md:hidden fixed top-4 left-4 z-50 h-10 w-10 min-h-[40px] min-w-[40px] bg-background/90 backdrop-blur-md shadow-sm border border-border"
            >
                <Menu className="h-5 w-5" />
            </Button>
        </SheetTrigger>
        <SheetContent side="left" className="p-0 w-64 max-w-[80vw]">
            <SidebarContent />
        </SheetContent>
      </Sheet>
    </>
  )
}
