import type {
  ChatResponse,
  CropRecommendRequest,
  CropRecommendResponse,
  DashboardResponse,
  DiseasePredictResponse,
  DiseaseReportSummary,
  FertilizerInput,
  FertilizerRecommendationResult,
  HealthResponse,
  HistoryResponse,
  LoginRequest,
  MarketPrice,
  PriceHistoryPoint,
  ProfileUpdateRequest,
  RegisterRequest,
  TokenResponse,
  UserProfile,
  WeatherResponse,
} from '@/lib/types'
import { BackendEndpointUnavailableError, apiRequest } from './client'

/**
 * Verified FastAPI backend endpoints discovered in backend/app/routes/.
 */
export const endpoints = {
  health: '/api/health',
  auth: {
    register: '/api/auth/register',
    login: '/api/auth/login',
    me: '/api/auth/me',
    profile: '/api/auth/profile',
  },
  dashboard: '/api/dashboard',
  history: '/api/history',
  weather: '/api/weather',
  cropRecommend: '/api/crop/recommend',
  diseasePredict: '/api/disease/predict',
  diseaseReports: '/api/disease/reports',
  chat: '/api/chat',
  // Pending backend endpoints (not yet implemented in FastAPI):
  fertilizerRecommend: '/api/fertilizer/recommend',
  marketPrices: '/api/market-prices',
  marketPriceHistory: (id: string) => `/api/market-prices/${id}/history`,
} as const

export async function getHealth(): Promise<HealthResponse> {
  return apiRequest<HealthResponse>(endpoints.health, { skipAuth: true })
}

export async function registerUser(payload: RegisterRequest): Promise<TokenResponse> {
  return apiRequest<TokenResponse>(endpoints.auth.register, {
    method: 'POST',
    body: JSON.stringify(payload),
    skipAuth: true,
  })
}

export async function loginUser(payload: LoginRequest): Promise<TokenResponse> {
  return apiRequest<TokenResponse>(endpoints.auth.login, {
    method: 'POST',
    body: JSON.stringify(payload),
    skipAuth: true,
  })
}

export async function getMyProfile(): Promise<UserProfile> {
  return apiRequest<UserProfile>(endpoints.auth.me)
}

export async function updateMyProfile(payload: ProfileUpdateRequest): Promise<UserProfile> {
  return apiRequest<UserProfile>(endpoints.auth.profile, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export async function getDashboard(): Promise<DashboardResponse> {
  return apiRequest<DashboardResponse>(endpoints.dashboard)
}

export async function getHistory(): Promise<HistoryResponse> {
  return apiRequest<HistoryResponse>(endpoints.history)
}

export async function getWeather(location?: string): Promise<WeatherResponse> {
  const cleanLocation = location?.trim()
  const query = cleanLocation ? `?location=${encodeURIComponent(cleanLocation)}` : ''
  return apiRequest<WeatherResponse>(`${endpoints.weather}${query}`)
}

export async function recommendCrop(input: CropRecommendRequest): Promise<CropRecommendResponse> {
  return apiRequest<CropRecommendResponse>(endpoints.cropRecommend, {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function detectDisease(file: File): Promise<DiseasePredictResponse> {
  const body = new FormData()
  body.append('file', file)
  return apiRequest<DiseasePredictResponse>(endpoints.diseasePredict, {
    method: 'POST',
    body,
  })
}

export async function getDiseaseReports(): Promise<DiseaseReportSummary[]> {
  return apiRequest<DiseaseReportSummary[]>(endpoints.diseaseReports)
}

export async function sendChatMessage(message: string): Promise<ChatResponse> {
  return apiRequest<ChatResponse>(endpoints.chat, {
    method: 'POST',
    body: JSON.stringify({ message }),
  })
}

// ---------------------------------------------------------------------------
// Pending backend modules — intentionally throw instead of returning fake data
// ---------------------------------------------------------------------------

export async function recommendFertilizer(
  _input: FertilizerInput,
): Promise<FertilizerRecommendationResult> {
  throw new BackendEndpointUnavailableError(
    endpoints.fertilizerRecommend,
    'The Fertilizer Recommendation API (/api/fertilizer/recommend) is not yet implemented on the backend.',
  )
}

export async function getMarketPrices(): Promise<MarketPrice[]> {
  throw new BackendEndpointUnavailableError(
    endpoints.marketPrices,
    'The Market Prices API (/api/market-prices) is not yet implemented on the backend.',
  )
}

export async function getMarketPriceHistory(id: string): Promise<PriceHistoryPoint[]> {
  throw new BackendEndpointUnavailableError(
    endpoints.marketPriceHistory(id),
    'The Market Price History API (/api/market-prices/{id}/history) is not yet implemented on the backend.',
  )
}
