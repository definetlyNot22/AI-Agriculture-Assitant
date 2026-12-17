import Link from 'next/link'
import { ArrowDownRight, ArrowRight, ArrowUpRight, TrendingUp } from 'lucide-react'
import type { MarketPrice } from '@/lib/types'
import { Card, CardBody, CardHeader } from '@/components/agri/card'
import { formatINR } from '@/components/agri/misc'
import { cn } from '@/lib/utils'

export function MarketSnapshot({ prices }: { prices: MarketPrice[] }) {
  return (
    <Card>
      <CardHeader
        title="Mandi prices"
        description="Your crops, today"
        icon={<TrendingUp className="size-5" aria-hidden="true" />}
        action={
          <Link href="/market-prices" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
            View all
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        }
      />
      <CardBody>
        <ul className="flex flex-col divide-y divide-border">
          {prices.map((p) => {
            const change = ((p.price - p.previousPrice) / p.previousPrice) * 100
            const up = change >= 0
            return (
              <li key={p.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="flex flex-col">
                  <span className="text-sm font-semibold">{p.crop}</span>
                  <span className="text-xs text-muted-foreground">{p.market}</span>
                </div>
                <div className="flex flex-col items-end">
                  <span className="font-mono text-sm font-semibold">
                    {formatINR(p.price)}
                    <span className="text-xs font-normal text-muted-foreground">/{p.unit}</span>
                  </span>
                  <span className={cn('inline-flex items-center gap-0.5 text-xs font-semibold', up ? 'text-primary' : 'text-destructive')}>
                    {up ? <ArrowUpRight className="size-3.5" aria-hidden="true" /> : <ArrowDownRight className="size-3.5" aria-hidden="true" />}
                    {up ? '+' : ''}
                    {change.toFixed(1)}%
                  </span>
                </div>
              </li>
            )
          })}
        </ul>
      </CardBody>
    </Card>
  )
}
