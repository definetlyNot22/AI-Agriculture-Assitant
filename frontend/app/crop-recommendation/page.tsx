import type { Metadata } from 'next'
import { PageHeader } from '@/components/agri/page-header'
import { CropRecommendationView } from '@/components/crop/crop-recommendation-view'

export const metadata: Metadata = { title: 'Crop Recommendation' }

export default function CropRecommendationPage() {
  return (
    <>
      <PageHeader
        title="Crop Recommendation"
        description="Find the most profitable, best-suited crops for your field based on soil nutrients, pH and local climate."
      />
      <CropRecommendationView />
    </>
  )
}
