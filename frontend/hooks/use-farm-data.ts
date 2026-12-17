'use client'

import useSWR from 'swr'
import {
  getDashboard,
  getMarketPriceHistory,
  getMarketPrices,
  getWeather,
} from '@/lib/api/services'

export function useDashboard() {
  return useSWR('dashboard', getDashboard)
}

export function useWeather() {
  return useSWR('weather', getWeather)
}

export function useMarketPrices() {
  return useSWR('market-prices', getMarketPrices)
}

export function usePriceHistory(id: string | null) {
  return useSWR(id ? ['price-history', id] : null, ([, priceId]) => getMarketPriceHistory(priceId))
}
