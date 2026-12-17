'use client'

import { useState } from 'react'
import { AlertTriangle, BellRing, Info, ShieldAlert, X } from 'lucide-react'
import type { AlertSeverity, FarmAlert } from '@/lib/types'
import { Card, CardBody, CardHeader } from '@/components/agri/card'
import { Badge } from '@/components/agri/badge'
import { cn } from '@/lib/utils'

const severityStyles: Record<AlertSeverity, { icon: React.ComponentType<{ className?: string }>; iconClass: string; label: string; tone: 'red' | 'amber' | 'green' }> = {
  critical: { icon: ShieldAlert, iconClass: 'bg-destructive/10 text-destructive', label: 'Critical', tone: 'red' },
  warning: { icon: AlertTriangle, iconClass: 'bg-warning/20 text-warning-foreground', label: 'Warning', tone: 'amber' },
  info: { icon: Info, iconClass: 'bg-secondary text-secondary-foreground', label: 'Info', tone: 'green' },
}

export function AlertsPanel({ alerts }: { alerts: FarmAlert[] }) {
  const [dismissed, setDismissed] = useState<string[]>([])
  const visible = alerts.filter((a) => !dismissed.includes(a.id))

  return (
    <Card className="flex flex-col">
      <CardHeader
        title="Farming alerts"
        description={`${visible.length} active notifications`}
        icon={<BellRing className="size-5" aria-hidden="true" />}
      />
      <CardBody>
        {visible.length === 0 ? (
          <p className="rounded-xl bg-muted p-6 text-center text-sm text-muted-foreground">
            {"You're all caught up. No active alerts."}
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {visible.map((alert) => {
              const style = severityStyles[alert.severity]
              const Icon = style.icon
              return (
                <li key={alert.id} className="group flex gap-3 rounded-xl border border-border p-3 transition-colors hover:bg-muted/50">
                  <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-lg', style.iconClass)}>
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold">{alert.title}</p>
                      <Badge tone={style.tone}>{style.label}</Badge>
                    </div>
                    <p className="text-sm leading-relaxed text-muted-foreground">{alert.description}</p>
                    <p className="text-xs text-muted-foreground">{alert.time}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDismissed((d) => [...d, alert.id])}
                    className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground opacity-100 transition-opacity hover:bg-muted md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
                    aria-label={`Dismiss alert: ${alert.title}`}
                  >
                    <X className="size-4" />
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </CardBody>
    </Card>
  )
}
