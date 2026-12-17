import Image from 'next/image'
import Link from 'next/link'
import { Droplets, ScanLine, Sprout, Wind } from 'lucide-react'
import type { WeatherData } from '@/lib/types'
import { WeatherIcon } from '@/components/agri/misc'

interface WelcomeHeroProps {
  farmerName: string
  weather: WeatherData
}

export function WelcomeHero({ farmerName, weather }: WelcomeHeroProps) {
  const { current, daily } = weather
  return (
    <section className="relative isolate overflow-hidden rounded-3xl bg-primary text-primary-foreground">
      <Image
        src="/images/field.png"
        alt=""
        fill
        priority
        sizes="(min-width: 1024px) 1100px, 100vw"
        className="-z-10 object-cover"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-primary via-primary/85 to-primary/30" aria-hidden="true" />

      <div className="grid gap-8 p-6 md:p-8 lg:grid-cols-[1.3fr_1fr] lg:items-end">
        <div className="flex flex-col gap-4">
          <p className="text-sm font-medium text-primary-foreground/80">Thursday, 17 December 2026</p>
          <h1 className="text-3xl font-bold tracking-tight text-balance md:text-4xl">
            Good morning, {farmerName}.
          </h1>
          <p className="max-w-md leading-relaxed text-primary-foreground/85 text-pretty">
            Your crops are looking healthy. Rain is expected this weekend — plan spraying and fertilizer work before Saturday.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Link
              href="/disease-detection"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-card px-4 text-sm font-semibold text-primary transition-colors hover:bg-card/90"
            >
              <ScanLine className="size-4" aria-hidden="true" />
              Scan a leaf
            </Link>
            <Link
              href="/crop-recommendation"
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-primary-foreground/30 px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-foreground/10"
            >
              <Sprout className="size-4" aria-hidden="true" />
              Plan next crop
            </Link>
          </div>
        </div>

        <div className="flex flex-col gap-4 rounded-2xl bg-card/95 p-5 text-card-foreground shadow-lg backdrop-blur">
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <p className="text-xs font-medium text-muted-foreground">{current.location}</p>
              <p className="font-mono text-4xl font-semibold tracking-tight">{current.temperature}°C</p>
              <p className="text-sm text-muted-foreground">{current.description}</p>
            </div>
            <WeatherIcon condition={current.condition} className="size-12 text-warning" strokeWidth={1.5} />
          </div>
          <div className="flex gap-4 text-sm">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <Droplets className="size-4 text-primary" aria-hidden="true" />
              {current.humidity}% humidity
            </span>
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <Wind className="size-4 text-primary" aria-hidden="true" />
              {current.windSpeed} km/h
            </span>
          </div>
          <ul className="grid grid-cols-5 gap-1 border-t border-border pt-4" aria-label="5-day forecast">
            {daily.slice(0, 5).map((d) => (
              <li key={d.date} className="flex flex-col items-center gap-1.5 text-center">
                <span className="text-xs font-medium text-muted-foreground">{d.day === 'Today' ? 'Now' : d.day}</span>
                <WeatherIcon condition={d.condition} className="size-5 text-primary" />
                <span className="font-mono text-xs font-semibold">{d.high}°</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
