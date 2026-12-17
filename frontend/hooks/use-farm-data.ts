'use client'

import useSWR from 'swr'
import {
  getDashboard,
  getDiseaseReports,
  getHealth,
  getHistory,
  getWeather,
} from '@/lib/api/services'
import { useAuth } from '@/components/auth/auth-context'

const WEATHER_SWR_DEDUPE_MS = 15 * 60 * 1000 // 15 minutes

function normalizeLocationKey(location?: string | null): string {
  return (location ?? '').trim().replace(/\s+/g, ' ').toLowerCase()
}

export function useDashboard() {
  const { isAuthenticated, user } = useAuth()
  return useSWR(
    isAuthenticated && user ? ['dashboard', user.id] : null,
    () => getDashboard(),
    {
      revalidateOnFocus: false,
      dedupingInterval: 30_000,
    },
  )
}

export function useHistory() {
  const { isAuthenticated, user } = useAuth()
  return useSWR(
    isAuthenticated && user ? ['history', user.id] : null,
    () => getHistory(),
    {
      revalidateOnFocus: false,
      dedupingInterval: 30_000,
    },
  )
}

export function useWeather(locationOverride?: string) {
  const { isAuthenticated, user } = useAuth()
  const rawLocation = (locationOverride ?? user?.location ?? '').trim().replace(/\s+/g, ' ')
  const normalizedKey = normalizeLocationKey(rawLocation)

  return useSWR(
    isAuthenticated && user ? ['weather', user.id, normalizedKey] : null,
    () => getWeather(rawLocation || undefined),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      revalidateIfStale: false,
      dedupingInterval: WEATHER_SWR_DEDUPE_MS,
      shouldRetryOnError: false,
    },
  )
}

export function useDiseaseReports() {
  const { isAuthenticated, user } = useAuth()
  return useSWR(
    isAuthenticated && user ? ['disease-reports', user.id] : null,
    () => getDiseaseReports(),
    {
      revalidateOnFocus: false,
      dedupingInterval: 30_000,
    },
  )
}

export function useHealth() {
  return useSWR('backend-health', () => getHealth(), {
    revalidateOnFocus: false,
    dedupingInterval: 60_000,
  })
}
