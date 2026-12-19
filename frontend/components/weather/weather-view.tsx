'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  AlertCircle,
  Clock,
  CloudOff,
  CloudRain,
  Droplets,
  MapPin,
  RefreshCw,
  Search,
  Sprout,
  Wind,
} from 'lucide-react'
import { useAuth } from '@/components/auth/auth-context'
import { AuthGate } from '@/components/auth/auth-gate'
import { useWeather } from '@/hooks/use-farm-data'
import {
  formatWeatherTimestamp,
  useCooldownCountdown,
} from '@/hooks/use-cooldown-countdown'
import { Card, CardBody, CardHeader } from '@/components/agri/card'
import { Badge } from '@/components/agri/badge'
import { Skeleton, WeatherIcon, mapConditionText } from '@/components/agri/misc'
import { controlClass } from '@/components/agri/form-fields'
import { cn } from '@/lib/utils'

const tooltipStyle = {
  background: 'var(--popover)',
  color: 'var(--popover-foreground)',
  border: '1px solid var(--border)',
  borderRadius: 12,
  fontSize: 12,
}

export function WeatherView() {
  return (
    <AuthGate featureName="Live Weather Forecast">
      <WeatherContent />
    </AuthGate>
  )
}

function WeatherContent() {
  const { user } = useAuth()
  const [searchInput, setSearchInput] = useState('')
  const [activeLocation, setActiveLocation] = useState<string | undefined>(undefined)
  const [chart, setChart] = useState<'temperature' | 'rain'>('temperature')
  const refreshInFlightRef = useRef(false)

  const { data, error, isLoading, isValidating, mutate } = useWeather(activeLocation)
  const { isCoolingDown, cooldownExpired, formattedCountdown } = useCooldownCountdown(
    data?.cooldown_active,
    data?.cooldown_until,
    data?.retry_after_seconds,
  )

  const lastUpdatedLabel = formatWeatherTimestamp(data?.last_successful_at || data?.fetched_at)

  function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = searchInput.trim().replace(/\s+/g, ' ')
    if (!trimmed) {
      setActiveLocation(undefined)
      return
    }
    if (trimmed.toLowerCase() === (activeLocation ?? '').toLowerCase()) {
      return
    }
    setActiveLocation(trimmed)
  }

  async function handleControlledRefresh() {
    if (isCoolingDown || isValidating || refreshInFlightRef.current) return
    refreshInFlightRef.current = true
    try {
      await mutate()
    } finally {
      refreshInFlightRef.current = false
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <MapPin className="size-4 shrink-0 text-primary" aria-hidden="true" />
              <span>
                Showing forecast for{' '}
                <strong className="text-foreground">
                  {activeLocation || user?.location || 'No default location set'}
                </strong>
              </span>
            </div>
            {lastUpdatedLabel ? (
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Clock className="size-3.5 text-primary" aria-hidden="true" />
                <span>Last successful update: {lastUpdatedLabel}</span>
              </p>
            ) : null}
          </div>

          <form onSubmit={handleSearch} className="flex flex-1 gap-2 sm:max-w-md">
            <label htmlFor="weather-location-search" className="sr-only">
              Check weather for city or district
            </label>
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                id="weather-location-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search city or district…"
                className={`${controlClass} pl-9`}
              />
            </div>
            <button
              type="submit"
              className="inline-flex h-10 shrink-0 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Check
            </button>
            {activeLocation ? (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('')
                  setActiveLocation(undefined)
                }}
                className="inline-flex h-10 shrink-0 items-center rounded-xl border border-border bg-card px-3 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted"
              >
                Reset
              </button>
            ) : null}
          </form>
        </CardBody>
      </Card>

      {isLoading && !data ? (
        <div className="grid gap-6 lg:grid-cols-3" aria-busy="true">
          <Skeleton className="h-80 rounded-2xl lg:col-span-2" />
          <Skeleton className="h-80 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl lg:col-span-3" />
        </div>
      ) : error ? (
        <Card>
          <CardBody className="flex flex-col items-center gap-3 py-10 text-center">
            <AlertCircle className="size-8 text-destructive" aria-hidden="true" />
            <p className="font-semibold">Failed to load weather data</p>
            <p className="max-w-md text-sm text-muted-foreground">
              {error instanceof Error ? error.message : 'Unable to reach weather endpoint.'}
            </p>
            <button
              type="button"
              disabled={isValidating}
              onClick={handleControlledRefresh}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
            >
              <RefreshCw className={cn('size-4', isValidating && 'animate-spin')} aria-hidden="true" />
              {isValidating ? 'Refreshing…' : 'Retry'}
            </button>
          </CardBody>
        </Card>
      ) : !data || !data.available ? (
        <Card>
          <CardBody className="flex flex-col items-center gap-4 py-12 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              <CloudOff className="size-7" aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center justify-center gap-2">
                <h2 className="text-lg font-bold">Live weather unavailable</h2>
                {data?.provider && data.provider !== 'none' ? (
                  <Badge tone="neutral">{data.provider}</Badge>
                ) : null}
                {isCoolingDown ? (
                  <Badge tone="amber">Cooldown · {formattedCountdown}</Badge>
                ) : null}
              </div>
              {data?.location ? (
                <p className="text-xs text-muted-foreground">Requested location: {data.location}</p>
              ) : null}
              <p className="max-w-lg text-sm leading-relaxed text-muted-foreground">
                {data?.error_message ||
                  'Please enter a location above or set your farm location in Profile to retrieve live weather.'}
              </p>
              {lastUpdatedLabel ? (
                <p className="text-xs text-muted-foreground">
                  Last successful update: <span className="font-medium text-foreground">{lastUpdatedLabel}</span>
                </p>
              ) : null}
              {isCoolingDown ? (
                <p className="text-xs font-medium text-warning-foreground">
                  Upstream rate limit cooldown active. Next fresh check allowed in{' '}
                  <span className="font-mono font-semibold">{formattedCountdown}</span> (no automatic
                  requests are being sent).
                </p>
              ) : cooldownExpired ? (
                <p className="text-xs font-medium text-primary">
                  Cooldown finished. Click below to run a single controlled weather check.
                </p>
              ) : null}
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {!user?.location ? (
                <Link
                  href="/profile"
                  className="inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  Set location in Profile
                </Link>
              ) : null}
              <button
                type="button"
                disabled={isCoolingDown || isValidating}
                onClick={handleControlledRefresh}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
              >
                <RefreshCw className={cn('size-4', isValidating && 'animate-spin')} aria-hidden="true" />
                {isCoolingDown
                  ? `Wait ${formattedCountdown}`
                  : isValidating
                    ? 'Checking…'
                    : 'Check fresh weather'}
              </button>
            </div>
          </CardBody>
        </Card>
      ) : (
        <LiveWeatherPanels
          data={data}
          chart={chart}
          setChart={setChart}
          isCoolingDown={isCoolingDown}
          cooldownExpired={cooldownExpired}
          formattedCountdown={formattedCountdown}
          lastUpdatedLabel={lastUpdatedLabel}
          isValidating={isValidating}
          onRefresh={handleControlledRefresh}
        />
      )}
    </div>
  )
}

function LiveWeatherPanels({
  data,
  chart,
  setChart,
  isCoolingDown,
  cooldownExpired,
  formattedCountdown,
  lastUpdatedLabel,
  isValidating,
  onRefresh,
}: {
  data: NonNullable<ReturnType<typeof useWeather>['data']>
  chart: 'temperature' | 'rain'
  setChart: (v: 'temperature' | 'rain') => void
  isCoolingDown: boolean
  cooldownExpired: boolean
  formattedCountdown: string
  lastUpdatedLabel: string | null
  isValidating: boolean
  onRefresh: () => void
}) {
  const temp = data.temperature_c ?? 0
  const humidity = data.humidity ?? 0
  const wind = data.wind_speed_kmh ?? 0
  const rain = data.rainfall_mm ?? 0
  const condition = mapConditionText(data.condition_text)
  const firstDayRain = data.forecast[0]?.precipitation_mm ?? rain

  const metrics = [
    { label: 'Humidity', value: `${humidity}%`, icon: Droplets },
    { label: 'Wind speed', value: `${wind} km/h`, icon: Wind },
    { label: 'Rainfall', value: `${rain} mm`, icon: CloudRain },
  ]

  const chartData = data.forecast.map((d) => ({
    date: new Date(`${d.date}T00:00:00`).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    }),
    maxTemp: d.temp_max_c,
    minTemp: d.temp_min_c,
    precipitation: d.precipitation_mm,
  }))

  return (
    <>
      {data.is_stale || data.cooldown_active ? (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-2xl border border-warning/40 bg-warning/15 p-4 text-sm text-warning-foreground sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <div className="flex flex-col gap-1">
              <span className="font-semibold">
                Showing cached weather data{data.is_stale ? ' (potentially stale)' : ''}
              </span>
              {data.notice ? <span className="text-xs opacity-90">{data.notice}</span> : null}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                {lastUpdatedLabel ? <span>Last successful update: {lastUpdatedLabel}</span> : null}
                {isCoolingDown ? (
                  <span>
                    Fresh check available in{' '}
                    <strong className="font-mono">{formattedCountdown}</strong>
                  </span>
                ) : cooldownExpired ? (
                  <span>Cooldown ended — ready for one controlled fresh check.</span>
                ) : null}
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={isCoolingDown || isValidating}
            onClick={onRefresh}
            className="inline-flex h-9 shrink-0 items-center gap-2 rounded-xl border border-warning/40 bg-card px-3.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw className={cn('size-3.5', isValidating && 'animate-spin')} aria-hidden="true" />
            {isCoolingDown
              ? `Wait ${formattedCountdown}`
              : isValidating
                ? 'Refreshing…'
                : 'Try fresh update'}
          </button>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="overflow-hidden lg:col-span-2">
          <div className="flex flex-col gap-6 bg-secondary p-6 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-5">
              <WeatherIcon condition={condition} className="size-20 text-warning" strokeWidth={1.25} />
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-medium text-secondary-foreground/85">{data.location}</p>
                  <Badge tone="neutral">{data.provider}</Badge>
                  {data.is_stale ? (
                    <Badge tone="amber">Cached (Stale)</Badge>
                  ) : data.cached ? (
                    <Badge tone="green">Cached</Badge>
                  ) : null}
                </div>
                <p className="font-mono text-6xl font-semibold tracking-tighter text-secondary-foreground">
                  {Math.round(temp)}°C
                </p>
                <p className="font-medium text-secondary-foreground">{data.condition_text || 'Current weather'}</p>
              </div>
            </div>
            <div className="flex flex-col gap-1 text-xs text-secondary-foreground/80 md:text-right">
              {data.latitude !== null && data.longitude !== null ? (
                <span className="font-mono">
                  Lat {data.latitude.toFixed(2)} · Lon {data.longitude.toFixed(2)}
                </span>
              ) : null}
              {lastUpdatedLabel ? <span>Updated {lastUpdatedLabel}</span> : null}
            </div>
          </div>

          <CardBody className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {metrics.map((m) => (
              <div key={m.label} className="flex items-center gap-3 rounded-xl border border-border p-3">
                <m.icon className="size-5 text-primary" aria-hidden="true" />
                <div className="flex flex-col">
                  <span className="text-xs text-muted-foreground">{m.label}</span>
                  <span className="font-mono font-semibold">{m.value}</span>
                </div>
              </div>
            ))}
          </CardBody>
        </Card>

        <Card className="flex flex-col">
          <CardHeader
            title="Farming advisories"
            description={lastUpdatedLabel ? `Last updated ${lastUpdatedLabel}` : 'Live agronomic rules'}
            icon={<Sprout className="size-5" aria-hidden="true" />}
          />
          <CardBody className="flex flex-1 flex-col justify-between gap-4">
            <ul className="flex flex-col gap-2.5 text-sm leading-relaxed">
              {data.advisories.map((adv, idx) => (
                <li key={`${idx}-${adv.slice(0, 16)}`} className="flex gap-2 text-foreground">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                  <span>{adv}</span>
                </li>
              ))}
            </ul>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <Suitability label="Spraying" ok={wind < 20 && rain < 2} />
              <Suitability label="Irrigation" ok={rain < 5 && firstDayRain < 10} />
              <Suitability label="Field entry" ok={firstDayRain < 15} />
              <Suitability label="Sowing" ok={temp > 10 && temp < 35} />
            </div>
          </CardBody>
        </Card>
      </div>

      {data.forecast.length > 0 ? (
        <>
          <Card>
            <CardHeader title={`${data.forecast.length}-day forecast`} />
            <CardBody>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {data.forecast.map((d, i) => {
                  const dayLabel =
                    i === 0
                      ? 'Today'
                      : new Date(`${d.date}T00:00:00`).toLocaleDateString('en-US', { weekday: 'short' })
                  const dateLabel = new Date(`${d.date}T00:00:00`).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                  })
                  return (
                    <li
                      key={d.date}
                      className={cn(
                        'flex flex-col items-center gap-2 rounded-2xl border p-4 text-center',
                        i === 0 ? 'border-primary bg-secondary/70' : 'border-border',
                      )}
                    >
                      <span className="text-sm font-semibold">{dayLabel}</span>
                      <span className="text-xs text-muted-foreground">{dateLabel}</span>
                      <WeatherIcon
                        condition={mapConditionText(d.condition)}
                        className="size-8 text-primary"
                        strokeWidth={1.5}
                      />
                      <span className="text-xs text-muted-foreground">{d.condition}</span>
                      <span className="font-mono text-sm">
                        <span className="font-semibold">{Math.round(d.temp_max_c)}°</span>{' '}
                        <span className="text-muted-foreground">{Math.round(d.temp_min_c)}°</span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <Droplets className="size-3" aria-hidden="true" />
                        {d.precipitation_mm} mm
                      </span>
                    </li>
                  )
                })}
              </ul>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="5-day forecast trend"
              description="Daily temperature bounds & precipitation from weather API"
              action={
                <div className="flex rounded-xl bg-muted p-1" role="tablist" aria-label="Chart type">
                  {(['temperature', 'rain'] as const).map((k) => (
                    <button
                      key={k}
                      type="button"
                      role="tab"
                      aria-selected={chart === k}
                      onClick={() => setChart(k)}
                      className={cn(
                        'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                        chart === k ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground',
                      )}
                    >
                      {k === 'rain' ? 'Precipitation' : 'Temperature'}
                    </button>
                  ))}
                </div>
              }
            />
            <CardBody className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                {chart === 'temperature' ? (
                  <AreaChart data={chartData} margin={{ left: -20, right: 8, top: 8 }}>
                    <defs>
                      <linearGradient id="temp-max-fill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--chart-3)" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="var(--chart-3)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
                    <XAxis
                      dataKey="date"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      unit="°"
                      tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
                    />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Area
                      type="monotone"
                      dataKey="maxTemp"
                      name="Max (°C)"
                      stroke="var(--chart-3)"
                      strokeWidth={2.5}
                      fill="url(#temp-max-fill)"
                    />
                    <Area
                      type="monotone"
                      dataKey="minTemp"
                      name="Min (°C)"
                      stroke="var(--chart-1)"
                      strokeWidth={2}
                      fill="transparent"
                    />
                  </AreaChart>
                ) : (
                  <BarChart data={chartData} margin={{ left: -20, right: 8, top: 8 }}>
                    <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
                    <XAxis
                      dataKey="date"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      unit="mm"
                      tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
                    />
                    <Tooltip cursor={{ fill: 'var(--muted)' }} contentStyle={tooltipStyle} />
                    <Bar
                      dataKey="precipitation"
                      name="Precipitation (mm)"
                      fill="var(--chart-1)"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </CardBody>
          </Card>
        </>
      ) : null}
    </>
  )
}

function Suitability({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div
      className={cn(
        'flex items-center justify-between rounded-lg px-3 py-2',
        ok ? 'bg-secondary text-secondary-foreground' : 'bg-warning/20 text-warning-foreground',
      )}
    >
      <span className="font-medium">{label}</span>
      <span className="text-xs font-semibold">{ok ? 'Good' : 'Caution'}</span>
    </div>
  )
}
