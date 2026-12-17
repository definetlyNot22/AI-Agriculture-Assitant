import Link from 'next/link'
import { FlaskConical, Sprout } from 'lucide-react'
import type { CropRecommendationSummary, DiseaseReportSummary } from '@/lib/types'
import { Card, CardBody, CardHeader } from '@/components/agri/card'
import { Badge } from '@/components/agri/badge'
import { ProgressBar, healthTone } from '@/components/agri/misc'

interface CropFieldsProps {
  cropRecommendations: CropRecommendationSummary[]
  diseaseReports: DiseaseReportSummary[]
}

export function CropFields({ cropRecommendations, diseaseReports }: CropFieldsProps) {
  const latestSoil = cropRecommendations[0]

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader
          title="Latest recorded soil & climate profile"
          description="From your most recent crop recommendation check"
          icon={<FlaskConical className="size-5" aria-hidden="true" />}
          action={
            <Link
              href="/crop-recommendation"
              className="text-sm font-semibold text-primary hover:underline"
            >
              New soil check
            </Link>
          }
        />
        <CardBody>
          {!latestSoil ? (
            <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/40 p-6 text-center">
              <p className="text-sm text-muted-foreground">
                No soil NPK or pH records saved yet. Run a Crop Recommendation check to record your soil readings.
              </p>
              <Link
                href="/crop-recommendation"
                className="inline-flex h-9 items-center rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Enter soil readings
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-secondary/70 px-4 py-3">
                <div className="flex items-center gap-2">
                  <Sprout className="size-4 text-primary" aria-hidden="true" />
                  <span className="text-sm font-semibold text-secondary-foreground">
                    Top match: {latestSoil.recommended_crop}
                  </span>
                  <Badge tone="green">{(latestSoil.confidence * 100).toFixed(1)}% match</Badge>
                </div>
                <span className="text-xs text-muted-foreground">
                  {new Date(latestSoil.created_at).toLocaleString()}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
                <SoilStat label="Nitrogen (N)" value={`${latestSoil.nitrogen}`} />
                <SoilStat label="Phosphorus (P)" value={`${latestSoil.phosphorus}`} />
                <SoilStat label="Potassium (K)" value={`${latestSoil.potassium}`} />
                <SoilStat label="Soil pH" value={`${latestSoil.ph}`} />
                <SoilStat label="Temp" value={`${latestSoil.temperature}°C`} />
                <SoilStat label="Humidity" value={`${latestSoil.humidity}%`} />
                <SoilStat label="Rainfall" value={`${latestSoil.rainfall} mm`} />
              </div>
            </div>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Recent leaf disease reports"
          description="Persisted predictions from MobileNetV2 diagnostics"
          icon={<Sprout className="size-5" aria-hidden="true" />}
          action={
            <Link
              href="/disease-detection"
              className="text-sm font-semibold text-primary hover:underline"
            >
              Scan leaf
            </Link>
          }
        />
        <CardBody>
          {diseaseReports.length === 0 ? (
            <p className="rounded-xl bg-muted/50 p-6 text-center text-sm text-muted-foreground">
              No leaf scans recorded yet. Upload a leaf image in Plant Disease Detection to begin tracking crop health.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-muted-foreground">
                    <th scope="col" className="pb-3 font-medium">Crop & condition</th>
                    <th scope="col" className="pb-3 font-medium">Status</th>
                    <th scope="col" className="w-40 pb-3 font-medium">Confidence</th>
                    <th scope="col" className="pb-3 text-right font-medium">Scanned</th>
                  </tr>
                </thead>
                <tbody>
                  {diseaseReports.slice(0, 6).map((report) => {
                    const pct = Math.round(report.confidence * 100)
                    const tone = report.is_uncertain ? 'amber' : report.is_healthy ? 'green' : 'red'
                    const statusLabel = report.is_uncertain
                      ? 'Uncertain'
                      : report.is_healthy
                        ? 'Healthy'
                        : 'Attention'
                    return (
                      <tr key={report.id} className="border-b border-border last:border-0">
                        <td className="py-3.5">
                          <div className="flex flex-col">
                            <span className="font-semibold">
                              {report.crop_name ? `${report.crop_name} — ` : ''}
                              {report.predicted_disease}
                            </span>
                            <span className="max-w-56 truncate text-xs text-muted-foreground">
                              {report.image_filename}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5">
                          <Badge tone={tone}>{statusLabel}</Badge>
                        </td>
                        <td className="py-3.5">
                          <div className="flex items-center gap-2">
                            <ProgressBar
                              value={pct}
                              tone={healthTone(pct)}
                              label={`${report.predicted_disease} confidence`}
                            />
                            <span className="w-10 font-mono text-xs font-semibold">{pct}%</span>
                          </div>
                        </td>
                        <td className="py-3.5 text-right font-mono text-xs text-muted-foreground">
                          {new Date(report.created_at).toLocaleDateString()}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  )
}

function SoilStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-xl border border-border bg-muted/40 p-3">
      <span className="text-[11px] text-muted-foreground">{label}</span>
      <span className="font-mono text-sm font-semibold">{value}</span>
    </div>
  )
}
