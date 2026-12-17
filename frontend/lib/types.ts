export type WeatherCondition = 'sunny' | 'partly-cloudy' | 'cloudy' | 'rain' | 'storm'

export interface CurrentWeather {
  location: string
  temperature: number
  feelsLike: number
  condition: WeatherCondition
  description: string
  humidity: number
  windSpeed: number
  rainfall: number
  uvIndex: number
  pressure: number
  sunrise: string
  sunset: string
  updatedAt: string
}

export interface DailyForecast {
  day: string
  date: string
  condition: WeatherCondition
  high: number
  low: number
  rainChance: number
  humidity: number
  wind: number
}

export interface HourlyForecast {
  time: string
  temperature: number
  rainChance: number
}

export interface WeatherData {
  current: CurrentWeather
  daily: DailyForecast[]
  hourly: HourlyForecast[]
  advisory: string
}

export type AlertSeverity = 'info' | 'warning' | 'critical'

export interface FarmAlert {
  id: string
  title: string
  description: string
  severity: AlertSeverity
  time: string
}

export interface OverviewStat {
  id: string
  label: string
  value: string
  change: number
  hint: string
}

export interface CropField {
  id: string
  crop: string
  field: string
  areaAcres: number
  stage: string
  health: number
  daysToHarvest: number
}

export interface YieldPoint {
  month: string
  wheat: number
  rice: number
  maize: number
}

export interface DashboardData {
  farmerName: string
  stats: OverviewStat[]
  alerts: FarmAlert[]
  fields: CropField[]
  yieldTrend: YieldPoint[]
}

export type SoilType = 'Alluvial' | 'Black' | 'Red' | 'Laterite' | 'Sandy' | 'Clay' | 'Loamy'

export interface CropRecommendationInput {
  soilType: SoilType
  nitrogen: number
  phosphorus: number
  potassium: number
  temperature: number
  humidity: number
  ph: number
  rainfall: number
}

export interface CropSuggestion {
  crop: string
  confidence: number
  season: string
  expectedYield: string
  waterNeed: 'Low' | 'Medium' | 'High'
  reason: string
}

export interface CropRecommendationResult {
  suggestions: CropSuggestion[]
  soilHealthScore: number
  notes: string[]
}

export interface DiseaseDetectionResult {
  disease: string
  plant: string
  confidence: number
  severity: 'Healthy' | 'Mild' | 'Moderate' | 'Severe'
  description: string
  symptoms: string[]
  treatment: string[]
  prevention: string[]
  alternatives: { name: string; confidence: number }[]
}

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

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  createdAt: string
}
