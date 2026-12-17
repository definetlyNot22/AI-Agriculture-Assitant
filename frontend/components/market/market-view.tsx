'use client'

import Link from 'next/link'
import { Bot, CloudSun, ServerOff, TrendingUp } from 'lucide-react'
import { Card, CardBody, CardHeader } from '@/components/agri/card'
import { Badge } from '@/components/agri/badge'

export function MarketView() {
  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader
          title="Market prices integration status"
          description="Waiting for backend APMC / mandi price feed"
          icon={<TrendingUp className="size-5" aria-hidden="true" />}
          action={<Badge tone="amber">Backend API Pending</Badge>}
        />
        <CardBody className="flex flex-col items-center gap-5 py-12 text-center">
          <span className="flex size-16 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
            <ServerOff className="size-8" aria-hidden="true" />
          </span>

          <div className="flex max-w-xl flex-col gap-2">
            <h2 className="text-xl font-bold tracking-tight">
              No Market Prices API available on the backend yet
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              The existing FastAPI backend does not currently provide{' '}
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
                GET /api/market-prices
              </code>{' '}
              or{' '}
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
                GET /api/market-prices/{'{id}'}/history
              </code>
              . Hardcoded demo mandi prices have been removed so only real data is shown.
            </p>
          </div>

          <div className="w-full max-w-xl rounded-2xl border border-border bg-muted/40 p-4 text-left text-xs text-muted-foreground">
            <p className="mb-2 font-semibold text-foreground">
              Ready for integration in <code className="font-mono">lib/api/services.ts</code>
            </p>
            <ul className="list-disc space-y-1 pl-4">
              <li>
                Expected response type <code className="font-mono">MarketPrice[]</code>: id, crop,
                variety, market, unit, price, previousPrice, minPrice, maxPrice, arrivalsTonnes,
                category.
              </li>
              <li>
                Expected history type <code className="font-mono">PriceHistoryPoint[]</code>: date,
                price.
              </li>
            </ul>
          </div>

          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <Link
              href="/weather"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <CloudSun className="size-4" aria-hidden="true" />
              Check live weather
            </Link>
            <Link
              href="/assistant"
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold transition-colors hover:bg-muted"
            >
              <Bot className="size-4" aria-hidden="true" />
              Ask AI Assistant
            </Link>
          </div>
        </CardBody>
      </Card>
    </div>
  )
}
