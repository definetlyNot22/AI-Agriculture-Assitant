'use client'

import { useState } from 'react'
import { RefreshCw, ShieldCheck, Sprout, WifiOff } from 'lucide-react'
import { useAuth } from './auth-context'
import { AuthForm } from './auth-forms'
import { Card, CardBody } from '@/components/agri/card'
import { Skeleton } from '@/components/agri/misc'

export function AuthGate({
  children,
  featureName,
}: {
  children: React.ReactNode
  featureName?: string
}) {
  const { isLoading, isAuthenticated, authError, refreshProfile } = useAuth()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [retrying, setRetrying] = useState(false)

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6" aria-busy="true" aria-label="Checking authentication">
        <Skeleton className="h-44 rounded-2xl" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Skeleton className="h-40 rounded-2xl" />
          <Skeleton className="h-40 rounded-2xl" />
        </div>
      </div>
    )
  }

  if (authError) {
    return (
      <Card className="mx-auto max-w-xl">
        <CardBody className="flex flex-col items-center gap-4 py-10 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
            <WifiOff className="size-7" aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-bold">Unable to connect to backend</h2>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground">{authError}</p>
          </div>
          <button
            type="button"
            disabled={retrying}
            onClick={async () => {
              setRetrying(true)
              await refreshProfile()
              setRetrying(false)
            }}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
          >
            <RefreshCw className={`size-4 ${retrying ? 'animate-spin' : ''}`} aria-hidden="true" />
            Retry connection
          </button>
        </CardBody>
      </Card>
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="mx-auto grid w-full max-w-5xl items-start gap-6 py-4 lg:grid-cols-[1fr_minmax(0,480px)]">
        <Card className="overflow-hidden">
          <CardBody className="flex flex-col gap-5 p-6 md:p-8">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground">
              <Sprout className="size-6" aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-2">
              <h2 className="text-2xl font-bold tracking-tight text-balance">
                {featureName
                  ? `Sign in to access ${featureName}`
                  : 'Welcome to AgriSense AI Agriculture Assistant'}
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
                Sign in or create a farmer profile to load your real farm location, live weather
                advisories, crop suitability models, leaf disease scans, and agronomy assistant
                history from the backend.
              </p>
            </div>
            <ul className="flex flex-col gap-2.5 border-t border-border pt-4 text-sm text-muted-foreground">
              <li className="flex items-center gap-2.5">
                <ShieldCheck className="size-4 shrink-0 text-primary" aria-hidden="true" />
                Secured with JWT authentication — no synthetic or demo farmer profiles are shown.
              </li>
              <li className="flex items-center gap-2.5">
                <ShieldCheck className="size-4 shrink-0 text-primary" aria-hidden="true" />
                Your scans, soil runs, and chat history are saved directly to your account.
              </li>
            </ul>
          </CardBody>
        </Card>

        <AuthForm mode={mode} redirectTo="" onModeSwitch={setMode} />
      </div>
    )
  }

  return <>{children}</>
}
