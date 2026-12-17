'use client'

import { useMemo, useState } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ArrowDownRight, ArrowUpDown, ArrowUpRight, LineChart, Search } from 'lucide-react'
import type { MarketPrice } from '@/lib/types'
import { useMarketPrices, usePriceHistory } from '@/hooks/use-farm-data'
import { Card, CardBody, CardHeader } from '@/components/agri/card'
import { Badge } from '@/components/agri/badge'
import { Skeleton, formatINR } from '@/components/agri/misc'
import { cn } from '@/lib/utils'

const categories = ['All', 'Cereals', 'Pulses', 'Vegetables', 'Oilseeds', 'Cash Crops'] as const
type SortKey = 'crop' | 'price' | 'change'

function pctChange(p: MarketPrice) {
  return ((p.price - p.previousPrice) / p.previousPrice) * 100
}

export function MarketView() {
  const { data: prices } = useMarketPrices()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<(typeof categories)[number]>('All')
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'change', dir: -1 })
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const rows = useMemo(() => {
    if (!prices) return []
    const q = query.trim().toLowerCase()
    return prices
      .filter((p) => category === 'All' || p.category === category)
      .filter((p) => !q || `${p.crop} ${p.variety} ${p.market}`.toLowerCase().includes(q))
      .sort((a, b) => {
        const va = sort.key === 'crop' ? a.crop : sort.key === 'price' ? a.price : pctChange(a)
        const vb = sort.key === 'crop' ? b.crop : sort.key === 'price' ? b.price : pctChange(b)
        return (va < vb ? -1 : va > vb ? 1 : 0) * sort.dir
      })
  }, [prices, query, category, sort])

  if (!prices) {
    return (
      <div className="flex flex-col gap-6" aria-busy="true">
        <div className="grid gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
        </div>
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    )
  }

  const selected = prices.find((p) => p.id === (selectedId ?? prices[0].id)) ?? prices[0]
  const gainers = [...prices].sort((a, b) => pctChange(b) - pctChange(a))
  const avgChange = prices.reduce((s, p) => s + pctChange(p), 0) / prices.length

  const toggleSort = (key: SortKey) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: key === 'crop' ? 1 : -1 }))

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard label="Top gainer" crop={gainers[0]} />
        <SummaryCard label="Top loser" crop={gainers[gainers.length - 1]} />
        <Card className="flex flex-col gap-1 p-5">
          <span className="text-sm text-muted-foreground">Market sentiment</span>
          <span className={cn('font-mono text-2xl font-semibold', avgChange >= 0 ? 'text-primary' : 'text-destructive')}>
            {avgChange >= 0 ? '+' : ''}
            {avgChange.toFixed(2)}%
          </span>
          <span className="text-xs text-muted-foreground">Average change across {prices.length} commodities</span>
        </Card>
      </div>

      <PriceHistoryCard crop={selected} />

      <Card>
        <CardHeader
          title="Today's mandi prices"
          description="Modal price per unit · Source: APMC markets"
          action={
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <label htmlFor="market-search" className="sr-only">Search crops or markets</label>
              <input
                id="market-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search crop or market"
                className="h-9 w-48 rounded-xl border border-input bg-card pr-3 pl-9 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-60"
              />
            </div>
          }
        />
        <CardBody className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={category === c}
                onClick={() => setCategory(c)}
                className={cn(
                  'rounded-full px-3 py-1.5 text-xs font-semibold transition-colors',
                  category === c ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-secondary hover:text-secondary-foreground',
                )}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted-foreground">
                  <SortHeader label="Commodity" active={sort.key === 'crop'} onClick={() => toggleSort('crop')} />
                  <th scope="col" className="pb-3 font-medium">Market</th>
                  <SortHeader label="Price" active={sort.key === 'price'} onClick={() => toggleSort('price')} align="right" />
                  <SortHeader label="Change" active={sort.key === 'change'} onClick={() => toggleSort('change')} align="right" />
                  <th scope="col" className="pb-3 text-right font-medium">Min – Max</th>
                  <th scope="col" className="pb-3 text-right font-medium">Arrivals</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => {
                  const ch = pctChange(p)
                  const up = ch >= 0
                  const isSelected = p.id === selected.id
                  return (
                    <tr
                      key={p.id}
                      onClick={() => setSelectedId(p.id)}
                      className={cn('cursor-pointer border-b border-border transition-colors last:border-0 hover:bg-muted/60', isSelected && 'bg-secondary/60')}
                    >
                      <td className="py-3 pl-1">
                        <button type="button" onClick={() => setSelectedId(p.id)} className="flex flex-col text-left" aria-label={`Show price history for ${p.crop}`}>
                          <span className="font-semibold">{p.crop}</span>
                          <span className="text-xs text-muted-foreground">{p.variety}</span>
                        </button>
                      </td>
                      <td className="py-3">
                        <div className="flex flex-col gap-1">
                          <span>{p.market}</span>
                          <Badge tone="neutral" className="w-fit">{p.category}</Badge>
                        </div>
                      </td>
                      <td className="py-3 text-right font-mono font-semibold">
                        {formatINR(p.price)}
                        <span className="text-xs font-normal text-muted-foreground">/{p.unit}</span>
                      </td>
                      <td className="py-3 text-right">
                        <span className={cn('inline-flex items-center gap-0.5 font-mono text-xs font-semibold', up ? 'text-primary' : 'text-destructive')}>
                          {up ? <ArrowUpRight className="size-3.5" aria-hidden="true" /> : <ArrowDownRight className="size-3.5" aria-hidden="true" />}
                          {up ? '+' : ''}
                          {ch.toFixed(1)}%
                        </span>
                      </td>
                      <td className="py-3 text-right font-mono text-xs text-muted-foreground">
                        {formatINR(p.minPrice)} – {formatINR(p.maxPrice)}
                      </td>
                      <td className="py-3 pr-1 text-right font-mono text-xs">{p.arrivalsTonnes.toLocaleString('en-IN')} t</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            {rows.length === 0 ? <p className="py-10 text-center text-sm text-muted-foreground">No commodities match your search.</p> : null}
          </div>
        </CardBody>
      </Card>
    </>
  )
}

function SortHeader({ label, active, onClick, align = 'left' }: { label: string; active: boolean; onClick: () => void; align?: 'left' | 'right' }) {
  return (
    <th scope="col" className={cn('pb-3 font-medium', align === 'right' && 'text-right')} aria-sort={active ? 'other' : 'none'}>
      <button type="button" onClick={onClick} className={cn('inline-flex items-center gap-1 hover:text-foreground', active && 'text-foreground')}>
        {label}
        <ArrowUpDown className="size-3" aria-hidden="true" />
      </button>
    </th>
  )
}

function SummaryCard({ label, crop }: { label: string; crop: MarketPrice }) {
  const ch = pctChange(crop)
  const up = ch >= 0
  return (
    <Card className="flex flex-col gap-1 p-5">
      <span className="text-sm text-muted-foreground">{label}</span>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xl font-bold">{crop.crop}</span>
        <span className={cn('font-mono text-sm font-semibold', up ? 'text-primary' : 'text-destructive')}>
          {up ? '+' : ''}
          {ch.toFixed(1)}%
        </span>
      </div>
      <span className="text-xs text-muted-foreground">
        {formatINR(crop.price)}/{crop.unit} · {crop.market}
      </span>
    </Card>
  )
}

function PriceHistoryCard({ crop }: { crop: MarketPrice }) {
  const { data } = usePriceHistory(crop.id)
  return (
    <Card>
      <CardHeader
        title={`${crop.crop} price trend`}
        description={`${crop.variety} · ${crop.market} · last 30 days`}
        icon={<LineChart className="size-5" aria-hidden="true" />}
        action={<span className="font-mono text-lg font-semibold">{formatINR(crop.price)}</span>}
      />
      <CardBody className="h-64">
        {data ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
              <defs>
                <linearGradient id="price-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
              <XAxis dataKey="date" tickLine={false} axisLine={false} minTickGap={24} tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={56}
                domain={['dataMin - 50', 'dataMax + 50']}
                tickFormatter={(v: number) => `₹${Math.round(v)}`}
                tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
              />
              <Tooltip
                formatter={(v) => [formatINR(Number(v)), 'Price']}
                contentStyle={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 12, fontSize: 12 }}
              />
              <Area type="monotone" dataKey="price" stroke="var(--chart-1)" strokeWidth={2.5} fill="url(#price-fill)" />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <Skeleton className="size-full rounded-xl" />
        )}
      </CardBody>
    </Card>
  )
}
