'use client'

import { useState } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { BarChart3 } from 'lucide-react'
import type { YieldPoint } from '@/lib/types'
import { Card, CardBody, CardHeader } from '@/components/agri/card'
import { cn } from '@/lib/utils'

const series = [
  { key: 'wheat', label: 'Wheat', color: 'var(--chart-1)' },
  { key: 'rice', label: 'Rice', color: 'var(--chart-3)' },
  { key: 'maize', label: 'Maize', color: 'var(--chart-2)' },
] as const

type SeriesKey = (typeof series)[number]['key']

export function YieldChart({ data }: { data: YieldPoint[] }) {
  const [visible, setVisible] = useState<Record<SeriesKey, boolean>>({ wheat: true, rice: true, maize: true })

  return (
    <Card className="flex flex-col">
      <CardHeader
        title="Yield trend"
        description="Tonnes per acre, last 6 months"
        icon={<BarChart3 className="size-5" aria-hidden="true" />}
        action={
          <div className="flex flex-wrap justify-end gap-1.5" role="group" aria-label="Toggle crops">
            {series.map((s) => (
              <button
                key={s.key}
                type="button"
                aria-pressed={visible[s.key]}
                onClick={() => setVisible((v) => ({ ...v, [s.key]: !v[s.key] }))}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
                  visible[s.key] ? 'border-border bg-card text-foreground' : 'border-transparent bg-muted text-muted-foreground',
                )}
              >
                <span className="size-2 rounded-full" style={{ background: visible[s.key] ? s.color : 'var(--muted-foreground)' }} aria-hidden="true" />
                {s.label}
              </button>
            ))}
          </div>
        }
      />
      <CardBody className="h-72 pt-4">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ left: -20, right: 8, top: 8 }}>
            <defs>
              {series.map((s) => (
                <linearGradient key={s.key} id={`fill-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={s.color} stopOpacity={0.25} />
                  <stop offset="100%" stopColor={s.color} stopOpacity={0} />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
            <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} />
            <YAxis tickLine={false} axisLine={false} tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} />
            <Tooltip
              contentStyle={{
                background: 'var(--card)',
                border: '1px solid var(--border)',
                borderRadius: 12,
                fontSize: 12,
              }}
            />
            {series.map((s) =>
              visible[s.key] ? (
                <Area
                  key={s.key}
                  type="monotone"
                  dataKey={s.key}
                  name={s.label}
                  stroke={s.color}
                  strokeWidth={2.5}
                  fill={`url(#fill-${s.key})`}
                />
              ) : null,
            )}
          </AreaChart>
        </ResponsiveContainer>
      </CardBody>
    </Card>
  )
}
