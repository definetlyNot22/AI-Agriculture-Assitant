'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AlertCircle, Leaf, Loader2, Lock, Mail, MapPin, Sprout, User } from 'lucide-react'
import { useAuth } from './auth-context'
import { controlClass } from '@/components/agri/form-fields'
import { Card, CardBody, CardHeader } from '@/components/agri/card'

interface AuthFormProps {
  mode: 'login' | 'register'
  redirectTo?: string
  onModeSwitch?: (next: 'login' | 'register') => void
}

export function AuthForm({ mode, redirectTo = '/', onModeSwitch }: AuthFormProps) {
  const router = useRouter()
  const { login, register } = useAuth()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [location, setLocation] = useState('')
  const [farmSizeAcres, setFarmSizeAcres] = useState('')
  const [primaryCrops, setPrimaryCrops] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)

    try {
      if (mode === 'login') {
        await login({ email: email.trim(), password })
      } else {
        const parsedAcres = farmSizeAcres.trim() ? Number(farmSizeAcres) : null
        await register({
          full_name: fullName.trim(),
          email: email.trim(),
          password,
          location: location.trim() || null,
          farm_size_acres: parsedAcres !== null && !Number.isNaN(parsedAcres) ? parsedAcres : null,
          primary_crops: primaryCrops.trim() || null,
        })
      }
      if (redirectTo) {
        router.push(redirectTo)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Card className="w-full max-w-lg overflow-hidden">
      <CardHeader
        title={mode === 'login' ? 'Sign in to AgriSense' : 'Create your farmer account'}
        description={
          mode === 'login'
            ? 'Access your personalized dashboard, weather advisories, and saved AI diagnostics.'
            : 'Set up your farm profile to receive tailored weather, crop, and disease tracking.'
        }
        icon={<Leaf className="size-5" aria-hidden="true" />}
      />
      <CardBody>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {mode === 'register' ? (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="auth-full-name" className="text-sm font-medium">
                Full name <span className="text-destructive">*</span>
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <input
                  id="auth-full-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className={`${controlClass} pl-9`}
                />
              </div>
            </div>
          ) : null}

          <div className="flex flex-col gap-1.5">
            <label htmlFor="auth-email" className="text-sm font-medium">
              Email address <span className="text-destructive">*</span>
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="farmer@example.com"
                className={`${controlClass} pl-9`}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="auth-password" className="text-sm font-medium">
              Password <span className="text-destructive">*</span>
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input
                id="auth-password"
                type="password"
                required
                minLength={mode === 'register' ? 8 : 1}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'register' ? 'At least 8 characters' : 'Enter your password'}
                className={`${controlClass} pl-9`}
              />
            </div>
          </div>

          {mode === 'register' ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="auth-location" className="text-sm font-medium">
                    Farm location
                  </label>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                    <input
                      id="auth-location"
                      type="text"
                      maxLength={150}
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="City or district"
                      className={`${controlClass} pl-9`}
                    />
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="auth-farm-size" className="text-sm font-medium">
                    Farm size (acres)
                  </label>
                  <input
                    id="auth-farm-size"
                    type="number"
                    min={0}
                    max={100000}
                    step="0.1"
                    value={farmSizeAcres}
                    onChange={(e) => setFarmSizeAcres(e.target.value)}
                    placeholder="e.g. 5.5"
                    className={`${controlClass} font-mono`}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="auth-primary-crops" className="text-sm font-medium">
                  Primary crops
                </label>
                <div className="relative">
                  <Sprout className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <input
                    id="auth-primary-crops"
                    type="text"
                    maxLength={255}
                    value={primaryCrops}
                    onChange={(e) => setPrimaryCrops(e.target.value)}
                    placeholder="e.g. Wheat, Tomato, Rice"
                    className={`${controlClass} pl-9`}
                  />
                </div>
              </div>
            </>
          ) : null}

          {error ? (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-xl bg-destructive/10 p-3 text-sm text-destructive"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </p>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="mt-1 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 disabled:opacity-60"
          >
            {submitting ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
            {mode === 'login' ? (submitting ? 'Signing in…' : 'Sign in') : submitting ? 'Creating account…' : 'Create account'}
          </button>

          <p className="pt-1 text-center text-sm text-muted-foreground">
            {mode === 'login' ? (
              <>
                New to AgriSense?{' '}
                {onModeSwitch ? (
                  <button
                    type="button"
                    onClick={() => onModeSwitch('register')}
                    className="font-semibold text-primary hover:underline"
                  >
                    Create an account
                  </button>
                ) : (
                  <Link href="/register" className="font-semibold text-primary hover:underline">
                    Create an account
                  </Link>
                )}
              </>
            ) : (
              <>
                Already have an account?{' '}
                {onModeSwitch ? (
                  <button
                    type="button"
                    onClick={() => onModeSwitch('login')}
                    className="font-semibold text-primary hover:underline"
                  >
                    Sign in
                  </button>
                ) : (
                  <Link href="/login" className="font-semibold text-primary hover:underline">
                    Sign in
                  </Link>
                )}
              </>
            )}
          </p>
        </form>
      </CardBody>
    </Card>
  )
}
