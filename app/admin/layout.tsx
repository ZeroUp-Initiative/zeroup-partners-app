import React from "react"
import { AdminSidebar } from "@/components/admin/admin-sidebar"

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-muted/20">
      <AdminSidebar />
      <div className="md:ml-64 min-h-screen transition-all duration-300">
        <main className="mx-auto max-w-7xl p-4 pb-28 pt-6 md:p-8">
            {children}
        </main>
      </div>
    </div>
  )
}
