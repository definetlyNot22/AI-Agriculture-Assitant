import type { Metadata } from 'next'
import { PageHeader } from '@/components/agri/page-header'
import { MarketView } from '@/components/market/market-view'

export const metadata: Metadata = { title: 'Market Prices' }

export default function MarketPricesPage() {
  return (
    <>
      <PageHeader
        title="Market Prices"
        description="Live mandi rates across major APMC markets. Select a commodity to see its 30-day price trend."
      />
      <MarketView />
    </>
  )
}
