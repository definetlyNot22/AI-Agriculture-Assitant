import { Activity, Bot, Lightbulb, ScanLine, Sprout } from 'lucide-react'
import type { ActivityItem } from '@/lib/types'
import { Card, CardBody, CardHeader } from '@/components/agri/card'
import { Badge } from '@/components/agri/badge'

interface AlertsPanelProps {
  insights: string[]
  activities: ActivityItem[]
}

function activityIcon(type: string) {
  if (type === 'disease_scan') return ScanLine
  if (type === 'crop_recommendation') return Sprout
  if (type === 'chat_query') return Bot
  return Activity
}

function activityLabel(type: string) {
  if (type === 'disease_scan') return 'Scan'
  if (type === 'crop_recommendation') return 'Crop'
  if (type === 'chat_query') return 'Chat'
  return 'Activity'
}

export function AlertsPanel({ insights, activities }: AlertsPanelProps) {
  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader
          title="Farm insights"
          description="Generated from your real database records"
          icon={<Lightbulb className="size-5" aria-hidden="true" />}
        />
        <CardBody>
          {insights.length === 0 ? (
            <p className="rounded-xl bg-muted/60 p-4 text-sm text-muted-foreground">
              No insights yet. Start by scanning a leaf or running a crop recommendation.
            </p>
          ) : (
            <ul className="flex flex-col gap-2.5">
              {insights.map((insight, index) => (
                <li
                  key={`${index}-${insight.slice(0, 20)}`}
                  className="flex gap-2.5 rounded-xl border border-border bg-muted/30 p-3 text-sm leading-relaxed text-foreground"
                >
                  <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                  <span>{insight}</span>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Recent activity"
          description={`${activities.length} recent record${activities.length === 1 ? '' : 's'}`}
          icon={<Activity className="size-5" aria-hidden="true" />}
        />
        <CardBody>
          {activities.length === 0 ? (
            <p className="rounded-xl bg-muted/60 p-6 text-center text-sm text-muted-foreground">
              No recent activity yet. Your scans, soil checks, and AI chat queries will appear here.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {activities.map((item) => {
                const Icon = activityIcon(item.activity_type)
                return (
                  <li
                    key={`${item.activity_type}-${item.id}`}
                    className="flex gap-3 rounded-xl border border-border p-3 transition-colors hover:bg-muted/40"
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold">{item.title}</p>
                        <Badge tone="neutral">{activityLabel(item.activity_type)}</Badge>
                      </div>
                      <p className="text-xs leading-relaxed text-muted-foreground">{item.summary}</p>
                      <p className="font-mono text-[11px] text-muted-foreground">
                        {new Date(item.timestamp).toLocaleString()}
                      </p>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </CardBody>
      </Card>
    </div>
  )
}
