'use client'

import { AlertCircle, RefreshCw } from 'lucide-react'
import { useAuth } from '@/components/auth/auth-context'
import { AuthGate } from '@/components/auth/auth-gate'
import { useDashboard, useHistory, useWeather } from '@/hooks/use-farm-data'
import { Card, CardBody } from '@/components/agri/card'
import { Skeleton } from '@/components/agri/misc'
import { WelcomeHero } from './welcome-hero'
import { StatCards } from './stat-cards'
import { YieldChart } from './yield-chart'
import { AlertsPanel } from './alerts-panel'
import { CropFields } from './crop-fields'

export function DashboardView() {
  return (
    <AuthGate featureName="your Farm Dashboard">
      <DashboardContent />
    </AuthGate>
  )
}

function DashboardContent() {
  const { user } = useAuth()
  const {
    data: dashboard,
    error: dashboardError,
    isLoading: dashboardLoading,
    mutate: retryDashboard,
  } = useDashboard()
  const {
    data: weather,
    error: weatherError,
    isLoading: weatherLoading,
  } = useWeather()
  const { data: history } = useHistory()

  if (!user) return null

  if (dashboardLoading && !dashboard) {
    return (
      <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading dashboard">
        <Skeleton className="h-72 rounded-3xl" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-36 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    )
  }

  if (dashboardError || !dashboard) {
    return (
      <Card>
        <CardBody className="flex flex-col items-center gap-3 py-10 text-center">
          <AlertCircle className="size-8 text-destructive" aria-hidden="true" />
          <p className="font-semibold">Unable to load dashboard analytics</p>
          <p className="max-w-md text-sm text-muted-foreground">
            {dashboardError instanceof Error
              ? dashboardError.message
              : 'An unexpected error occurred while fetching your farm metrics.'}
          </p>
          <button
            type="button"
            onClick={() => retryDashboard()}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <RefreshCw className="size-4" aria-hidden="true" />
            Retry
          </button>
        </CardBody>
      </Card>
    )
  }

  return (
    <>
      <WelcomeHero
        user={user}
        weather={weather}
        weatherLoading={weatherLoading}
        weatherError={weatherError}
      />
      <StatCards dashboard={dashboard} user={user} />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="flex flex-col gap-6 xl:col-span-2">
          <YieldChart
            cropBreakdown={dashboard.crop_breakdown}
            diseaseBreakdown={dashboard.disease_breakdown}
          />
          <CropFields
            cropRecommendations={history?.crop_recommendations ?? []}
            diseaseReports={history?.disease_reports ?? []}
          />
        </div>
        <div className="flex flex-col gap-6">
          <AlertsPanel
            insights={dashboard.insights}
            activities={dashboard.recent_activities}
          />
        </div>
      </div>
    </>
  )
}
