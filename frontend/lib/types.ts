// ============================================================================
// Authentication & User Profile (matches backend/app/schemas/auth.py)
// ============================================================================

export interface UserProfile {
  id: number
  full_name: string
  email: string
  location: string | null
  farm_size_acres: number | null
  primary_crops: string | null
  created_at: string
}

export interface TokenResponse {
  access_token: string
  token_type: string
  user: UserProfile
}

export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterRequest {
  full_name: string
  email: string
  password: string
  location?: string | null
  farm_size_acres?: number | null
  primary_crops?: string | null
}

export interface ProfileUpdateRequest {
  full_name?: string | null
  location?: string | null
  farm_size_acres?: number | null
  primary_crops?: string | null
}

// ============================================================================
// Health & System Readiness (matches backend/app/routes/health.py)
// ============================================================================

export interface HealthResponse {
  status: string
  app_name: string
  database_connected: boolean
  database_error: string | null
  models: {
    crop_random_forest_ready: boolean
    plant_disease_mobilenetv2_ready: boolean
  }
  integrations: {
    weather_provider: string
    llm_provider: string
    llm_api_key_configured: boolean
  }
}

// ============================================================================
// Weather (matches backend/app/schemas/weather.py)
// ============================================================================

export type WeatherCondition = 'sunny' | 'partly-cloudy' | 'cloudy' | 'rain' | 'storm'

export interface ForecastDay {
  date: string
  temp_min_c: number
  temp_max_c: number
  precipitation_mm: number
  humidity_mean: number | null
  condition: string
}

export interface WeatherResponse {
  available: boolean
  provider: string
  location: string
  latitude: number | null
  longitude: number | null
  temperature_c: number | null
  humidity: number | null
  rainfall_mm: number | null
  wind_speed_kmh: number | null
  condition_text: string | null
  forecast: ForecastDay[]
  advisories: string[]
  error_message: string | null
  fetched_at: string | null
  last_successful_at?: string | null
  cached?: boolean
  is_stale?: boolean
  cache_age_seconds?: number | null
  cooldown_active?: boolean
  retry_after_seconds?: number | null
  cooldown_until?: string | null
  notice?: string | null
}

// ============================================================================
// Crop Recommendation (matches backend/app/schemas/crop.py)
// ============================================================================

export interface CropRecommendRequest {
  nitrogen: number
  phosphorus: number
  potassium: number
  ph: number
  temperature: number
  humidity: number
  rainfall: number
}

export interface CropAlternative {
  crop: string
  confidence: number
}

export interface CultivationGuidance {
  soil_prep: string
  sowing_season: string
  water_management: string
  nutrient_tip: string
  [key: string]: string
}

export interface CropRecommendResponse {
  recommendation_id: number
  recommended_crop: string
  confidence: number
  top_alternatives: CropAlternative[]
  input_parameters: Record<string, number>
  cultivation_guidance: CultivationGuidance
  agronomic_disclaimer: string
  model_version: string
  created_at: string
}

export interface CropRecommendationSummary {
  id: number
  nitrogen: number
  phosphorus: number
  potassium: number
  ph: number
  temperature: number
  humidity: number
  rainfall: number
  recommended_crop: string
  confidence: number
  cultivation_guidance: string
  created_at: string
}

// ============================================================================
// Plant Disease Detection (matches backend/app/schemas/disease.py)
// ============================================================================

export interface DiseasePredictionItem {
  label: string
  crop: string
  condition: string
  confidence: number
}

export interface ImageQualityInfo {
  width: number
  height: number
  blur_score: number
  brightness: number
  foliage_ratio: number
  is_clear: boolean
  warnings: string[]
}

export interface DiseasePredictResponse {
  report_id: number
  image_filename: string
  crop_name: string
  predicted_disease: string
  confidence: number
  is_healthy: boolean
  is_uncertain: boolean
  uncertainty_reasons: string[]
  quality_info: ImageQualityInfo
  top_predictions: DiseasePredictionItem[]
  recommended_next_steps: string[]
  diagnostic_disclaimer: string
  model_version: string
  created_at: string
}

export interface DiseaseReportSummary {
  id: number
  image_filename: string
  crop_name: string | null
  predicted_disease: string
  confidence: number
  is_healthy: boolean
  is_uncertain: boolean
  quality_warning: string | null
  guidance: string
  model_version: string
  created_at: string
}

// ============================================================================
// AI Farming Chatbot (matches backend/app/schemas/chat.py)
// ============================================================================

export interface RetrievedSource {
  document: string
  section: string
  relevance_score: number
  excerpt: string
}

export interface ChatResponse {
  chat_id: number
  user_message: string
  bot_response: string
  llm_configured: boolean
  llm_provider: string
  configuration_note: string | null
  sources: RetrievedSource[]
  created_at: string
}

export interface ChatHistoryItem {
  id: number
  user_message: string
  bot_response: string
  llm_provider: string
  sources: RetrievedSource[]
  created_at: string
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  createdAt: string
  sources?: RetrievedSource[]
  llmProvider?: string
  llmConfigured?: boolean
  configurationNote?: string | null
}

// ============================================================================
// Dashboard & History (matches backend/app/schemas/dashboard.py)
// ============================================================================

export interface ActivityItem {
  id: number
  activity_type: string
  title: string
  summary: string
  timestamp: string
}

export interface DiseaseDistributionItem {
  label: string
  count: number
}

export interface CropDistributionItem {
  crop: string
  count: number
}

export interface LatestWeatherSnapshot {
  location: string
  temperature_c: number
  humidity: number
  rainfall_mm: number
  condition_text: string
  advisory: string
  provider: string
  fetched_at: string
}

export interface DashboardResponse {
  total_disease_scans: number
  healthy_scans: number
  diseased_or_uncertain_scans: number
  total_crop_recommendations: number
  total_chat_queries: number
  latest_weather: LatestWeatherSnapshot | null
  disease_breakdown: DiseaseDistributionItem[]
  crop_breakdown: CropDistributionItem[]
  recent_activities: ActivityItem[]
  insights: string[]
}

export interface WeatherReportHistoryItem {
  id: number
  location: string
  temperature_c: number
  humidity: number
  rainfall_mm: number
  condition_text: string
  advisory: string
  provider: string
  fetched_at: string
}

export interface HistoryResponse {
  disease_reports: DiseaseReportSummary[]
  crop_recommendations: CropRecommendationSummary[]
  weather_reports: WeatherReportHistoryItem[]
  chat_history: ChatHistoryItem[]
}

// ============================================================================
// Future / Pending Backend Modules (no backend endpoint yet)
// ============================================================================

export type SoilType = 'Alluvial' | 'Black' | 'Red' | 'Laterite' | 'Sandy' | 'Clay' | 'Loamy'

export interface FertilizerInput {
  crop: string
  soilType: SoilType
  nitrogen: number
  phosphorus: number
  potassium: number
  moisture: number
  areaAcres: number
}

export interface FertilizerProduct {
  name: string
  npk: string
  quantityKg: number
  timing: string
  method: string
}

export interface FertilizerRecommendationResult {
  primary: FertilizerProduct
  supplementary: FertilizerProduct[]
  nutrientGap: { nutrient: 'N' | 'P' | 'K'; current: number; target: number }[]
  estimatedCost: number
  organicAlternatives: string[]
  tips: string[]
}

export interface MarketPrice {
  id: string
  crop: string
  variety: string
  market: string
  unit: string
  price: number
  previousPrice: number
  minPrice: number
  maxPrice: number
  arrivalsTonnes: number
  category: 'Cereals' | 'Pulses' | 'Vegetables' | 'Oilseeds' | 'Cash Crops'
}

export interface PriceHistoryPoint {
  date: string
  price: number
}
