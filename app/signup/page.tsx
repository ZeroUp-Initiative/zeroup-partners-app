'use client'

import type React from "react"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { createUserWithEmailAndPassword, updateProfile, sendEmailVerification } from "firebase/auth"
import { auth, db } from "@/lib/firebase/client"
import { authedFetch } from '@/lib/authed-fetch'
import { verifyEmailActionCodeSettings } from "@/lib/firebase/action-code-settings"
import { doc, setDoc, serverTimestamp } from "firebase/firestore"
import Link from "next/link"
import toast from "react-hot-toast"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ArrowLeft, Eye, EyeOff, TriangleAlert } from "lucide-react"

function FullPageLoader() {
  return (
    <div className="flex h-screen w-full items-center justify-center bg-editorial-cream">
      <div className="h-12 w-12 animate-spin rounded-full border-4 border-solid border-editorial-navy border-t-transparent" />
    </div>
  )
}

const inputClass = "bg-white border-editorial-border text-editorial-navy placeholder:text-editorial-muted/60 focus:border-editorial-navy/60 transition-colors h-11"

export default function SignupPage() {
  const { user, isLoading: isAuthLoading } = useAuth()
  const router = useRouter()

  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [organization, setOrganization] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    if (!isAuthLoading && user) {
      router.push("/dashboard")
    }
  }, [user, isAuthLoading, router])

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError("")

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password)
      const firebaseUser = userCredential.user

      await setDoc(doc(db, "users", firebaseUser.uid), {
        firstName,
        lastName,
        email,
        organization: organization || "",
        createdAt: serverTimestamp(),
        emailVerified: false,
      })

      await updateProfile(firebaseUser, {
        displayName: `${firstName} ${lastName}`.trim(),
      })

      await sendEmailVerification(firebaseUser, verifyEmailActionCodeSettings)

      // Send welcome / application-received email (fire-and-forget, don't block signup flow)
      authedFetch('/api/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: email,
          type: 'welcome',
          data: { name: firstName },
        }),
      }).catch(() => {})

        // Check whether this signup just crossed a new 100-partner milestone
        // (fire-and-forget — worst case it's caught on the next signup instead).
        firebaseUser.getIdToken().then((idToken) => {
          fetch('/api/milestones/check-partners', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
          }).catch(() => {})
        }).catch(() => {})

      toast.success("Account created! Check your email to verify your account.")
    } catch (err: any) {
      let errorMessage = "Signup failed. Please try again."
      if (err.code === "auth/email-already-in-use") {
        errorMessage = "This email is already in use. Try signing in instead."
      } else if (err.code === "auth/weak-password") {
        errorMessage = "Password must be at least 6 characters."
      } else if (err.code) {
        errorMessage = err.message
      }
      setError(errorMessage)
      setIsLoading(false)
    }
  }

  if (isAuthLoading || user) return <FullPageLoader />

  return (
    <div className="min-h-screen relative flex items-center justify-center p-4 bg-editorial-cream">
      <div className="w-full max-w-md relative z-10 py-8">
        {/* Back link */}
        <Link
          href="/"
          className="group mb-4 inline-flex min-h-[44px] items-center text-editorial-muted transition-colors hover:text-editorial-navy"
        >
          <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
          Back to home
        </Link>

        {/* Logo + brand */}
        <div className="flex flex-col items-center gap-3 mb-8">
          <img src="/images/site/logo.png" alt="ZeroUp Initiative" className="h-10 w-auto" />
          <div className="text-center">
            <h1 className="font-display text-xl font-bold text-editorial-navy tracking-tight">ZeroUp Partners</h1>
            <p className="text-sm text-editorial-muted">People. Partnerships. Possibilities.</p>
          </div>
        </div>

        {/* Card */}
        <div className="rounded-2xl border border-editorial-border bg-white shadow-sm p-5 sm:p-8">
          <div className="mb-6">
            <h2 className="font-display text-2xl font-bold text-editorial-navy">Create Account</h2>
            <p className="text-sm text-editorial-muted mt-1">
              An account keeps all your gifts in one place. You can also partner without one.
            </p>
          </div>

          <p className="mb-6 rounded-lg bg-poster-soft px-4 py-3 text-sm">Writing from a school? You don&apos;t need an account. <Link href="/?school" className="font-semibold underline">Tell us about your school</Link></p>

          <form onSubmit={handleSignup} className="space-y-5">
            {error && (
              <div className="flex gap-3 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700">
                <TriangleAlert className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <p className="text-sm">{error}</p>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-4">
              <div className="space-y-1.5 flex-1">
                <Label htmlFor="firstName" className="text-editorial-ink text-sm">
                  First Name
                </Label>
                <Input
                  id="firstName"
                  placeholder="John"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  required
                  disabled={isLoading}
                  className={inputClass}
                />
              </div>
              <div className="space-y-1.5 flex-1">
                <Label htmlFor="lastName" className="text-editorial-ink text-sm">
                  Last Name
                </Label>
                <Input
                  id="lastName"
                  placeholder="Doe"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  required
                  disabled={isLoading}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-editorial-ink text-sm">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={isLoading}
                className={inputClass}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-editorial-ink text-sm">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="At least 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={isLoading}
                  className={`${inputClass} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={isLoading}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-1 top-1/2 -translate-y-1/2 h-9 w-9 flex items-center justify-center text-editorial-muted hover:text-editorial-navy transition-colors"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

              <div className="space-y-1.5">
                <Label htmlFor="organization" className="text-editorial-ink text-sm">
                  Organization <span className="text-editorial-muted/70">(optional)</span>
                </Label>
                <Input
                  id="organization"
                  placeholder="Your company or NGO"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  disabled={isLoading}
                  className={inputClass}
                />
              </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-11 text-base font-semibold rounded-xl bg-editorial-navy hover:bg-editorial-navy-deep text-white border-0 transition-colors"
            >
              {isLoading ? "Creating your account…" : "Create account"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-editorial-muted">
            Already have an account?{" "}
            <Link href="/login" className="text-editorial-navy font-medium hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
