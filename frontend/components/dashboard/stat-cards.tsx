import { Bot, LandPlot, ScanLine, Sprout } from 'lucide-react'
import type { DashboardResponse, UserProfile } from '@/lib/types'
import { Card } from '@/components/agri/card'

interface StatCardsProps {
  dashboard: DashboardResponse
  user: UserProfile
}

export function StatCards({ dashboard, user }: StatCardsProps) {
  const items = [
    {
      id: 'scans',
      label: 'Leaf disease scans',
      value: String(dashboard.total_disease_scans),
      badge: `${dashboard.healthy_scans} healthy`,
      hint: `${dashboard.diseased_or_uncertain_scans} flagged or uncertain`,
      icon: ScanLine,
    },
    {
      id: 'crops',
      label: 'Crop recommendations',
      value: String(dashboard.total_crop_recommendations),
      badge: 'Random Forest',
      hint: 'Saved soil & climate evaluations',
      icon: Sprout,
    },
    {
      id: 'chats',
      label: 'AI assistant queries',
      value: String(dashboard.total_chat_queries),
      badge: 'RAG + LLM',
      hint: 'Saved agronomy conversations',
      icon: Bot,
    },
    {
      id: 'area',
      label: 'Registered farm area',
      value:
        user.farm_size_acres !== null && user.farm_size_acres !== undefined
          ? `${user.farm_size_acres} ac`
          : 'Not set',
      badge: user.location || 'No location',
      hint: user.primary_crops ? `Crops: ${user.primary_crops}` : 'Update crops in Profile & Settings',
      icon: LandPlot,
    },
  ]

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((stat) => {
        const Icon = stat.icon
        return (
          <Card key={stat.id} className="flex flex-col gap-4 p-5 transition-shadow hover:shadow-md">
            <div className="flex items-center justify-between gap-2">
              <span className="flex size-10 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span className="max-w-32 truncate rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                {stat.badge}
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <p className="text-sm text-muted-foreground">{stat.label}</p>
              <p className="text-2xl font-bold tracking-tight">{stat.value}</p>
              <p className="truncate text-xs text-muted-foreground" title={stat.hint}>
                {stat.hint}
              </p>
            </div>
          </Card>
        )
      })}
    </div>
  )
}
