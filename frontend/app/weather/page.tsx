import type { Metadata } from 'next'
import { PageHeader } from '@/components/agri/page-header'
import { WeatherView } from '@/components/weather/weather-view'

export const metadata: Metadata = { title: 'Weather Forecast' }

export default function WeatherPage() {
  return (
    <>
      <PageHeader
        title="Weather Forecast"
        description="Hyperlocal conditions and a 7-day outlook with field-work suitability for your farm."
      />
      <WeatherView />
    </>
  )
}
