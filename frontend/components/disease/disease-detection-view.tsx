'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ImageUp,
  Info,
  Loader2,
  RefreshCw,
  ScanLine,
  Stethoscope,
} from 'lucide-react'
import type { DiseasePredictResponse } from '@/lib/types'
import { detectDisease } from '@/lib/api/services'
import { AuthGate } from '@/components/auth/auth-gate'
import { useDiseaseReports } from '@/hooks/use-farm-data'
import { Card, CardBody, CardHeader } from '@/components/agri/card'
import { Badge } from '@/components/agri/badge'
import { ProgressBar } from '@/components/agri/misc'
import { cn } from '@/lib/utils'

const MAX_SIZE_MB = 10

export function DiseaseDetectionView() {
  return (
    <AuthGate featureName="Plant Disease Detection">
      <DiseaseDetectionContent />
    </AuthGate>
  )
}

function DiseaseDetectionContent() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<DiseasePredictResponse | null>(null)

  const { data: reports, mutate: refreshReports } = useDiseaseReports()

  useEffect(() => {
    return () => {
      if (preview?.startsWith('blob:')) URL.revokeObjectURL(preview)
    }
  }, [preview])

  function selectFile(next: File | undefined) {
    setError(null)
    setResult(null)
    if (!next) return
    if (!next.type.startsWith('image/')) {
      setError('Please upload an image file (JPG, JPEG, or PNG).')
      return
    }
    if (next.size > MAX_SIZE_MB * 1024 * 1024) {
      setError(`Image must be smaller than ${MAX_SIZE_MB} MB.`)
      return
    }
    setFile(next)
    setPreview(URL.createObjectURL(next))
  }

  async function useSample() {
    try {
      const res = await fetch('/images/sample-leaf.png')
      const blob = await res.blob()
      selectFile(new File([blob], 'tomato-leaf-sample.png', { type: blob.type || 'image/png' }))
    } catch {
      setError('Could not load the sample image.')
    }
  }

  async function analyze() {
    if (!file) return
    setLoading(true)
    setError(null)
    try {
      const prediction = await detectDisease(file)
      setResult(prediction)
      await refreshReports()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Detection failed. Please try another leaf photo.',
      )
    } finally {
      setLoading(false)
    }
  }

  function reset() {
    setFile(null)
    setPreview(null)
    setResult(null)
    setError(null)
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,460px)_1fr]">
        <Card>
          <CardHeader
            title="Upload leaf image"
            description="Clear, close-up photo of a single affected leaf"
            icon={<ImageUp className="size-5" aria-hidden="true" />}
          />
          <CardBody className="flex flex-col gap-4">
            {preview ? (
              <div className="relative aspect-square overflow-hidden rounded-2xl border border-border bg-muted">
                <Image
                  src={preview}
                  alt="Uploaded leaf for analysis"
                  fill
                  unoptimized
                  className="object-cover"
                />
                {loading ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/50 text-white backdrop-blur-[2px]">
                    <div
                      className="scan-line absolute inset-x-0 h-0.5 bg-white shadow-[0_0_16px_4px] shadow-white/60"
                      aria-hidden="true"
                    />
                    <Loader2 className="size-8 animate-spin" aria-hidden="true" />
                    <p className="text-sm font-semibold">Running MobileNetV2 inference…</p>
                  </div>
                ) : null}
              </div>
            ) : (
              <label
                htmlFor="leaf-upload"
                onDragOver={(e) => {
                  e.preventDefault()
                  setDragging(true)
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setDragging(false)
                  selectFile(e.dataTransfer.files[0])
                }}
                className={cn(
                  'flex aspect-square cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-6 text-center transition-colors',
                  dragging
                    ? 'border-primary bg-secondary'
                    : 'border-border bg-muted/50 hover:border-primary/50 hover:bg-secondary/50',
                )}
              >
                <span className="flex size-14 items-center justify-center rounded-2xl bg-card text-primary shadow-sm">
                  <ImageUp className="size-7" aria-hidden="true" />
                </span>
                <span className="font-semibold">Drag & drop or click to upload</span>
                <span className="text-sm text-muted-foreground">
                  JPG, JPEG, or PNG · up to {MAX_SIZE_MB} MB
                </span>
              </label>
            )}
            <input
              ref={inputRef}
              id="leaf-upload"
              type="file"
              accept="image/jpeg,image/png,image/jpg"
              capture="environment"
              className="sr-only"
              onChange={(e) => selectFile(e.target.files?.[0])}
            />

            {error ? (
              <p
                role="alert"
                className="flex items-start gap-2 rounded-xl bg-destructive/10 p-3 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </p>
            ) : null}

            {file ? (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={analyze}
                  disabled={loading}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 disabled:opacity-70"
                >
                  {loading ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <ScanLine className="size-4" aria-hidden="true" />
                  )}
                  {loading ? 'Detecting…' : 'Detect disease'}
                </button>
                <button
                  type="button"
                  onClick={reset}
                  disabled={loading}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold transition-colors hover:bg-muted"
                >
                  <RefreshCw className="size-4" aria-hidden="true" />
                  New image
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={useSample}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold transition-colors hover:bg-muted"
              >
                Try with a sample leaf
              </button>
            )}

            <ul className="grid grid-cols-3 gap-2 text-center text-xs text-muted-foreground">
              <li className="rounded-lg bg-muted p-2">MobileNetV2</li>
              <li className="rounded-lg bg-muted p-2">Tomato & Potato</li>
              <li className="rounded-lg bg-muted p-2">OpenCV QC</li>
            </ul>
          </CardBody>
        </Card>

        <div aria-live="polite" className="flex flex-col gap-6">
          {result ? (
            <DetectionResults result={result} />
          ) : (
            <Card className="flex min-h-96 flex-col items-center justify-center gap-3 p-10 text-center">
              <span className="flex size-14 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground">
                <Stethoscope className="size-7" aria-hidden="true" />
              </span>
              <p className="font-semibold">
                {loading ? 'Running diagnosis…' : 'Diagnosis results will appear here'}
              </p>
              <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
                Our vision pipeline checks image quality, predicts leaf condition with MobileNetV2,
                and returns next-step IPM guidance.
              </p>
            </Card>
          )}
        </div>
      </div>

      {reports && reports.length > 0 ? (
        <Card>
          <CardHeader
            title="Past disease scan reports"
            description="Saved diagnostics from /api/disease/reports"
          />
          <CardBody>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[580px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-muted-foreground">
                    <th scope="col" className="pb-3 font-medium">Crop & condition</th>
                    <th scope="col" className="pb-3 font-medium">File</th>
                    <th scope="col" className="pb-3 font-medium">Status</th>
                    <th scope="col" className="pb-3 text-right font-medium">Confidence</th>
                    <th scope="col" className="pb-3 text-right font-medium">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {reports.slice(0, 10).map((r) => (
                    <tr key={r.id} className="border-b border-border last:border-0">
                      <td className="py-3 font-semibold">
                        {r.crop_name ? `${r.crop_name} — ` : ''}
                        {r.predicted_disease}
                      </td>
                      <td className="max-w-44 truncate py-3 text-xs text-muted-foreground">
                        {r.image_filename}
                      </td>
                      <td className="py-3">
                        <Badge
                          tone={r.is_uncertain ? 'amber' : r.is_healthy ? 'green' : 'red'}
                        >
                          {r.is_uncertain ? 'Uncertain' : r.is_healthy ? 'Healthy' : 'Attention'}
                        </Badge>
                      </td>
                      <td className="py-3 text-right font-mono font-semibold">
                        {(r.confidence * 100).toFixed(1)}%
                      </td>
                      <td className="py-3 text-right font-mono text-xs text-muted-foreground">
                        {new Date(r.created_at).toLocaleDateString()}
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

function DetectionResults({ result }: { result: DiseasePredictResponse }) {
  const confidencePct = Math.round(result.confidence * 1000) / 10
  const statusTone = result.is_uncertain ? 'amber' : result.is_healthy ? 'green' : 'red'
  const statusText = result.is_uncertain
    ? 'Uncertain scan'
    : result.is_healthy
      ? 'Healthy foliage'
      : 'Disease detected'

  return (
    <>
      <Card>
        <CardBody className="flex flex-col gap-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="neutral">{result.crop_name}</Badge>
                <Badge tone={statusTone}>{statusText}</Badge>
                <Badge tone="neutral">{result.model_version}</Badge>
              </div>
              <h2 className="text-2xl font-bold tracking-tight">{result.predicted_disease}</h2>
            </div>
            <div className="flex flex-col items-end">
              <span className="font-mono text-3xl font-semibold text-primary">
                {confidencePct.toFixed(1)}%
              </span>
              <span className="text-xs text-muted-foreground">confidence</span>
            </div>
          </div>

          {result.is_uncertain && result.uncertainty_reasons.length > 0 ? (
            <div className="flex flex-col gap-1.5 rounded-xl border border-warning/40 bg-warning/15 p-3.5 text-sm text-warning-foreground">
              <p className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
                Low confidence or image quality warning
              </p>
              <ul className="list-disc space-y-1 pl-5 text-xs">
                {result.uncertainty_reasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <QualityStat
              label="Resolution"
              value={`${result.quality_info.width}×${result.quality_info.height}`}
            />
            <QualityStat
              label="Blur score"
              value={result.quality_info.blur_score.toFixed(1)}
            />
            <QualityStat
              label="Brightness"
              value={result.quality_info.brightness.toFixed(0)}
            />
            <QualityStat
              label="Foliage ratio"
              value={`${Math.round(result.quality_info.foliage_ratio * 100)}%`}
            />
          </div>

          <div className="flex flex-col gap-3 border-t border-border pt-4">
            <p className="text-sm font-semibold">Top class probabilities</p>
            {result.top_predictions.map((pred) => {
              const pct = Math.round(pred.confidence * 1000) / 10
              return (
                <div key={pred.label} className="flex items-center gap-3">
                  <span className="w-48 shrink-0 truncate text-sm text-muted-foreground">
                    {pred.crop} · {pred.condition}
                  </span>
                  <ProgressBar
                    value={pct}
                    tone={pred.condition.toLowerCase().includes('healthy') ? 'green' : 'amber'}
                    label={`${pred.condition} probability`}
                  />
                  <span className="w-12 text-right font-mono text-xs font-semibold">
                    {pct.toFixed(1)}%
                  </span>
                </div>
              )
            })}
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Recommended next steps"
          icon={<Stethoscope className="size-5" aria-hidden="true" />}
        />
        <CardBody>
          <ol className="flex flex-col gap-3">
            {result.recommended_next_steps.map((step, i) => (
              <li key={step} className="flex gap-3 text-sm leading-relaxed text-foreground">
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary font-mono text-[11px] font-semibold text-primary-foreground">
                  {i + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </CardBody>
      </Card>

      <div className="flex items-start gap-3 rounded-2xl border border-border bg-muted/50 p-4 text-xs leading-relaxed text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        <p>{result.diagnostic_disclaimer}</p>
      </div>
    </>
  )
}

function QualityStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-xl bg-muted/70 p-2.5">
      <span className="text-[11px] text-muted-foreground">{label}</span>
      <span className="font-mono text-xs font-semibold">{value}</span>
    </div>
  )
}
