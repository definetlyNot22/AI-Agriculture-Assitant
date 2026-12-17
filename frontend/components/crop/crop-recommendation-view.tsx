'use client'

import { useState } from 'react'
import {
  AlertTriangle,
  CloudSun,
  Droplets,
  Info,
  Loader2,
  RotateCcw,
  Sparkles,
  Sprout,
  Trophy,
} from 'lucide-react'
import type { CropRecommendRequest, CropRecommendResponse } from '@/lib/types'
import { recommendCrop } from '@/lib/api/services'
import { AuthGate } from '@/components/auth/auth-gate'
import { useHistory, useWeather } from '@/hooks/use-farm-data'
import { Card, CardBody, CardHeader } from '@/components/agri/card'
import { Badge } from '@/components/agri/badge'
import { SliderField } from '@/components/agri/form-fields'
import { ProgressBar, healthTone } from '@/components/agri/misc'

const initialInputs: CropRecommendRequest = {
  nitrogen: 90,
  phosphorus: 42,
  potassium: 43,
  ph: 6.5,
  temperature: 24,
  humidity: 70,
  rainfall: 120,
}

export function CropRecommendationView() {
  return (
    <AuthGate featureName="Crop Recommendation">
      <CropRecommendationContent />
    </AuthGate>
  )
}

function CropRecommendationContent() {
  const [input, setInput] = useState<CropRecommendRequest>(initialInputs)
  const [result, setResult] = useState<CropRecommendResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const { data: weather } = useWeather()
  const { data: history, mutate: refreshHistory } = useHistory()

  const set = <K extends keyof CropRecommendRequest>(key: K) => (value: CropRecommendRequest[K]) =>
    setInput((prev) => ({ ...prev, [key]: value }))

  function applyLiveWeather() {
    if (!weather?.available) return
    setInput((prev) => ({
      ...prev,
      temperature: weather.temperature_c !== null ? Number(weather.temperature_c.toFixed(1)) : prev.temperature,
      humidity: weather.humidity !== null ? Number(weather.humidity.toFixed(0)) : prev.humidity,
      rainfall: weather.rainfall_mm !== null ? Math.max(prev.rainfall, weather.rainfall_mm) : prev.rainfall,
    }))
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const response = await recommendCrop(input)
      setResult(response)
      await refreshHistory()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not get a recommendation. Please try again.',
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,430px)_1fr]">
        <Card>
          <CardHeader
            title="Soil & climate inputs"
            description="Values sent to the Random Forest model (/api/crop/recommend)"
            icon={<Sprout className="size-5" aria-hidden="true" />}
          />
          <CardBody>
            <form onSubmit={onSubmit} className="flex flex-col gap-6">
              <fieldset className="flex flex-col gap-5 rounded-xl border border-border p-4">
                <legend className="px-1 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  Soil nutrients (NPK) & pH
                </legend>
                <SliderField
                  label="Nitrogen (N)"
                  value={input.nitrogen}
                  onChange={set('nitrogen')}
                  min={0}
                  max={300}
                  unit="kg/ha"
                />
                <SliderField
                  label="Phosphorus (P)"
                  value={input.phosphorus}
                  onChange={set('phosphorus')}
                  min={0}
                  max={300}
                  unit="kg/ha"
                />
                <SliderField
                  label="Potassium (K)"
                  value={input.potassium}
                  onChange={set('potassium')}
                  min={0}
                  max={350}
                  unit="kg/ha"
                />
                <SliderField
                  label="Soil pH"
                  value={input.ph}
                  onChange={set('ph')}
                  min={3}
                  max={10.5}
                  step={0.1}
                  hint="6.0 – 7.5 is ideal for most field crops"
                />
              </fieldset>

              <fieldset className="flex flex-col gap-5 rounded-xl border border-border p-4">
                <legend className="px-1 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  Local climate
                </legend>
                {weather?.available ? (
                  <button
                    type="button"
                    onClick={applyLiveWeather}
                    className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-secondary px-3 text-xs font-semibold text-secondary-foreground transition-colors hover:bg-secondary/80"
                  >
                    <CloudSun className="size-3.5" aria-hidden="true" />
                    Fill temperature & humidity from {weather.location}
                  </button>
                ) : null}
                <SliderField
                  label="Temperature"
                  value={input.temperature}
                  onChange={set('temperature')}
                  min={-5}
                  max={55}
                  step={0.5}
                  unit="°C"
                />
                <SliderField
                  label="Humidity"
                  value={input.humidity}
                  onChange={set('humidity')}
                  min={0}
                  max={100}
                  unit="%"
                />
                <SliderField
                  label="Rainfall"
                  value={input.rainfall}
                  onChange={set('rainfall')}
                  min={0}
                  max={1000}
                  unit="mm"
                />
              </fieldset>

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 disabled:opacity-70"
                >
                  {loading ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Sparkles className="size-4" aria-hidden="true" />
                  )}
                  {loading ? 'Running model…' : 'Recommend crops'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInput(initialInputs)
                    setResult(null)
                    setError(null)
                  }}
                  className="inline-flex size-11 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground transition-colors hover:bg-muted"
                  aria-label="Reset form"
                >
                  <RotateCcw className="size-4" />
                </button>
              </div>

              {error ? (
                <p
                  role="alert"
                  className="flex items-start gap-2 rounded-xl bg-destructive/10 p-3 text-sm text-destructive"
                >
                  <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </p>
              ) : null}
            </form>
          </CardBody>
        </Card>

        <div aria-live="polite" className="flex flex-col gap-6">
          {loading && !result ? (
            <Card className="flex min-h-96 flex-col items-center justify-center gap-3 p-10 text-center">
              <Loader2 className="size-8 animate-spin text-primary" aria-hidden="true" />
              <p className="font-semibold">Running Random Forest suitability model…</p>
              <p className="text-sm text-muted-foreground">
                Evaluating your NPK, pH, and climate inputs against trained crop profiles
              </p>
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
                Enter your soil nutrient and climate readings on the left, then submit to get the
                top crop matches and cultivation guidance.
              </p>
            </Card>
          )}
        </div>
      </div>

      {history && history.crop_recommendations.length > 0 ? (
        <Card>
          <CardHeader
            title="Saved recommendation history"
            description="Your previous soil & climate runs stored in the database"
          />
          <CardBody>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-muted-foreground">
                    <th scope="col" className="pb-3 font-medium">Recommended crop</th>
                    <th scope="col" className="pb-3 font-medium">NPK (kg/ha)</th>
                    <th scope="col" className="pb-3 font-medium">pH</th>
                    <th scope="col" className="pb-3 font-medium">Climate</th>
                    <th scope="col" className="pb-3 text-right font-medium">Confidence</th>
                    <th scope="col" className="pb-3 text-right font-medium">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {history.crop_recommendations.slice(0, 8).map((item) => (
                    <tr key={item.id} className="border-b border-border last:border-0">
                      <td className="py-3 font-semibold capitalize">{item.recommended_crop}</td>
                      <td className="py-3 font-mono text-xs">
                        {item.nitrogen} / {item.phosphorus} / {item.potassium}
                      </td>
                      <td className="py-3 font-mono text-xs">{item.ph}</td>
                      <td className="py-3 font-mono text-xs text-muted-foreground">
                        {item.temperature}°C · {item.humidity}% · {item.rainfall}mm
                      </td>
                      <td className="py-3 text-right font-mono font-semibold">
                        {(item.confidence * 100).toFixed(1)}%
                      </td>
                      <td className="py-3 text-right font-mono text-xs text-muted-foreground">
                        {new Date(item.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardBody>
        </Card>
      ) : null}
    </div>
  )
}

function CropResults({ result }: { result: CropRecommendResponse }) {
  const confidencePct = Math.round(result.confidence * 1000) / 10
  const guidanceEntries = [
    { label: 'Soil preparation', value: result.cultivation_guidance.soil_prep },
    { label: 'Sowing season', value: result.cultivation_guidance.sowing_season },
    { label: 'Water management', value: result.cultivation_guidance.water_management },
    { label: 'Nutrient tip', value: result.cultivation_guidance.nutrient_tip },
  ].filter((g) => Boolean(g.value))

  return (
    <>
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-5 bg-emerald-900 p-6 text-white md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-white/15">
              <Trophy className="size-7" aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-0.5">
              <p className="text-sm text-emerald-100">Best match for your field</p>
              <p className="text-3xl font-bold tracking-tight capitalize">
                {result.recommended_crop}
              </p>
            </div>
          </div>
          <div className="flex flex-col md:items-end">
            <p className="font-mono text-4xl font-semibold">{confidencePct.toFixed(1)}%</p>
            <p className="text-xs text-emerald-100">model confidence · {result.model_version}</p>
          </div>
        </div>

        <CardBody className="grid gap-4 sm:grid-cols-2">
          {guidanceEntries.map((g) => (
            <div key={g.label} className="flex flex-col gap-1 rounded-xl bg-muted/70 p-3.5">
              <span className="text-xs font-semibold text-primary uppercase">{g.label}</span>
              <span className="text-sm leading-relaxed text-foreground">{g.value}</span>
            </div>
          ))}
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Top ranked alternatives" description="Probability breakdown across top predictions" />
        <CardBody>
          <ul className="flex flex-col gap-4">
            {result.top_alternatives.map((alt) => {
              const pct = Math.round(alt.confidence * 1000) / 10
              return (
                <li key={alt.crop} className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold capitalize">{alt.crop}</span>
                      {alt.crop.toLowerCase() === result.recommended_crop.toLowerCase() ? (
                        <Badge tone="green">
                          <Droplets className="size-3" aria-hidden="true" />
                          Top pick
                        </Badge>
                      ) : null}
                    </div>
                    <span className="font-mono text-sm font-semibold">{pct.toFixed(1)}%</span>
                  </div>
                  <ProgressBar
                    value={pct}
                    tone={healthTone(pct + 10)}
                    label={`${alt.crop} confidence`}
                  />
                </li>
              )
            })}
          </ul>
        </CardBody>
      </Card>

      <div className="flex items-start gap-3 rounded-2xl border border-border bg-muted/50 p-4 text-xs leading-relaxed text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        <p>{result.agronomic_disclaimer}</p>
      </div>
    </>
  )
}
