import { Sprout } from 'lucide-react'
import type { CropField } from '@/lib/types'
import { Card, CardBody, CardHeader } from '@/components/agri/card'
import { Badge } from '@/components/agri/badge'
import { ProgressBar, healthTone } from '@/components/agri/misc'

export function CropFields({ fields }: { fields: CropField[] }) {
  return (
    <Card>
      <CardHeader
        title="Crop statistics"
        description="Health and progress across your fields"
        icon={<Sprout className="size-5" aria-hidden="true" />}
      />
      <CardBody>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-muted-foreground">
                <th scope="col" className="pb-3 font-medium">Crop</th>
                <th scope="col" className="pb-3 font-medium">Area</th>
                <th scope="col" className="pb-3 font-medium">Growth stage</th>
                <th scope="col" className="w-40 pb-3 font-medium">Health</th>
                <th scope="col" className="pb-3 text-right font-medium">Harvest in</th>
              </tr>
            </thead>
            <tbody>
              {fields.map((f) => (
                <tr key={f.id} className="border-b border-border last:border-0">
                  <td className="py-3.5">
                    <div className="flex flex-col">
                      <span className="font-semibold">{f.crop}</span>
                      <span className="text-xs text-muted-foreground">{f.field}</span>
                    </div>
                  </td>
                  <td className="py-3.5 font-mono">{f.areaAcres} ac</td>
                  <td className="py-3.5">
                    <Badge tone="neutral">{f.stage}</Badge>
                  </td>
                  <td className="py-3.5">
                    <div className="flex items-center gap-2">
                      <ProgressBar value={f.health} tone={healthTone(f.health)} label={`${f.crop} health`} />
                      <span className="w-9 font-mono text-xs font-semibold">{f.health}%</span>
                    </div>
                  </td>
                  <td className="py-3.5 text-right font-mono">{f.daysToHarvest} days</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardBody>
    </Card>
  )
}
