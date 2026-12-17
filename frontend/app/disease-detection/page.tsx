import type { Metadata } from 'next'
import { PageHeader } from '@/components/agri/page-header'
import { DiseaseDetectionView } from '@/components/disease/disease-detection-view'

export const metadata: Metadata = { title: 'Plant Disease Detection' }

export default function DiseaseDetectionPage() {
  return (
    <>
      <PageHeader
        title="Plant Disease Detection"
        description="Upload a photo of an affected leaf and our AI will identify the disease and recommend treatment within seconds."
      />
      <DiseaseDetectionView />
    </>
  )
}
