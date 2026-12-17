import type { Metadata } from 'next'
import { PageHeader } from '@/components/agri/page-header'
import { FertilizerView } from '@/components/fertilizer/fertilizer-view'

export const metadata: Metadata = { title: 'Fertilizer Advisor' }

export default function FertilizerPage() {
  return (
    <>
      <PageHeader
        title="Fertilizer Advisor"
        description="Get precise fertilizer quantities, timing and cost estimates based on your soil test and the crop you're growing."
      />
      <FertilizerView />
    </>
  )
}
