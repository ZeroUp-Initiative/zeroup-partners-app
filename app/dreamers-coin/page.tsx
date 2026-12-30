"use client"

import ProtectedRoute from "@/components/auth/protected-route"
import { auth } from "@/lib/firebase/client"
import { CoinDropAnimation } from "@/components/coin-drop-animation"
import { SlotMachineCounter } from "@/components/slot-machine-counter"
import { LinkDreamerCard } from "@/components/dreamers/link-dreamer-card"
import { DreamCard } from "@/components/dreamers/dream-card"
import { getEffectiveTierStatus, resolveTierStyle, DEFAULT_DREAM_TIERS, type DreamTierConfig } from "@/lib/dreamers/tiers"
import Header from "@/components/layout/header"
import toast from "react-hot-toast"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Progress } from "@/components/ui/progress"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import {
  Coins, Trophy, Medal, Award, LogOut, Crown, Flame,
  TrendingUp, Wallet, ShoppingBag, ArrowLeft, Loader2, Check, Lock, Copy, Share2, Heart, Gift,
} from "lucide-react"
import Link from "next/link"
import { useState, useEffect, useCallback } from "react"

interface DreamerData {
  linked: boolean
  me?: {
    firstName: string | null
    username: string | null
    photoUrl: string | null
    balance: number
    totalEarned: number
    streak: number
    rank: number
    dreamerId: string
    grantedTierId: string | null
    partneredTotal: number
    memberNumber: string
    memberSince: string
  }
  leaderboard?: { rank: number; name: string; username: string | null; photoUrl: string | null; balance: number; isMe: boolean }[]
  history?: { type: string; amount: number; description: string; createdAt: string }[]
}

function getRankIcon(rank: number) {
  switch (rank) {
    case 1: return <Crown className="w-5 h-5 text-yellow-500" />
    case 2: return <Medal className="w-5 h-5 text-gray-400" />
    case 3: return <Award className="w-5 h-5 text-amber-600" />
    default: return <span className="w-5 h-5 flex items-center justify-center text-sm font-bold text-muted-foreground">#{rank}</span>
  }
}

function DreamersCoinContent() {
  const [data, setData] = useState<DreamerData | null>(null)
  const [loading, setLoading] = useState(true)
  const [showCoinDrop, setShowCoinDrop] = useState(false)
  const [tiers, setTiers] = useState<DreamTierConfig[]>(DEFAULT_DREAM_TIERS)
  const [refCopied, setRefCopied] = useState(false)
  const [merchants, setMerchants] = useState<{ id: string; name: string; category: string; location: string; description: string; discount: string; minTierId: string }[]>([])
  const [upgradingId, setUpgradingId] = useState<string | null>(null)
  const [previewTierId, setPreviewTierId] = useState<string | null>(null)
  const [activeTierId, setActiveTierId] = useState<string | null>(null)
  const [sponsorUsername, setSponsorUsername] = useState("")
  const [sponsorTierId, setSponsorTierId] = useState("")
  const [sponsoring, setSponsoring] = useState(false)

  const sponsorTier = async () => {
    if (!sponsorUsername.trim() || !sponsorTierId) {
      toast.error("Enter a username and pick a tier")
      return
    }
    setSponsoring(true)
    try {
      const idToken = await auth?.currentUser?.getIdToken()
      const res = await fetch("/api/dreamers/sponsor-tier", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
        body: JSON.stringify({ recipientUsername: sponsorUsername.trim(), tierId: sponsorTierId }),
      })
      const d = await res.json()
      if (!res.ok) {
        toast.error(d.error || "Sponsorship failed")
        return
      }
      toast.success(`Sponsored ${d.recipient?.name || "a Dreamer"}'s ${d.tier?.name} Dream Card!`)
      setSponsorUsername("")
      setSponsorTierId("")
      await load()
    } catch {
      toast.error("Something went wrong")
    } finally {
      setSponsoring(false)
    }
  }

  const upgradeTier = async (tierId: string) => {
    setUpgradingId(tierId)
    try {
      const idToken = await auth?.currentUser?.getIdToken()
      const res = await fetch("/api/dreamers/upgrade-tier", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
        body: JSON.stringify({ tierId }),
      })
      const d = await res.json()
      if (!res.ok) {
        toast.error(d.error || "Upgrade failed")
        return
      }
      toast.success(`Upgraded to ${d.tier?.name || "a new"} Dream Card!`)
      await load()
    } catch {
      toast.error("Something went wrong")
    } finally {
      setUpgradingId(null)
    }
  }

  useEffect(() => {
    fetch("/api/dream-tiers")
      .then((r) => r.json())
      .then((d) => { if (Array.isArray(d?.tiers) && d.tiers.length) setTiers(d.tiers) })
      .catch(() => {})
    fetch("/api/merchants")
      .then((r) => r.json())
      .then((d) => setMerchants(d?.merchants || []))
      .catch(() => {})
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const idToken = await auth?.currentUser?.getIdToken()
      if (!idToken) { setData({ linked: false }); return }
      const res = await fetch("/api/dreamers/me", { headers: { Authorization: `Bearer ${idToken}` } })
      const json = await res.json()
      setData(res.ok ? json : { linked: false })
      setActiveTierId(null)
    } catch {
      setData({ linked: false })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    if (data?.linked) {
      const t = setTimeout(() => { setShowCoinDrop(true); setTimeout(() => setShowCoinDrop(false), 2000) }, 600)
      return () => clearTimeout(t)
    }
  }, [data?.linked])

  const me = data?.me
  const initials = (me?.firstName || me?.username || "D").charAt(0).toUpperCase()

  return (
    <div className="min-h-screen bg-editorial-cream">
      {me && <CoinDropAnimation isActive={showCoinDrop} coinCount={me.balance} />}
      <Header title="Dreamers" subtitle="Dream Coins and your Dream Card" />
      <main className="mx-auto max-w-[880px] px-4 py-6 md:py-12">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3 text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p>Loading your Dreamer wallet…</p>
          </div>
        ) : !data?.linked ? (
          <div className="space-y-6">
            <div className="max-w-xl space-y-3">
              <h1 className="font-display text-5xl font-extrabold leading-[0.9] md:text-6xl">For Dreamers.</h1>
              <p className="text-lg">In the Dreamers Community? Connect your Dreamer Dash account. You earn 100 Dream Coins for every ₦1,000 you give here, and you get your Dream Card.</p>
            </div>
            <LinkDreamerCard onLinked={load} />
          </div>
        ) : (
          <div className="space-y-6">
            <section className="rounded-[10px] bg-editorial-navy p-5 text-white md:p-9">
              <p>{me?.firstName ? `${me.firstName}'s Dream Coins` : "Your Dream Coins"}</p>
              <p className="mt-1 font-display text-6xl font-extrabold leading-none text-wall md:text-7xl"><SlotMachineCounter value={me?.balance || 0} duration={2} /></p>
              <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-white/25 pt-4">
                {[["Your place", `#${me?.rank ?? "-"}`], ["All time", (me?.totalEarned || 0).toLocaleString()], ["Streak", `${me?.streak || 0} days`]].map(([k, v]) => <div key={k}><dt className="text-sm text-white/80">{k}</dt><dd className="text-lg font-bold">{v}</dd></div>)}
              </dl>
            </section>

            {/* Tabs */}
            <Tabs defaultValue="card" className="space-y-6">
              <TabsList className="grid h-auto w-full grid-cols-3 p-1">
                <TabsTrigger value="card" className="min-h-[44px] text-[15px]">My card</TabsTrigger>
                <TabsTrigger value="leaderboard" className="min-h-[44px] text-[15px]">Top Dreamers</TabsTrigger>
                <TabsTrigger value="history" className="min-h-[44px] text-[15px]">History</TabsTrigger>
              </TabsList>

              <TabsContent value="card" className="space-y-6">
                {(() => {
                  const partnered = me?.partneredTotal || 0
                  const status = getEffectiveTierStatus(partnered, me?.grantedTierId, tiers)
                  const balance = me?.balance || 0
                  const upgradable = tiers.filter((t) => t.drCost > 0 && (!status.current || t.min > status.current.min))
                  const explicitActiveTier = activeTierId ? tiers.find((t) => t.id === activeTierId) || null : null
                  const tierForCard = explicitActiveTier || status.current || tiers[0]
                  const locked = !status.current
                  const viewingOther = !!explicitActiveTier && explicitActiveTier.id !== status.current?.id
                  const origin = typeof window !== "undefined" ? window.location.origin : "https://zeroup-partners-app.bridegai.workers.dev"
                  const qrValue = `${origin}/dreamer/${me?.dreamerId || ""}`
                  return (
                    <div className="space-y-6">
                      <Card className="border-0 shadow-none">
                        <CardHeader>
                          <CardTitle>Your Dream Card</CardTitle>
                          <CardDescription>
                            The more you give, the higher your card goes. Download it to print and carry.
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          {viewingOther && (
                            <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-lg bg-muted/50 text-sm">
                              <span className="text-muted-foreground">Viewing your <span className="text-foreground font-semibold">{explicitActiveTier!.name} Dream Card</span></span>
                              <Button variant="link" size="sm" className="h-auto p-0 self-start sm:self-auto" onClick={() => setActiveTierId(null)}>← Back to your {status.current?.name} card</Button>
                            </div>
                          )}
                          <DreamCard
                            tier={tierForCard}
                            name={me?.firstName || me?.username || "Dreamer"}
                            memberNumber={me?.memberNumber || ""}
                            memberSince={me?.memberSince || ""}
                            qrValue={qrValue}
                            locked={locked}
                            unlockHint={`Partner ₦${tiers[0].min.toLocaleString()} with ZeroUp to unlock your ${tiers[0].name} Dream Card`}
                          />
                        </CardContent>
                      </Card>

                      <Card className="border-0 shadow-none">
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2"><Share2 className="w-4 h-4" /> Partner through me</CardTitle>
                          <CardDescription>Share your link. You earn 50 Dream Coins for every ₦1,000 someone gives through it.</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="flex gap-2 items-center">
                            <div className="flex-1 bg-muted/50 rounded-lg px-3 py-2 text-sm font-mono truncate">{`${origin}/?ref=${me?.dreamerId || ""}`}</div>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-11 w-11 p-0 flex items-center justify-center shrink-0"
                              aria-label="Copy referral link"
                              onClick={() => {
                                navigator.clipboard.writeText(`${origin}/?ref=${me?.dreamerId || ""}`)
                                setRefCopied(true)
                                setTimeout(() => setRefCopied(false), 2000)
                              }}
                            >
                              {refCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                            </Button>
                          </div>
                        </CardContent>
                      </Card>

                      <Card className="border-0 shadow-none">
                        <CardHeader>
                          <CardTitle>{status.current ? `${status.current.name} Dream Card` : "Not yet a card holder"}</CardTitle>
                          <CardDescription>You've partnered ₦{partnered.toLocaleString()} with ZeroUp so far.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          {status.next ? (
                            <div>
                              <div className="flex justify-between text-sm mb-1">
                                <span className="text-muted-foreground">Progress to {status.next.name}</span>
                                <span className="font-medium">₦{status.amountToNext.toLocaleString()} to go</span>
                              </div>
                              <Progress value={Math.round(status.progress * 100)} />
                            </div>
                          ) : (
                            <p className="text-sm text-muted-foreground">You've reached the highest tier. 🖤</p>
                          )}
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                            {tiers.map((t) => {
                              const reached = !!status.current && status.current.min >= t.min
                              const isCurrent = status.current?.id === t.id
                              return (
                                <button
                                  type="button"
                                  key={t.id}
                                  onClick={() => { if (reached) setActiveTierId(t.id); else setPreviewTierId(t.id) }}
                                  className={`rounded-xl p-3 text-center border transition hover:scale-[1.03] hover:border-amber-400/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/50 ${isCurrent ? "border-amber-400 ring-1 ring-amber-400/40" : "border-border"} ${reached ? "" : "opacity-60"}`}
                                >
                                  <div className="h-8 rounded-md mb-2" style={{ background: resolveTierStyle(t.style).gradient }} />
                                  <p className="text-xs font-semibold">{t.name}</p>
                                  <p className="text-[13px] text-muted-foreground">₦{t.min.toLocaleString()}+</p>
                                </button>
                              )
                            })}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            You'll get an email when you reach a new card level.
                          </p>
                        </CardContent>
                      </Card>

                      {upgradable.length > 0 && (
                        <details className="group rounded-xl bg-card px-4 py-2 md:px-6"><summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between font-semibold [&::-webkit-details-marker]:hidden">Upgrade with Dream Coins<span aria-hidden="true" className="text-2xl font-normal group-open:rotate-45">+</span></summary><div className="space-y-4 pt-2"><p className="text-sm text-muted-foreground">Use your DR to upgrade your card now instead of waiting to partner more. Balance: {balance.toLocaleString()} DR.</p>
                          <CardContent className="space-y-3">
                            {upgradable.map((t) => {
                              const afford = balance >= t.drCost
                              const st = resolveTierStyle(t.style)
                              return (
                                <div key={t.id} className="flex items-center gap-3 p-3 rounded-lg border">
                                  <span className="w-8 h-5 rounded-sm flex-shrink-0" style={{ background: st.gradient }} />
                                  <div className="flex-1 min-w-0">
                                    <p className="font-semibold">{t.name} Dream Card</p>
                                    <p className="text-xs text-muted-foreground">{t.drCost.toLocaleString()} DR</p>
                                  </div>
                                  <Button size="sm" className="min-h-[44px]" disabled={!afford || upgradingId === t.id} onClick={() => upgradeTier(t.id)}>
                                    {upgradingId === t.id ? <Loader2 className="w-4 h-4 animate-spin" /> : afford ? "Upgrade" : "Not enough DR"}
                                  </Button>
                                </div>
                              )
                            })}
                          </CardContent>
                        </div></details>
                      )}

                      <details className="group rounded-xl bg-card px-4 py-2 md:px-6"><summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between font-semibold [&::-webkit-details-marker]:hidden">Sponsor a Dreamer<span aria-hidden="true" className="text-2xl font-normal group-open:rotate-45">+</span></summary><div className="space-y-4 pt-2"><p className="text-sm text-muted-foreground">Use your dream coins to gift another Dreamer a card tier. Enter their Telegram username.</p>
                        <CardContent className="space-y-3">
                          <Input placeholder="@username" value={sponsorUsername} onChange={(e) => setSponsorUsername(e.target.value)} />
                          <select
                            value={sponsorTierId}
                            onChange={(e) => setSponsorTierId(e.target.value)}
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base md:text-sm"
                          >
                            <option value="">Choose a tier to gift…</option>
                            {tiers.filter((t) => t.drCost > 0).map((t) => (
                              <option key={t.id} value={t.id}>{t.name} — {t.drCost.toLocaleString()} DR</option>
                            ))}
                          </select>
                          <Button className="w-full min-h-[44px]" disabled={sponsoring} onClick={sponsorTier}>
                            {sponsoring ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Gift className="w-4 h-4 mr-2" />}
                            Sponsor
                          </Button>
                        </CardContent>
                      </div></details>

                      <details className="group rounded-xl bg-card px-4 py-2 md:px-6"><summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between font-semibold [&::-webkit-details-marker]:hidden">What each card gives you<span aria-hidden="true" className="text-2xl font-normal group-open:rotate-45">+</span></summary><div className="space-y-4 pt-2"><p className="text-sm text-muted-foreground">What your Dream Card unlocks — and what's waiting at the next tiers.</p>
                        <CardContent className="space-y-5">
                          {tiers.map((t) => {
                            const unlocked = !!status.current && status.current.min >= t.min
                            const st = resolveTierStyle(t.style)
                            return (
                              <div key={t.id}>
                                <div className="flex items-center gap-2 mb-2">
                                  <span className="w-6 h-4 rounded-sm" style={{ background: st.gradient }} />
                                  <span className="font-semibold">{t.name} Dream Card</span>
                                  {unlocked ? (
                                    <Badge variant="secondary" className="text-[13px]">Unlocked</Badge>
                                  ) : (
                                    <span className="text-[13px] text-muted-foreground flex items-center gap-1">
                                      <Lock className="w-3 h-3" /> ₦{t.min.toLocaleString()}+
                                    </span>
                                  )}
                                </div>
                                {t.perks.length ? (
                                  <ul className="space-y-1.5 pl-1">
                                    {t.perks.map((p, i) => (
                                      <li key={i} className={`flex items-start gap-2 text-sm ${unlocked ? "" : "text-muted-foreground"}`}>
                                        {unlocked ? (
                                          <Check className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                                        ) : (
                                          <Lock className="w-3.5 h-3.5 mt-0.5 opacity-60 flex-shrink-0" />
                                        )}
                                        <span>{p}</span>
                                      </li>
                                    ))}
                                  </ul>
                                ) : (
                                  <p className="text-sm text-muted-foreground pl-1">Perks coming soon.</p>
                                )}
                              </div>
                            )
                          })}
                        </CardContent>
                      </div></details>

                      {merchants.length > 0 && (
                        <Card className="border-0 shadow-none">
                          <CardHeader>
                            <CardTitle>Where to use your card</CardTitle>
                            <CardDescription>Show your Dream Card at these partners for a discount.</CardDescription>
                          </CardHeader>
                          <CardContent className="space-y-3">
                            {merchants.map((m) => {
                              const minTier = m.minTierId ? tiers.find((t) => t.id === m.minTierId) : null
                              const qualifies = !minTier || (!!status.current && status.current.min >= minTier.min)
                              return (
                                <div key={m.id} className="flex items-start gap-3 p-3 rounded-lg border">
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                      <p className="font-semibold">{m.name}</p>
                                      {m.category && <span className="text-xs text-muted-foreground">{m.category}</span>}
                                    </div>
                                    {m.location && <p className="text-xs text-muted-foreground">{m.location}</p>}
                                    {m.description && <p className="text-sm text-muted-foreground mt-0.5">{m.description}</p>}
                                    <p className="text-sm font-semibold text-primary mt-1">{m.discount}</p>
                                  </div>
                                  <div className="flex-shrink-0">
                                    {qualifies ? (
                                      <Badge variant="secondary" className="text-[13px]">You qualify</Badge>
                                    ) : (
                                      <span className="text-[13px] text-muted-foreground flex items-center gap-1"><Lock className="w-3 h-3" /> {minTier?.name}+</span>
                                    )}
                                  </div>
                                </div>
                              )
                            })}
                          </CardContent>
                        </Card>
                      )}
                    </div>
                  )
                })()}
              </TabsContent>

              <TabsContent value="leaderboard" className="space-y-6">
                <Card className="border-0 shadow-none">
                  <CardHeader>
                    <CardTitle>Top Dreamers</CardTitle>
                    <CardDescription>Ranked by dream coins earned</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {(data.leaderboard || []).map((p) => (
                        <div key={p.rank} className={`flex items-center gap-4 p-3 rounded-lg ${p.isMe ? "bg-primary/10 border border-primary/20" : "hover:bg-muted/60"}`}>
                          <div className="flex items-center gap-3">
                            {getRankIcon(p.rank)}
                            <Avatar className="w-10 h-10">
                              {p.photoUrl && <AvatarImage src={p.photoUrl} alt={p.name} />}
                              <AvatarFallback className={p.isMe ? "bg-primary text-primary-foreground" : ""}>{p.name.charAt(0).toUpperCase()}</AvatarFallback>
                            </Avatar>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="font-semibold truncate">{p.name}</p>
                              {p.isMe && <Badge variant="secondary">You</Badge>}
                            </div>
                            {p.username && <p className="text-sm text-muted-foreground truncate">@{p.username}</p>}
                          </div>
                          <div className="flex items-center gap-2">
                            <Coins className="w-4 h-4 text-primary" />
                            <p className="font-bold text-lg">{p.balance.toLocaleString()}</p>
                          </div>
                        </div>
                      ))}
                      {(!data.leaderboard || data.leaderboard.length === 0) && (
                        <p className="text-sm text-muted-foreground text-center py-6">No leaderboard data yet.</p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="history" className="space-y-6">
                <Card className="border-0 shadow-none">
                  <CardHeader>
                    <CardTitle>Recent Activity</CardTitle>
                    <CardDescription>Your latest dream coin earnings and spending</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {(data.history || []).map((tx, i) => {
                        const earned = tx.amount >= 0
                        return (
                          <div key={i} className="flex items-center gap-4 p-3 rounded-lg hover:bg-muted/60">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${earned ? "bg-green-100 text-green-600" : "bg-red-100 text-red-600"}`}>
                              {earned ? <TrendingUp className="w-5 h-5" /> : <ShoppingBag className="w-5 h-5" />}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium truncate">{tx.description || tx.type}</p>
                              <p className="text-sm text-muted-foreground">{tx.createdAt ? new Date(tx.createdAt).toLocaleDateString('en-GB') : ""}</p>
                            </div>
                            <div className={`text-right font-bold ${earned ? "text-green-600" : "text-red-600"}`}>
                              {earned ? "+" : "-"}{Math.abs(tx.amount).toLocaleString()}
                            </div>
                          </div>
                        )
                      })}
                      {(!data.history || data.history.length === 0) && (
                        <p className="text-sm text-muted-foreground text-center py-6">No activity yet.</p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>

            {previewTierId && (() => {
              const t = tiers.find((x) => x.id === previewTierId)
              if (!t) return null
              const origin = typeof window !== "undefined" ? window.location.origin : "https://zeroup-partners-app.bridegai.workers.dev"
              return (
                <Dialog open={!!previewTierId} onOpenChange={(o) => { if (!o) setPreviewTierId(null) }}>
                  <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle>{t.name} Dream Card</DialogTitle>
                      <DialogDescription>Preview of the {t.name} Dream Card design. Reach this tier to download.</DialogDescription>
                    </DialogHeader>
                    <DreamCard
                      tier={t}
                      name={me?.firstName || me?.username || "Dreamer"}
                      memberNumber={me?.memberNumber || ""}
                      memberSince={me?.memberSince || ""}
                      qrValue={`${origin}/dreamer/${me?.dreamerId || ""}`}
                      previewOnly
                    />
                  </DialogContent>
                </Dialog>
              )
            })()}
          </div>
        )}
      </main>
    </div>
  )
}

export default function DreamersCoinPage() {
  return (
    <ProtectedRoute>
      <DreamersCoinContent />
    </ProtectedRoute>
  )
}
