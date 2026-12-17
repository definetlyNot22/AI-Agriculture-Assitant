'use client'

import Link from 'next/link'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { BarChart3, ScanLine, Sprout } from 'lucide-react'
import type { CropDistributionItem, DiseaseDistributionItem } from '@/lib/types'
import { Card, CardBody, CardHeader } from '@/components/agri/card'

interface AnalyticsChartsProps {
  cropBreakdown: CropDistributionItem[]
  diseaseBreakdown: DiseaseDistributionItem[]
}

export function YieldChart({ cropBreakdown, diseaseBreakdown }: AnalyticsChartsProps) {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <Card className="flex flex-col">
        <CardHeader
          title="Crop recommendations"
          description="Frequency by predicted crop"
          icon={<Sprout className="size-5" aria-hidden="true" />}
        />
        <CardBody className="flex-1 pt-4">
          {cropBreakdown.length === 0 ? (
            <EmptyChartState
              message="No crop recommendations recorded yet."
              href="/crop-recommendation"
              cta="Run soil check"
            />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={cropBreakdown} margin={{ left: -20, right: 8, top: 8 }}>
                  <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
                  <XAxis
                    dataKey="crop"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
                  />
                  <Tooltip
                    cursor={{ fill: 'var(--muted)' }}
                    contentStyle={{
                      background: 'var(--popover)',
                      color: 'var(--popover-foreground)',
                      border: '1px solid var(--border)',
                      borderRadius: 12,
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="count" name="Runs" fill="var(--chart-1)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardBody>
      </Card>

      <Card className="flex flex-col">
        <CardHeader
          title="Disease scan breakdown"
          description="Conditions detected across your leaf scans"
          icon={<BarChart3 className="size-5" aria-hidden="true" />}
        />
        <CardBody className="flex-1 pt-4">
          {diseaseBreakdown.length === 0 ? (
            <EmptyChartState
              message="No leaf disease scans recorded yet."
              href="/disease-detection"
              cta="Scan a leaf"
              icon="scan"
            />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={diseaseBreakdown}
                  layout="vertical"
                  margin={{ left: 8, right: 16, top: 8 }}
                >
                  <CartesianGrid horizontal={false} stroke="var(--border)" strokeDasharray="4 4" />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
                  />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={120}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                  />
                  <Tooltip
                    cursor={{ fill: 'var(--muted)' }}
                    contentStyle={{
                      background: 'var(--popover)',
                      color: 'var(--popover-foreground)',
                      border: '1px solid var(--border)',
                      borderRadius: 12,
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="count" name="Scans" fill="var(--chart-3)" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  )
}

function EmptyChartState({
  message,
  href,
  cta,
  icon = 'sprout',
}: {
  message: string
  href: string
  cta: string
  icon?: 'sprout' | 'scan'
}) {
  const Icon = icon === 'scan' ? ScanLine : Sprout
  return (
    <div className="flex h-64 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-muted/40 p-6 text-center">
      <Icon className="size-6 text-muted-foreground" aria-hidden="true" />
      <p className="text-sm text-muted-foreground">{message}</p>
      <Link
        href={href}
        className="inline-flex h-9 items-center rounded-lg bg-secondary px-3 text-xs font-semibold text-secondary-foreground transition-colors hover:bg-secondary/80"
      >
        {cta}
      </Link>
    </div>
  )
}
