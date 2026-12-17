import type {
  ChatMessage,
  CropRecommendationInput,
  CropRecommendationResult,
  DashboardData,
  DiseaseDetectionResult,
  FertilizerInput,
  FertilizerRecommendationResult,
  MarketPrice,
  PriceHistoryPoint,
  WeatherData,
} from '@/lib/types'
import { dashboardData, getPriceHistory, marketPrices, weatherData } from '@/lib/mock/data'
import {
  mockChatReply,
  mockDetectDisease,
  mockRecommendCrop,
  mockRecommendFertilizer,
} from '@/lib/mock/handlers'
import { USE_MOCK_API, apiRequest, simulateLatency } from './client'

/**
 * Backend contract. Each function maps 1:1 to an endpoint so a real API can be
 * connected by setting NEXT_PUBLIC_API_BASE_URL — no UI changes required.
 */
export const endpoints = {
  dashboard: '/api/dashboard',
  weather: '/api/weather',
  cropRecommendation: '/api/crop-recommendation',
  diseaseDetection: '/api/disease-detection',
  fertilizerRecommendation: '/api/fertilizer-recommendation',
  marketPrices: '/api/market-prices',
  priceHistory: (id: string) => `/api/market-prices/${id}/history`,
  chat: '/api/chat',
} as const

export async function getDashboard(): Promise<DashboardData> {
  if (USE_MOCK_API) return simulateLatency(dashboardData, 400)
  return apiRequest(endpoints.dashboard)
}

export async function getWeather(): Promise<WeatherData> {
  if (USE_MOCK_API) return simulateLatency(weatherData, 400)
  return apiRequest(endpoints.weather)
}

export async function recommendCrop(input: CropRecommendationInput): Promise<CropRecommendationResult> {
  if (USE_MOCK_API) return simulateLatency(mockRecommendCrop(input), 1200)
  return apiRequest(endpoints.cropRecommendation, { method: 'POST', body: JSON.stringify(input) })
}

export async function detectDisease(image: File): Promise<DiseaseDetectionResult> {
  if (USE_MOCK_API) return simulateLatency(mockDetectDisease(image.name), 2200)
  const body = new FormData()
  body.append('image', image)
  return apiRequest(endpoints.diseaseDetection, { method: 'POST', body })
}

export async function recommendFertilizer(input: FertilizerInput): Promise<FertilizerRecommendationResult> {
  if (USE_MOCK_API) return simulateLatency(mockRecommendFertilizer(input), 1000)
  return apiRequest(endpoints.fertilizerRecommendation, { method: 'POST', body: JSON.stringify(input) })
}

export async function getMarketPrices(): Promise<MarketPrice[]> {
  if (USE_MOCK_API) return simulateLatency(marketPrices, 400)
  return apiRequest(endpoints.marketPrices)
}

export async function getMarketPriceHistory(id: string): Promise<PriceHistoryPoint[]> {
  if (USE_MOCK_API) return simulateLatency(getPriceHistory(id), 250)
  return apiRequest(endpoints.priceHistory(id))
}

export async function sendChatMessage(history: ChatMessage[]): Promise<ChatMessage> {
  if (USE_MOCK_API) {
    const last = history[history.length - 1]
    return simulateLatency(
      {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: mockChatReply(last?.content ?? ''),
        createdAt: new Date().toISOString(),
      },
      1100,
    )
  }
  return apiRequest(endpoints.chat, { method: 'POST', body: JSON.stringify({ messages: history }) })
}
