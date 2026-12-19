'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Clock, CloudOff, Droplets, MapPin, ScanLine, Settings, Sprout, Wind } from 'lucide-react'
import type { UserProfile, WeatherResponse } from '@/lib/types'
import { formatWeatherTimestamp, useCooldownCountdown } from '@/hooks/use-cooldown-countdown'
import { WeatherIcon, mapConditionText } from '@/components/agri/misc'

interface WelcomeHeroProps {
  user: UserProfile
  weather?: WeatherResponse
  weatherLoading?: boolean
  weatherError?: unknown
}

function getGreeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export function WelcomeHero({ user, weather, weatherLoading, weatherError }: WelcomeHeroProps) {
  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  const firstName = user.full_name.trim().split(/\s+/)[0] || user.full_name
  const { isCoolingDown, cooldownExpired, formattedCountdown } = useCooldownCountdown(
    weather?.cooldown_active,
    weather?.cooldown_until,
    weather?.retry_after_seconds,
  )
  const lastUpdatedLabel = formatWeatherTimestamp(
    weather?.last_successful_at || weather?.fetched_at,
  )

  return (
    <section className="relative isolate overflow-hidden rounded-3xl bg-emerald-950 text-white">
      <Image
        src="/images/field.png"
        alt=""
        fill
        priority
        sizes="(min-width: 1024px) 1100px, 100vw"
        className="-z-10 object-cover opacity-55"
      />
      <div
        className="absolute inset-0 -z-10 bg-gradient-to-r from-emerald-950 via-emerald-900/85 to-emerald-950/45"
        aria-hidden="true"
      />

      <div className="grid gap-8 p-6 md:p-8 lg:grid-cols-[1.3fr_1fr] lg:items-end">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-emerald-100/85 sm:text-sm">
            <span>{todayFormatted}</span>
            {user.location ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-xs text-white">
                <MapPin className="size-3.5" aria-hidden="true" />
                {user.location}
              </span>
            ) : null}
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-balance md:text-4xl">
            {getGreeting()}, {firstName}.
          </h1>

          <p className="max-w-lg leading-relaxed text-emerald-50/90 text-pretty">
            {weather?.available && weather.advisories.length > 0
              ? weather.advisories[0]
              : user.location
                ? `Monitoring your farm conditions in ${user.location}. Run a leaf scan or soil check anytime.`
                : 'Set your farm location in Profile to unlock live weather forecasts and tailored field advisories.'}
          </p>

          <div className="flex flex-wrap gap-2 pt-1">
            <Link
              href="/disease-detection"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-emerald-900 transition-colors hover:bg-emerald-50"
            >
              <ScanLine className="size-4" aria-hidden="true" />
              Scan a leaf
            </Link>
            <Link
              href="/crop-recommendation"
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/30 px-4 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              <Sprout className="size-4" aria-hidden="true" />
              Plan next crop
            </Link>
            {!user.location ? (
              <Link
                href="/profile"
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/30 px-4 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              >
                <Settings className="size-4" aria-hidden="true" />
                Set location
              </Link>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col gap-4 rounded-2xl border border-border/50 bg-card/95 p-5 text-card-foreground shadow-lg backdrop-blur">
          {weatherLoading ? (
            <div className="flex flex-col gap-3 py-4">
              <div className="h-4 w-32 animate-pulse rounded bg-muted" />
              <div className="h-10 w-24 animate-pulse rounded bg-muted" />
              <div className="h-16 w-full animate-pulse rounded bg-muted" />
            </div>
          ) : weather?.available ? (
            <>
              <div className="flex items-start justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="text-xs font-medium text-muted-foreground">{weather.location}</p>
                    {weather.is_stale ? (
                      <span className="rounded-full bg-warning/25 px-2 py-0.5 text-[10px] font-semibold text-warning-foreground">
                        Cached (stale)
                      </span>
                    ) : weather.cached ? (
                      <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold text-secondary-foreground">
                        Cached
                      </span>
                    ) : null}
                  </div>
                  <p className="font-mono text-4xl font-semibold tracking-tight">
                    {weather.temperature_c !== null ? `${Math.round(weather.temperature_c)}°C` : '—'}
                  </p>
                  <p className="text-sm text-muted-foreground">{weather.condition_text || 'Live conditions'}</p>
                  {lastUpdatedLabel ? (
                    <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                      <Clock className="size-3" aria-hidden="true" />
                      Updated {lastUpdatedLabel}
                    </p>
                  ) : null}
                </div>
                <WeatherIcon
                  condition={mapConditionText(weather.condition_text)}
                  className="size-12 text-warning"
                  strokeWidth={1.5}
                />
              </div>

              {weather.is_stale && (weather.notice || isCoolingDown) ? (
                <div className="rounded-lg border border-warning/40 bg-warning/15 px-2.5 py-1.5 text-[11px] leading-snug text-warning-foreground">
                  {weather.notice ? <p>{weather.notice}</p> : null}
                  {isCoolingDown ? (
                    <p className="mt-1 font-medium">
                      Retry available in <span className="font-mono">{formattedCountdown}</span>
                    </p>
                  ) : cooldownExpired ? (
                    <p className="mt-1 font-medium">Cooldown ended — open Weather to refresh.</p>
                  ) : null}
                </div>
              ) : null}

              <div className="flex flex-wrap gap-4 text-sm">
                {weather.humidity !== null ? (
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <Droplets className="size-4 text-primary" aria-hidden="true" />
                    {weather.humidity}% humidity
                  </span>
                ) : null}
                {weather.wind_speed_kmh !== null ? (
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <Wind className="size-4 text-primary" aria-hidden="true" />
                    {weather.wind_speed_kmh} km/h
                  </span>
                ) : null}
              </div>

              {weather.forecast.length > 0 ? (
                <ul className="grid grid-cols-5 gap-1 border-t border-border pt-4" aria-label="5-day forecast">
                  {weather.forecast.slice(0, 5).map((d, idx) => {
                    const dayLabel =
                      idx === 0
                        ? 'Today'
                        : new Date(`${d.date}T00:00:00`).toLocaleDateString('en-US', { weekday: 'short' })
                    return (
                      <li key={d.date} className="flex flex-col items-center gap-1.5 text-center">
                        <span className="text-xs font-medium text-muted-foreground">{dayLabel}</span>
                        <WeatherIcon condition={mapConditionText(d.condition)} className="size-5 text-primary" />
                        <span className="font-mono text-xs font-semibold">{Math.round(d.temp_max_c)}°</span>
                      </li>
                    )
                  })}
                </ul>
              ) : null}
            </>
          ) : (
            <div className="flex flex-col gap-3 py-2">
              <div className="flex items-center gap-2.5">
                <span className="flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                  <CloudOff className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold">Live weather unavailable</p>
                  <p className="text-xs text-muted-foreground">
                    {user.location ? `Location: ${user.location}` : 'No farm location configured'}
                    {weather?.provider && weather.provider !== 'none' ? ` · ${weather.provider}` : ''}
                  </p>
                </div>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {weatherError instanceof Error
                  ? weatherError.message
                  : weather?.error_message ||
                    'Add your city or district in Profile to fetch real-time forecasts from the weather service.'}
              </p>
              {lastUpdatedLabel ? (
                <p className="text-[11px] text-muted-foreground">
                  Last successful update: {lastUpdatedLabel}
                </p>
              ) : null}
              {isCoolingDown ? (
                <p className="text-[11px] font-medium text-warning-foreground">
                  Cooldown active · Next check in <span className="font-mono">{formattedCountdown}</span>
                </p>
              ) : null}
              <Link
                href={user.location ? '/weather' : '/profile'}
                className="inline-flex h-9 w-fit items-center rounded-lg bg-secondary px-3 text-xs font-semibold text-secondary-foreground transition-colors hover:bg-secondary/80"
              >
                {user.location ? 'Open weather forecast' : 'Configure location'}
              </Link>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
