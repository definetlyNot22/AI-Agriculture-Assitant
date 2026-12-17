import { HeartPulse, IndianRupee, LandPlot, TrendingDown, TrendingUp, Wheat } from 'lucide-react'
import type { OverviewStat } from '@/lib/types'
import { Card } from '@/components/agri/card'
import { cn } from '@/lib/utils'

const icons: Record<string, React.ComponentType<{ className?: string }>> = {
  area: LandPlot,
  yield: Wheat,
  health: HeartPulse,
  revenue: IndianRupee,
}

export function StatCards({ stats }: { stats: OverviewStat[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat) => {
        const Icon = icons[stat.id] ?? Wheat
        const positive = stat.change >= 0
        return (
          <Card key={stat.id} className="flex flex-col gap-4 p-5 transition-shadow hover:shadow-md">
            <div className="flex items-center justify-between">
              <span className="flex size-10 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold',
                  positive ? 'bg-secondary text-secondary-foreground' : 'bg-destructive/10 text-destructive',
                )}
              >
                {positive ? <TrendingUp className="size-3.5" aria-hidden="true" /> : <TrendingDown className="size-3.5" aria-hidden="true" />}
                <span className="sr-only">{positive ? 'Up' : 'Down'}</span>
                {Math.abs(stat.change)}%
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <p className="text-sm text-muted-foreground">{stat.label}</p>
              <p className="text-2xl font-bold tracking-tight">{stat.value}</p>
              <p className="text-xs text-muted-foreground">{stat.hint}</p>
            </div>
          </Card>
        )
      })}
    </div>
  )
}
