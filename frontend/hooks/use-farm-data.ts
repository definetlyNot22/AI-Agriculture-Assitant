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

export function useDashboard() {
  const { isAuthenticated, user } = useAuth()
  return useSWR(
    isAuthenticated && user ? ['dashboard', user.id] : null,
    () => getDashboard(),
  )
}

export function useHistory() {
  const { isAuthenticated, user } = useAuth()
  return useSWR(
    isAuthenticated && user ? ['history', user.id] : null,
    () => getHistory(),
  )
}

export function useWeather(locationOverride?: string) {
  const { isAuthenticated, user } = useAuth()
  const targetLocation = (locationOverride ?? user?.location ?? '').trim()
  return useSWR(
    isAuthenticated && user ? ['weather', user.id, targetLocation] : null,
    () => getWeather(targetLocation || undefined),
  )
}

export function useDiseaseReports() {
  const { isAuthenticated, user } = useAuth()
  return useSWR(
    isAuthenticated && user ? ['disease-reports', user.id] : null,
    () => getDiseaseReports(),
  )
}

export function useHealth() {
  return useSWR('backend-health', () => getHealth(), {
    revalidateOnFocus: false,
  })
}
