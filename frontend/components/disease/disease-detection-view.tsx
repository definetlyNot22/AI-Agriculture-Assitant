'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { AlertCircle, CheckCircle2, ImageUp, Loader2, RefreshCw, ScanLine, ShieldCheck, Stethoscope } from 'lucide-react'
import type { DiseaseDetectionResult } from '@/lib/types'
import { detectDisease } from '@/lib/api/services'
import { Card, CardBody, CardHeader } from '@/components/agri/card'
import { Badge } from '@/components/agri/badge'
import { ProgressBar } from '@/components/agri/misc'
import { cn } from '@/lib/utils'

const MAX_SIZE_MB = 10

const severityTone = { Healthy: 'green', Mild: 'green', Moderate: 'amber', Severe: 'red' } as const

export function DiseaseDetectionView() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<DiseaseDetectionResult | null>(null)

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
      setError('Please upload an image file (JPG, PNG or WEBP).')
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
    const res = await fetch('/images/sample-leaf.png')
    const blob = await res.blob()
    selectFile(new File([blob], 'tomato-leaf-sample.png', { type: blob.type || 'image/png' }))
  }

  async function analyze() {
    if (!file) return
    setLoading(true)
    setError(null)
    try {
      setResult(await detectDisease(file))
    } catch {
      setError('Detection failed. Please try another image.')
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
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,460px)_1fr]">
      <Card>
        <CardHeader title="Upload leaf image" description="Clear, close-up photo of a single affected leaf" icon={<ImageUp className="size-5" aria-hidden="true" />} />
        <CardBody className="flex flex-col gap-4">
          {preview ? (
            <div className="relative aspect-square overflow-hidden rounded-2xl border border-border bg-muted">
              <Image src={preview} alt="Uploaded leaf for analysis" fill unoptimized className="object-cover" />
              {loading ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-foreground/40 text-primary-foreground backdrop-blur-[2px]">
                  <div className="scan-line absolute inset-x-0 h-0.5 bg-primary-foreground shadow-[0_0_16px_4px] shadow-primary-foreground/60" aria-hidden="true" />
                  <Loader2 className="size-8 animate-spin" aria-hidden="true" />
                  <p className="text-sm font-semibold">Analyzing leaf patterns…</p>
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
                dragging ? 'border-primary bg-secondary' : 'border-border bg-muted/50 hover:border-primary/50 hover:bg-secondary/50',
              )}
            >
              <span className="flex size-14 items-center justify-center rounded-2xl bg-card text-primary shadow-sm">
                <ImageUp className="size-7" aria-hidden="true" />
              </span>
              <span className="font-semibold">Drag & drop or click to upload</span>
              <span className="text-sm text-muted-foreground">JPG, PNG or WEBP · up to {MAX_SIZE_MB} MB</span>
            </label>
          )}
          <input
            ref={inputRef}
            id="leaf-upload"
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            onChange={(e) => selectFile(e.target.files?.[0])}
          />

          {error ? (
            <p role="alert" className="flex items-center gap-2 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
              {error}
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
                {loading ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <ScanLine className="size-4" aria-hidden="true" />}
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
            <li className="rounded-lg bg-muted p-2">38 diseases</li>
            <li className="rounded-lg bg-muted p-2">14 crops</li>
            <li className="rounded-lg bg-muted p-2">96% accuracy</li>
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
            <p className="font-semibold">{loading ? 'Running diagnosis…' : 'Diagnosis results will appear here'}</p>
            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
              Our vision model identifies the disease, its severity, and gives you a treatment and prevention plan.
            </p>
          </Card>
        )}
      </div>
    </div>
  )
}

function DetectionResults({ result }: { result: DiseaseDetectionResult }) {
  return (
    <>
      <Card>
        <CardBody className="flex flex-col gap-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="neutral">{result.plant}</Badge>
                <Badge tone={severityTone[result.severity]}>{result.severity} severity</Badge>
              </div>
              <h2 className="text-2xl font-bold tracking-tight">{result.disease}</h2>
            </div>
            <div className="flex flex-col items-end">
              <span className="font-mono text-3xl font-semibold text-primary">{result.confidence}%</span>
              <span className="text-xs text-muted-foreground">confidence</span>
            </div>
          </div>
          <p className="leading-relaxed text-muted-foreground">{result.description}</p>
          <div className="flex flex-col gap-3 border-t border-border pt-4">
            <p className="text-sm font-semibold">Other possibilities</p>
            {result.alternatives.map((a) => (
              <div key={a.name} className="flex items-center gap-3">
                <span className="w-44 shrink-0 truncate text-sm text-muted-foreground">{a.name}</span>
                <ProgressBar value={a.confidence} tone="amber" label={`${a.name} probability`} />
                <span className="w-10 text-right font-mono text-xs">{a.confidence}%</span>
              </div>
            ))}
          </div>
        </CardBody>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <InfoList title="Symptoms" icon={<AlertCircle className="size-5" aria-hidden="true" />} items={result.symptoms} />
        <InfoList title="Treatment" icon={<Stethoscope className="size-5" aria-hidden="true" />} items={result.treatment} numbered />
        <InfoList title="Prevention" icon={<ShieldCheck className="size-5" aria-hidden="true" />} items={result.prevention} />
      </div>
    </>
  )
}

function InfoList({ title, icon, items, numbered }: { title: string; icon: React.ReactNode; items: string[]; numbered?: boolean }) {
  const List = numbered ? 'ol' : 'ul'
  return (
    <Card>
      <CardHeader title={title} icon={icon} />
      <CardBody>
        <List className="flex flex-col gap-3">
          {items.map((item, i) => (
            <li key={item} className="flex gap-2.5 text-sm leading-relaxed text-muted-foreground">
              {numbered ? (
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary font-mono text-[11px] font-semibold text-primary-foreground">
                  {i + 1}
                </span>
              ) : (
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              )}
              {item}
            </li>
          ))}
        </List>
      </CardBody>
    </Card>
  )
}
