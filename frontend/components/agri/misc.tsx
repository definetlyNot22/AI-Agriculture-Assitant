import { Cloud, CloudLightning, CloudRain, CloudSun, Sun, type LucideProps } from 'lucide-react'
import type { WeatherCondition } from '@/lib/types'
import { cn } from '@/lib/utils'

const weatherIcons = {
  sunny: Sun,
  'partly-cloudy': CloudSun,
  cloudy: Cloud,
  rain: CloudRain,
  storm: CloudLightning,
} satisfies Record<WeatherCondition, React.ComponentType<LucideProps>>

export const weatherLabels: Record<WeatherCondition, string> = {
  sunny: 'Sunny',
  'partly-cloudy': 'Partly cloudy',
  cloudy: 'Cloudy',
  rain: 'Rain',
  storm: 'Thunderstorm',
}

export function mapConditionText(conditionText?: string | null): WeatherCondition {
  const lower = (conditionText ?? '').toLowerCase()
  if (lower.includes('thunder') || lower.includes('storm') || lower.includes('hail')) return 'storm'
  if (lower.includes('rain') || lower.includes('drizzle') || lower.includes('shower')) return 'rain'
  if (lower.includes('overcast') || lower.includes('fog') || lower.includes('cloud')) {
    return lower.includes('partly') || lower.includes('mainly') ? 'partly-cloudy' : 'cloudy'
  }
  if (lower.includes('clear') || lower.includes('sun')) return 'sunny'
  return 'partly-cloudy'
}

export function WeatherIcon({ condition, ...props }: { condition: WeatherCondition } & LucideProps) {
  const Icon = weatherIcons[condition]
  return <Icon aria-label={weatherLabels[condition]} {...props} />
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-xl bg-muted', className)} aria-hidden="true" />
}

export function ProgressBar({
  value,
  className,
  tone = 'green',
  label,
}: {
  value: number
  className?: string
  tone?: 'green' | 'amber' | 'red'
  label?: string
}) {
  const color = tone === 'green' ? 'bg-primary' : tone === 'amber' ? 'bg-warning' : 'bg-destructive'
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={cn('h-2 w-full overflow-hidden rounded-full bg-muted', className)}
    >
      <div className={cn('h-full rounded-full transition-all duration-700', color)} style={{ width: `${Math.min(100, value)}%` }} />
    </div>
  )
}

export function healthTone(value: number): 'green' | 'amber' | 'red' {
  if (value >= 85) return 'green'
  if (value >= 70) return 'amber'
  return 'red'
}

export function formatINR(value: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value)
}
