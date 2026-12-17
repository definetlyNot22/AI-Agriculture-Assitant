'use client'

import { useState } from 'react'
import { Droplets, Loader2, RotateCcw, Sparkles, Sprout, Trophy } from 'lucide-react'
import type { CropRecommendationInput, CropRecommendationResult, SoilType } from '@/lib/types'
import { recommendCrop } from '@/lib/api/services'
import { Card, CardBody, CardHeader } from '@/components/agri/card'
import { Badge } from '@/components/agri/badge'
import { SelectField, SliderField } from '@/components/agri/form-fields'
import { ProgressBar, healthTone } from '@/components/agri/misc'
import { cn } from '@/lib/utils'

export const soilTypes: readonly SoilType[] = ['Alluvial', 'Black', 'Red', 'Laterite', 'Sandy', 'Clay', 'Loamy']

const defaults: CropRecommendationInput = {
  soilType: 'Alluvial',
  nitrogen: 90,
  phosphorus: 42,
  potassium: 43,
  temperature: 22,
  humidity: 65,
  ph: 6.5,
  rainfall: 80,
}

export function CropRecommendationView() {
  const [input, setInput] = useState(defaults)
  const [result, setResult] = useState<CropRecommendationResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const set = <K extends keyof CropRecommendationInput>(key: K) => (value: CropRecommendationInput[K]) =>
    setInput((prev) => ({ ...prev, [key]: value }))

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      setResult(await recommendCrop(input))
    } catch {
      setError('Could not get a recommendation. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,420px)_1fr]">
      <Card>
        <CardHeader title="Field conditions" description="Enter values from your latest soil test" icon={<Sprout className="size-5" aria-hidden="true" />} />
        <CardBody>
          <form onSubmit={onSubmit} className="flex flex-col gap-6">
            <SelectField label="Soil type" value={input.soilType} onChange={(v) => set('soilType')(v as SoilType)} options={soilTypes} />

            <fieldset className="flex flex-col gap-5 rounded-xl border border-border p-4">
              <legend className="px-1 text-xs font-semibold tracking-wider text-muted-foreground uppercase">Soil nutrients (NPK)</legend>
              <SliderField label="Nitrogen (N)" value={input.nitrogen} onChange={set('nitrogen')} min={0} max={200} unit="kg/ha" />
              <SliderField label="Phosphorus (P)" value={input.phosphorus} onChange={set('phosphorus')} min={0} max={150} unit="kg/ha" />
              <SliderField label="Potassium (K)" value={input.potassium} onChange={set('potassium')} min={0} max={210} unit="kg/ha" />
            </fieldset>

            <fieldset className="flex flex-col gap-5 rounded-xl border border-border p-4">
              <legend className="px-1 text-xs font-semibold tracking-wider text-muted-foreground uppercase">Climate & soil</legend>
              <SliderField label="Temperature" value={input.temperature} onChange={set('temperature')} min={0} max={50} step={0.5} unit="°C" />
              <SliderField label="Humidity" value={input.humidity} onChange={set('humidity')} min={0} max={100} unit="%" />
              <SliderField label="Soil pH" value={input.ph} onChange={set('ph')} min={3} max={10} step={0.1} hint="6.0 – 7.5 is ideal for most crops" />
              <SliderField label="Rainfall" value={input.rainfall} onChange={set('rainfall')} min={0} max={300} unit="mm" />
            </fieldset>

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={loading}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 disabled:opacity-70"
              >
                {loading ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Sparkles className="size-4" aria-hidden="true" />}
                {loading ? 'Analyzing soil…' : 'Recommend crops'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setInput(defaults)
                  setResult(null)
                }}
                className="inline-flex size-11 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground transition-colors hover:bg-muted"
                aria-label="Reset form"
              >
                <RotateCcw className="size-4" />
              </button>
            </div>
            {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
          </form>
        </CardBody>
      </Card>

      <div aria-live="polite" className="flex flex-col gap-6">
        {loading && !result ? (
          <Card className="flex min-h-96 flex-col items-center justify-center gap-3 p-10 text-center">
            <Loader2 className="size-8 animate-spin text-primary" aria-hidden="true" />
            <p className="font-semibold">Running crop suitability model…</p>
            <p className="text-sm text-muted-foreground">Comparing your field against 8 crop profiles</p>
          </Card>
        ) : result ? (
          <CropResults result={result} />
        ) : (
          <Card className="flex min-h-96 flex-col items-center justify-center gap-3 p-10 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground">
              <Sprout className="size-7" aria-hidden="true" />
            </span>
            <p className="font-semibold">Your recommendations will appear here</p>
            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
              Adjust the soil and climate values on the left, then run the model to see the best crops for your field.
            </p>
          </Card>
        )}
      </div>
    </div>
  )
}

const waterTone = { Low: 'green', Medium: 'amber', High: 'neutral' } as const

function CropResults({ result }: { result: CropRecommendationResult }) {
  const [top, ...rest] = result.suggestions
  return (
    <>
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-5 bg-primary p-6 text-primary-foreground md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-primary-foreground/15">
              <Trophy className="size-7" aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-0.5">
              <p className="text-sm text-primary-foreground/80">Best match for your field</p>
              <p className="text-3xl font-bold tracking-tight">{top.crop}</p>
            </div>
          </div>
          <div className="flex flex-col md:items-end">
            <p className="font-mono text-4xl font-semibold">{top.confidence}%</p>
            <p className="text-sm text-primary-foreground/80">suitability</p>
          </div>
        </div>
        <CardBody className="grid gap-4 sm:grid-cols-3">
          <Metric label="Season" value={top.season} />
          <Metric label="Expected yield" value={top.expectedYield} />
          <Metric label="Water need" value={top.waterNeed} />
          <p className="text-sm leading-relaxed text-muted-foreground sm:col-span-3">{top.reason}</p>
        </CardBody>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <Card>
          <CardHeader title="Other suitable crops" description="Ranked by model confidence" />
          <CardBody>
            <ul className="flex flex-col gap-4">
              {rest.map((s) => (
                <li key={s.crop} className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{s.crop}</span>
                      <Badge tone="neutral">{s.season}</Badge>
                      <Badge tone={waterTone[s.waterNeed]}>
                        <Droplets className="size-3" aria-hidden="true" />
                        {s.waterNeed}
                      </Badge>
                    </div>
                    <span className="font-mono text-sm font-semibold">{s.confidence}%</span>
                  </div>
                  <ProgressBar value={s.confidence} tone={healthTone(s.confidence + 10)} label={`${s.crop} suitability`} />
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Soil health" />
          <CardBody className="flex flex-col gap-4">
            <div className="flex items-baseline gap-1">
              <span className="font-mono text-4xl font-semibold">{result.soilHealthScore}</span>
              <span className="text-sm text-muted-foreground">/ 100</span>
            </div>
            <ProgressBar value={result.soilHealthScore} tone={healthTone(result.soilHealthScore)} label="Soil health score" />
            <ul className="flex flex-col gap-2">
              {result.notes.map((n) => (
                <li key={n} className={cn('flex gap-2 text-sm leading-relaxed text-muted-foreground')}>
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                  {n}
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      </div>
    </>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl bg-muted p-3">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  )
}
