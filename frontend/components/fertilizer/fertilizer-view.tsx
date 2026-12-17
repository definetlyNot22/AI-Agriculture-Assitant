'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Bot, FlaskConical, Info, Loader2, ServerOff, Sparkles, Sprout } from 'lucide-react'
import type { FertilizerInput, FertilizerRecommendationResult, SoilType } from '@/lib/types'
import { recommendFertilizer } from '@/lib/api/services'
import { Card, CardBody, CardHeader } from '@/components/agri/card'
import { Badge } from '@/components/agri/badge'
import { NumberField, SelectField, SliderField } from '@/components/agri/form-fields'

const soilTypes: readonly SoilType[] = [
  'Alluvial',
  'Black',
  'Red',
  'Laterite',
  'Sandy',
  'Clay',
  'Loamy',
]

const supportedCropOptions = [
  'Wheat',
  'Rice',
  'Maize',
  'Cotton',
  'Sugarcane',
  'Tomato',
  'Potato',
  'Chickpea',
  'Onion',
] as const

const initialInput: FertilizerInput = {
  crop: 'Wheat',
  soilType: 'Loamy',
  nitrogen: 60,
  phosphorus: 30,
  potassium: 35,
  moisture: 40,
  areaAcres: 2,
}

export function FertilizerView() {
  const [input, setInput] = useState<FertilizerInput>(initialInput)
  const [result, setResult] = useState<FertilizerRecommendationResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [apiNotice, setApiNotice] = useState<string | null>(null)

  const set = <K extends keyof FertilizerInput>(key: K) => (value: FertilizerInput[K]) =>
    setInput((prev) => ({ ...prev, [key]: value }))

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setApiNotice(null)
    try {
      const response = await recommendFertilizer(input)
      setResult(response)
    } catch (err) {
      setResult(null)
      setApiNotice(
        err instanceof Error
          ? err.message
          : 'Fertilizer recommendation endpoint is not yet implemented on the backend.',
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start gap-3 rounded-2xl border border-warning/40 bg-warning/15 p-4 text-sm text-warning-foreground">
        <Info className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold">Backend API Required</span>
            <Badge tone="amber">POST /api/fertilizer/recommend not implemented</Badge>
          </div>
          <p className="text-xs leading-relaxed opacity-90">
            The current FastAPI backend does not expose a dedicated fertilizer dosage calculation
            endpoint yet. Rather than showing fabricated calculations, this module is wired and
            ready for future backend integration. Meanwhile, you can get soil nutrient tips from{' '}
            <Link href="/crop-recommendation" className="font-semibold underline">
              Crop Recommendation
            </Link>{' '}
            or ask the{' '}
            <Link href="/assistant" className="font-semibold underline">
              AI Assistant
            </Link>
            .
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,400px)_1fr]">
        <Card>
          <CardHeader
            title="Crop & soil details"
            description="Input contract prepared for /api/fertilizer/recommend"
            icon={<FlaskConical className="size-5" aria-hidden="true" />}
          />
          <CardBody>
            <form onSubmit={onSubmit} className="flex flex-col gap-5">
              <div className="grid grid-cols-2 gap-4">
                <SelectField
                  label="Crop"
                  value={input.crop}
                  onChange={set('crop')}
                  options={supportedCropOptions}
                />
                <SelectField
                  label="Soil type"
                  value={input.soilType}
                  onChange={(v) => set('soilType')(v as SoilType)}
                  options={soilTypes}
                />
              </div>
              <SliderField
                label="Nitrogen (N)"
                value={input.nitrogen}
                onChange={set('nitrogen')}
                min={0}
                max={250}
                unit="kg/ha"
              />
              <SliderField
                label="Phosphorus (P)"
                value={input.phosphorus}
                onChange={set('phosphorus')}
                min={0}
                max={150}
                unit="kg/ha"
              />
              <SliderField
                label="Potassium (K)"
                value={input.potassium}
                onChange={set('potassium')}
                min={0}
                max={150}
                unit="kg/ha"
              />
              <SliderField
                label="Soil moisture"
                value={input.moisture}
                onChange={set('moisture')}
                min={0}
                max={100}
                unit="%"
              />
              <NumberField
                label="Field area"
                value={input.areaAcres}
                onChange={set('areaAcres')}
                min={0.1}
                step={0.1}
                unit="acres"
              />
              <button
                type="submit"
                disabled={loading}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 disabled:opacity-70"
              >
                {loading ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="size-4" aria-hidden="true" />
                )}
                {loading ? 'Checking API…' : 'Get fertilizer plan'}
              </button>
            </form>
          </CardBody>
        </Card>

        <div aria-live="polite" className="flex flex-col gap-6">
          <Card className="flex min-h-96 flex-col items-center justify-center gap-4 p-8 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              <ServerOff className="size-7" aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-1.5">
              <h2 className="text-lg font-bold">
                {result
                  ? `Primary fertilizer: ${result.primary.name}`
                  : 'Fertilizer API not yet connected'}
              </h2>
              <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
                {apiNotice ||
                  'No backend endpoint exists for fertilizer dosage and pricing calculations yet. Once POST /api/fertilizer/recommend is implemented on the FastAPI server, responses will render here automatically.'}
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              <Link
                href="/assistant"
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <Bot className="size-4" aria-hidden="true" />
                Ask AI Assistant about fertilizer
              </Link>
              <Link
                href="/crop-recommendation"
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold transition-colors hover:bg-muted"
              >
                <Sprout className="size-4" aria-hidden="true" />
                Crop & soil check
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
