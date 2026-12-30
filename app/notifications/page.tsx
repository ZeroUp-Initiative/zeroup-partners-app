'use client'

import React, { useEffect, useState } from "react"
import ProtectedRoute from "@/components/auth/protected-route"
import Header from "@/components/layout/header"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Bell, Check, CheckCheck, Trash2, ArrowLeft } from "lucide-react"
import Link from "next/link"
import { useAuth } from "@/contexts/auth-context"
import { 
  subscribeToNotifications, 
  markAsRead, 
  markAllAsRead,
  deleteNotification,
  type Notification 
} from "@/lib/notifications"

function NotificationsPage() {
  const { user } = useAuth()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'unread'>('all')

  useEffect(() => {
    if (!user?.uid) {
      setNotifications([])
      setIsLoading(false)
      return
    }

    setIsLoading(true)
    const unsubscribe = subscribeToNotifications(user.uid, (newNotifications) => {
      setNotifications(newNotifications)
      setIsLoading(false)
    })

    return () => unsubscribe()
  }, [user?.uid])

  const filteredNotifications = filter === 'unread' 
    ? notifications.filter(n => !n.read)
    : notifications

  const unreadCount = notifications.filter(n => !n.read).length

  const handleMarkAsRead = async (notificationId: string) => {
    await markAsRead(notificationId)
  }

  const handleMarkAllAsRead = async () => {
    if (user?.uid) {
      await markAllAsRead(user.uid)
    }
  }

  const handleDelete = async (notificationId: string) => {
    await deleteNotification(notificationId)
  }

  const getNotificationIcon = (type: Notification['type']) => {
    switch (type) {
      case 'contribution_approved':
        return '✅'
      case 'contribution_rejected':
        return '❌'
      case 'new_project':
        return '🎉'
      case 'badge_earned':
        return '🏆'
      default:
        return '📢'
    }
  }

  const formatTime = (date: Date) => {
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    const days = Math.floor(diff / 86400000)

    if (minutes < 1) return 'Just now'
    if (minutes < 60) return `${minutes} minute${minutes !== 1 ? 's' : ''} ago`
    if (hours < 24) return `${hours} hour${hours !== 1 ? 's' : ''} ago`
    if (days < 7) return `${days} day${days !== 1 ? 's' : ''} ago`
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    })
  }

  return (
    <div className="min-h-screen bg-background">
      <Header title="Notifications" subtitle="Stay updated" />
      <main className="mx-auto max-w-2xl px-4 py-6 md:py-12">
        <div className="space-y-5">
          <h1 className="font-display text-5xl font-extrabold leading-[0.9]">{unreadCount > 0 ? `${unreadCount} new` : "You're up to date"}</h1>
          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'unread'] as const).map((f) => <Button key={f} variant={filter === f ? 'default' : 'outline'} className="min-h-[44px]" onClick={() => setFilter(f)}>{f === 'all' ? 'All' : 'New'}</Button>)}
            {unreadCount > 0 && <Button variant="ghost" className="ml-auto min-h-[44px] underline underline-offset-4" onClick={handleMarkAllAsRead}>Mark all as read</Button>}
          </div>

          {/* Notifications list */}
          {isLoading ? (
            <Card>
              <CardContent className="py-12 text-center">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto" />
                <p className="text-muted-foreground mt-4">Loading notifications...</p>
              </CardContent>
            </Card>
          ) : filteredNotifications.length === 0 ? (
            <Card className="text-center py-12 border-dashed">
              <CardHeader>
                <div className="mx-auto bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mb-4 ring-8 ring-primary/5">
                  <Bell className="w-8 h-8 text-primary" />
                </div>
                <CardTitle className="text-xl">
                  {filter === 'unread' ? 'No Unread Notifications' : 'No Notifications'}
                </CardTitle>
                <CardDescription className="max-w-sm mx-auto mt-2">
                  {filter === 'unread' 
                    ? "You're all caught up! All your notifications have been read."
                    : "You're all caught up! New notifications will appear here when you receive them."
                  }
                </CardDescription>
              </CardHeader>
            </Card>
          ) : (
            <ul>
              {filteredNotifications.map((n) => (
                <li key={n.id} className="flex items-start gap-2 border-b py-4">
                  <span aria-hidden="true" className={`mt-2 h-2.5 w-2.5 shrink-0 rounded-full ${n.read ? 'bg-transparent' : 'bg-beret'}`} />
                  <div className="min-w-0 flex-1 pl-1">
                    <h2 className={n.read ? 'font-medium' : 'font-bold'}>{n.title}{!n.read && <span className="sr-only"> (new)</span>}</h2>
                    <p className="mt-0.5">{n.message}</p>
                    <p className="flex flex-wrap items-center gap-x-5 text-sm text-muted-foreground"><span>{formatTime(n.createdAt)}</span>
                      {n.link && <Link href={n.link} onClick={() => { if (!n.read) handleMarkAsRead(n.id) }} className="inline-flex min-h-[44px] items-center font-semibold text-foreground underline underline-offset-4">Open</Link>}
                      {!n.read && <button type="button" onClick={() => handleMarkAsRead(n.id)} className="inline-flex min-h-[44px] items-center font-semibold text-foreground underline underline-offset-4">Mark as read</button>}</p>
                  </div>
                  <button type="button" onClick={() => handleDelete(n.id)} aria-label={`Delete: ${n.title}`} className="flex h-11 w-11 shrink-0 items-center justify-center text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </div>
  )
}

export default function ProtectedNotifications() {
  return (
    <ProtectedRoute>
      <NotificationsPage />
    </ProtectedRoute>
  )
}
