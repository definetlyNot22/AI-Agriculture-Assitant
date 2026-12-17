'use client'

import { useState } from 'react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { CloudRain, Droplets, Gauge, Sprout, Sun, Sunrise, Sunset, Thermometer, Wind } from 'lucide-react'
import { useWeather } from '@/hooks/use-farm-data'
import { Card, CardBody, CardHeader } from '@/components/agri/card'
import { Skeleton, WeatherIcon, weatherLabels } from '@/components/agri/misc'
import { cn } from '@/lib/utils'

const tooltipStyle = { background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 12, fontSize: 12 }

export function WeatherView() {
  const { data } = useWeather()
  const [chart, setChart] = useState<'temperature' | 'rain'>('temperature')

  if (!data) {
    return (
      <div className="grid gap-6 lg:grid-cols-3" aria-busy="true">
        <Skeleton className="h-80 rounded-2xl lg:col-span-2" />
        <Skeleton className="h-80 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl lg:col-span-3" />
      </div>
    )
  }

  const { current, daily, hourly, advisory } = data
  const metrics = [
    { label: 'Feels like', value: `${current.feelsLike}°C`, icon: Thermometer },
    { label: 'Humidity', value: `${current.humidity}%`, icon: Droplets },
    { label: 'Wind', value: `${current.windSpeed} km/h`, icon: Wind },
    { label: 'Rainfall', value: `${current.rainfall} mm`, icon: CloudRain },
    { label: 'UV index', value: `${current.uvIndex}`, icon: Sun },
    { label: 'Pressure', value: `${current.pressure} hPa`, icon: Gauge },
  ]

  return (
    <>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="overflow-hidden lg:col-span-2">
          <div className="flex flex-col gap-6 bg-secondary p-6 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-5">
              <WeatherIcon condition={current.condition} className="size-20 text-warning" strokeWidth={1.25} />
              <div className="flex flex-col">
                <p className="text-sm font-medium text-secondary-foreground/80">{current.location}</p>
                <p className="font-mono text-6xl font-semibold tracking-tighter text-secondary-foreground">{current.temperature}°</p>
                <p className="font-medium text-secondary-foreground">{current.description}</p>
              </div>
            </div>
            <div className="flex gap-6 text-sm text-secondary-foreground">
              <span className="flex items-center gap-2">
                <Sunrise className="size-5" aria-hidden="true" />
                <span className="flex flex-col"><span className="text-xs opacity-75">Sunrise</span>{current.sunrise}</span>
              </span>
              <span className="flex items-center gap-2">
                <Sunset className="size-5" aria-hidden="true" />
                <span className="flex flex-col"><span className="text-xs opacity-75">Sunset</span>{current.sunset}</span>
              </span>
            </div>
          </div>
          <CardBody className="grid grid-cols-2 gap-3 sm:grid-cols-3">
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
          <CardHeader title="Farming advisory" description={`Updated ${current.updatedAt}`} icon={<Sprout className="size-5" aria-hidden="true" />} />
          <CardBody className="flex flex-1 flex-col justify-between gap-4">
            <p className="leading-relaxed text-pretty">{advisory}</p>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <Suitability label="Spraying" ok={current.windSpeed < 15 && current.condition !== 'rain'} />
              <Suitability label="Irrigation" ok={daily.slice(0, 2).every((d) => d.rainChance < 50)} />
              <Suitability label="Harvesting" ok={daily[0].rainChance < 40} />
              <Suitability label="Sowing" ok={current.temperature > 12 && current.temperature < 32} />
            </div>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader title="7-day forecast" />
        <CardBody>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {daily.map((d, i) => (
              <li
                key={d.date}
                className={cn(
                  'flex flex-col items-center gap-2 rounded-2xl border p-4 text-center',
                  i === 0 ? 'border-primary bg-secondary' : 'border-border',
                )}
              >
                <span className="text-sm font-semibold">{d.day}</span>
                <span className="text-xs text-muted-foreground">{d.date}</span>
                <WeatherIcon condition={d.condition} className="size-8 text-primary" strokeWidth={1.5} />
                <span className="sr-only">{weatherLabels[d.condition]}</span>
                <span className="font-mono text-sm">
                  <span className="font-semibold">{d.high}°</span> <span className="text-muted-foreground">{d.low}°</span>
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <Droplets className="size-3" aria-hidden="true" />
                  {d.rainChance}%
                </span>
              </li>
            ))}
          </ul>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Hourly outlook"
          description="Next 24 hours"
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
                    'rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors',
                    chart === k ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground',
                  )}
                >
                  {k === 'rain' ? 'Rain chance' : 'Temperature'}
                </button>
              ))}
            </div>
          }
        />
        <CardBody className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            {chart === 'temperature' ? (
              <AreaChart data={hourly} margin={{ left: -20, right: 8, top: 8 }}>
                <defs>
                  <linearGradient id="temp-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--chart-3)" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="var(--chart-3)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
                <XAxis dataKey="time" tickLine={false} axisLine={false} tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} />
                <YAxis tickLine={false} axisLine={false} unit="°" tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area type="monotone" dataKey="temperature" name="Temp (°C)" stroke="var(--chart-3)" strokeWidth={2.5} fill="url(#temp-fill)" />
              </AreaChart>
            ) : (
              <BarChart data={hourly} margin={{ left: -20, right: 8, top: 8 }}>
                <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
                <XAxis dataKey="time" tickLine={false} axisLine={false} tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} />
                <YAxis tickLine={false} axisLine={false} unit="%" tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} />
                <Tooltip cursor={{ fill: 'var(--muted)' }} contentStyle={tooltipStyle} />
                <Bar dataKey="rainChance" name="Rain chance (%)" fill="var(--chart-1)" radius={[6, 6, 0, 0]} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </CardBody>
      </Card>
    </>
  )
}

function Suitability({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div className={cn('flex items-center justify-between rounded-lg px-3 py-2', ok ? 'bg-secondary text-secondary-foreground' : 'bg-warning/20 text-warning-foreground')}>
      <span className="font-medium">{label}</span>
      <span className="text-xs font-semibold">{ok ? 'Good' : 'Avoid'}</span>
    </div>
  )
}
