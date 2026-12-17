'use client'

import { useDashboard, useMarketPrices, useWeather } from '@/hooks/use-farm-data'
import { Skeleton } from '@/components/agri/misc'
import { WelcomeHero } from './welcome-hero'
import { StatCards } from './stat-cards'
import { YieldChart } from './yield-chart'
import { AlertsPanel } from './alerts-panel'
import { CropFields } from './crop-fields'
import { MarketSnapshot } from './market-snapshot'

const myCrops = ['Wheat', 'Onion', 'Tomato', 'Chickpea']

export function DashboardView() {
  const { data: dashboard } = useDashboard()
  const { data: weather } = useWeather()
  const { data: prices } = useMarketPrices()

  if (!dashboard || !weather) {
    return (
      <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading dashboard">
        <Skeleton className="h-72 rounded-3xl" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-40 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    )
  }

  return (
    <>
      <WelcomeHero farmerName={dashboard.farmerName} weather={weather} />
      <StatCards stats={dashboard.stats} />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="flex flex-col gap-6 xl:col-span-2">
          <YieldChart data={dashboard.yieldTrend} />
          <CropFields fields={dashboard.fields} />
        </div>
        <div className="flex flex-col gap-6">
          <AlertsPanel alerts={dashboard.alerts} />
          {prices ? <MarketSnapshot prices={prices.filter((p) => myCrops.includes(p.crop))} /> : <Skeleton className="h-64 rounded-2xl" />}
        </div>
      </div>
    </>
  )
}
