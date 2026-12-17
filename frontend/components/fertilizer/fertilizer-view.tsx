'use client'

import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { CalendarClock, FlaskConical, Leaf, Lightbulb, Loader2, Package, Sparkles } from 'lucide-react'
import type { FertilizerInput, FertilizerRecommendationResult, SoilType } from '@/lib/types'
import { recommendFertilizer } from '@/lib/api/services'
import { fertilizerCrops } from '@/lib/mock/handlers'
import { Card, CardBody, CardHeader } from '@/components/agri/card'
import { Badge } from '@/components/agri/badge'
import { NumberField, SelectField, SliderField } from '@/components/agri/form-fields'
import { formatINR } from '@/components/agri/misc'
import { soilTypes } from '@/components/crop/crop-recommendation-view'

const defaults: FertilizerInput = {
  crop: 'Wheat',
  soilType: 'Black',
  nitrogen: 62,
  phosphorus: 28,
  potassium: 35,
  moisture: 42,
  areaAcres: 4.5,
}

const nutrientNames = { N: 'Nitrogen', P: 'Phosphorus', K: 'Potassium' }

export function FertilizerView() {
  const [input, setInput] = useState(defaults)
  const [result, setResult] = useState<FertilizerRecommendationResult | null>(null)
  const [loading, setLoading] = useState(false)

  const set = <K extends keyof FertilizerInput>(key: K) => (value: FertilizerInput[K]) =>
    setInput((prev) => ({ ...prev, [key]: value }))

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      setResult(await recommendFertilizer(input))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,400px)_1fr]">
      <Card>
        <CardHeader title="Crop & soil details" description="Values from soil test (kg/ha)" icon={<FlaskConical className="size-5" aria-hidden="true" />} />
        <CardBody>
          <form onSubmit={onSubmit} className="flex flex-col gap-5">
            <div className="grid grid-cols-2 gap-4">
              <SelectField label="Crop" value={input.crop} onChange={set('crop')} options={fertilizerCrops} />
              <SelectField label="Soil type" value={input.soilType} onChange={(v) => set('soilType')(v as SoilType)} options={soilTypes} />
            </div>
            <SliderField label="Nitrogen (N)" value={input.nitrogen} onChange={set('nitrogen')} min={0} max={250} unit="kg/ha" />
            <SliderField label="Phosphorus (P)" value={input.phosphorus} onChange={set('phosphorus')} min={0} max={150} unit="kg/ha" />
            <SliderField label="Potassium (K)" value={input.potassium} onChange={set('potassium')} min={0} max={150} unit="kg/ha" />
            <SliderField label="Soil moisture" value={input.moisture} onChange={set('moisture')} min={0} max={100} unit="%" />
            <NumberField label="Field area" value={input.areaAcres} onChange={set('areaAcres')} min={0.1} step={0.1} unit="acres" />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 disabled:opacity-70"
            >
              {loading ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Sparkles className="size-4" aria-hidden="true" />}
              {loading ? 'Calculating dosage…' : 'Get fertilizer plan'}
            </button>
          </form>
        </CardBody>
      </Card>

      <div aria-live="polite" className="flex flex-col gap-6">
        {result ? (
          <FertilizerResults result={result} crop={input.crop} area={input.areaAcres} />
        ) : (
          <Card className="flex min-h-96 flex-col items-center justify-center gap-3 p-10 text-center">
            {loading ? (
              <Loader2 className="size-8 animate-spin text-primary" aria-hidden="true" />
            ) : (
              <span className="flex size-14 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground">
                <FlaskConical className="size-7" aria-hidden="true" />
              </span>
            )}
            <p className="font-semibold">{loading ? 'Calculating nutrient gap…' : 'Your fertilizer plan will appear here'}</p>
            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
              We compare your soil test with the crop&apos;s nutrient needs and suggest exact quantities, timing and cost.
            </p>
          </Card>
        )}
      </div>
    </div>
  )
}

function FertilizerResults({ result, crop, area }: { result: FertilizerRecommendationResult; crop: string; area: number }) {
  const chartData = result.nutrientGap.map((g) => ({ name: nutrientNames[g.nutrient], Current: g.current, Target: g.target }))
  return (
    <>
      <Card>
        <CardBody className="flex flex-col gap-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <span className="flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                <Package className="size-7" aria-hidden="true" />
              </span>
              <div className="flex flex-col gap-0.5">
                <p className="text-sm text-muted-foreground">Primary recommendation for {crop}</p>
                <p className="text-2xl font-bold tracking-tight">{result.primary.name}</p>
              </div>
            </div>
            <div className="flex flex-col items-end">
              <p className="text-xs text-muted-foreground">Estimated cost · {area} acres</p>
              <p className="font-mono text-2xl font-semibold text-primary">{formatINR(result.estimatedCost)}</p>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="NPK grade" value={result.primary.npk} />
            <Stat label="Quantity" value={`${result.primary.quantityKg} kg`} />
            <Stat label="Method" value={result.primary.method} />
          </div>
          <p className="flex items-center gap-2 rounded-xl bg-secondary p-3 text-sm text-secondary-foreground">
            <CalendarClock className="size-4 shrink-0" aria-hidden="true" />
            {result.primary.timing}
          </p>
        </CardBody>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Nutrient gap" description="Soil vs. crop requirement (kg/ha)" />
          <CardBody className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ left: -20, right: 4 }} barGap={4}>
                <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
                <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} />
                <Tooltip cursor={{ fill: 'var(--muted)' }} contentStyle={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 12, fontSize: 12 }} />
                <Bar dataKey="Current" fill="var(--chart-5)" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Target" fill="var(--chart-1)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Supplementary inputs" description="Apply alongside the primary fertilizer" />
          <CardBody>
            {result.supplementary.length === 0 ? (
              <p className="text-sm text-muted-foreground">No supplementary fertilizer needed.</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {result.supplementary.map((s) => (
                  <li key={s.name} className="flex flex-col gap-1 rounded-xl border border-border p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">{s.name}</span>
                      <span className="font-mono text-sm font-semibold">{s.quantityKg} kg</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="neutral">{s.npk}</Badge>
                      <span className="text-xs text-muted-foreground">{s.timing}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ListCard title="Organic alternatives" icon={<Leaf className="size-5" aria-hidden="true" />} items={result.organicAlternatives} />
        <ListCard title="Application tips" icon={<Lightbulb className="size-5" aria-hidden="true" />} items={result.tips} />
      </div>
    </>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl bg-muted p-3">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  )
}

function ListCard({ title, icon, items }: { title: string; icon: React.ReactNode; items: string[] }) {
  return (
    <Card>
      <CardHeader title={title} icon={icon} />
      <CardBody>
        <ul className="flex flex-col gap-2.5">
          {items.map((t) => (
            <li key={t} className="flex gap-2 text-sm leading-relaxed text-muted-foreground">
              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
              {t}
            </li>
          ))}
        </ul>
      </CardBody>
    </Card>
  )
}
