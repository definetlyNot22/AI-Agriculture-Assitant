import type {
  DashboardData,
  MarketPrice,
  PriceHistoryPoint,
  WeatherData,
} from '@/lib/types'

export const weatherData: WeatherData = {
  current: {
    location: 'Nashik, Maharashtra',
    temperature: 27,
    feelsLike: 29,
    condition: 'partly-cloudy',
    description: 'Partly cloudy with light breeze',
    humidity: 64,
    windSpeed: 12,
    rainfall: 2.4,
    uvIndex: 6,
    pressure: 1012,
    sunrise: '06:58',
    sunset: '17:54',
    updatedAt: '10 min ago',
  },
  daily: [
    { day: 'Today', date: 'Dec 17', condition: 'partly-cloudy', high: 29, low: 16, rainChance: 10, humidity: 64, wind: 12 },
    { day: 'Fri', date: 'Dec 18', condition: 'sunny', high: 30, low: 15, rainChance: 5, humidity: 58, wind: 10 },
    { day: 'Sat', date: 'Dec 19', condition: 'cloudy', high: 27, low: 17, rainChance: 30, humidity: 70, wind: 14 },
    { day: 'Sun', date: 'Dec 20', condition: 'rain', high: 24, low: 18, rainChance: 75, humidity: 86, wind: 18 },
    { day: 'Mon', date: 'Dec 21', condition: 'storm', high: 23, low: 17, rainChance: 85, humidity: 90, wind: 26 },
    { day: 'Tue', date: 'Dec 22', condition: 'rain', high: 25, low: 16, rainChance: 55, humidity: 78, wind: 15 },
    { day: 'Wed', date: 'Dec 23', condition: 'sunny', high: 28, low: 14, rainChance: 10, humidity: 60, wind: 9 },
  ],
  hourly: [
    { time: '06:00', temperature: 16, rainChance: 5 },
    { time: '08:00', temperature: 19, rainChance: 5 },
    { time: '10:00', temperature: 23, rainChance: 10 },
    { time: '12:00', temperature: 27, rainChance: 10 },
    { time: '14:00', temperature: 29, rainChance: 15 },
    { time: '16:00', temperature: 27, rainChance: 20 },
    { time: '18:00', temperature: 23, rainChance: 15 },
    { time: '20:00', temperature: 20, rainChance: 10 },
    { time: '22:00', temperature: 18, rainChance: 5 },
  ],
  advisory:
    'Heavy rain expected Sun–Mon. Complete pesticide spraying and harvest mature vegetables by Saturday evening. Ensure field drainage channels are clear.',
}

export const dashboardData: DashboardData = {
  farmerName: 'Ramesh',
  stats: [
    { id: 'area', label: 'Total cultivated area', value: '42.5 acres', change: 4.2, hint: 'vs last season' },
    { id: 'yield', label: 'Expected yield', value: '186 t', change: 8.6, hint: 'projected this season' },
    { id: 'health', label: 'Average crop health', value: '87%', change: -2.1, hint: 'from satellite NDVI' },
    { id: 'revenue', label: 'Est. revenue', value: '₹18.4L', change: 12.3, hint: 'at current mandi prices' },
  ],
  alerts: [
    {
      id: 'a1',
      title: 'Heavy rainfall forecast',
      description: '75–85% chance of rain on Sun–Mon. Postpone urea top-dressing on Field B.',
      severity: 'critical',
      time: '1h ago',
    },
    {
      id: 'a2',
      title: 'Aphid risk rising — Wheat',
      description: 'Humidity above 80% expected. Scout Field A for aphid colonies on flag leaves.',
      severity: 'warning',
      time: '3h ago',
    },
    {
      id: 'a3',
      title: 'Onion prices up 6.8%',
      description: 'Lasalgaon mandi rates reached ₹2,450/qtl. Good window to sell stored stock.',
      severity: 'info',
      time: '5h ago',
    },
    {
      id: 'a4',
      title: 'Irrigation scheduled',
      description: 'Drip irrigation for Field C (Tomato) set for tomorrow 06:30, 45 minutes.',
      severity: 'info',
      time: 'Yesterday',
    },
  ],
  fields: [
    { id: 'f1', crop: 'Wheat', field: 'Field A', areaAcres: 14, stage: 'Tillering', health: 91, daysToHarvest: 92 },
    { id: 'f2', crop: 'Onion', field: 'Field B', areaAcres: 10.5, stage: 'Bulb formation', health: 84, daysToHarvest: 48 },
    { id: 'f3', crop: 'Tomato', field: 'Field C', areaAcres: 6, stage: 'Flowering', health: 76, daysToHarvest: 35 },
    { id: 'f4', crop: 'Chickpea', field: 'Field D', areaAcres: 12, stage: 'Vegetative', health: 94, daysToHarvest: 81 },
  ],
  yieldTrend: [
    { month: 'Jul', wheat: 0, rice: 3.2, maize: 2.1 },
    { month: 'Aug', wheat: 0, rice: 3.6, maize: 2.6 },
    { month: 'Sep', wheat: 0, rice: 4.1, maize: 3.4 },
    { month: 'Oct', wheat: 1.2, rice: 4.4, maize: 3.9 },
    { month: 'Nov', wheat: 2.1, rice: 3.8, maize: 3.1 },
    { month: 'Dec', wheat: 2.9, rice: 2.6, maize: 2.4 },
  ],
}

export const marketPrices: MarketPrice[] = [
  { id: 'm1', crop: 'Wheat', variety: 'Lokwan', market: 'Indore', unit: 'qtl', price: 2780, previousPrice: 2725, minPrice: 2610, maxPrice: 2940, arrivalsTonnes: 1840, category: 'Cereals' },
  { id: 'm2', crop: 'Rice', variety: 'Basmati 1121', market: 'Karnal', unit: 'qtl', price: 4320, previousPrice: 4390, minPrice: 4150, maxPrice: 4510, arrivalsTonnes: 960, category: 'Cereals' },
  { id: 'm3', crop: 'Maize', variety: 'Yellow', market: 'Davangere', unit: 'qtl', price: 2160, previousPrice: 2140, minPrice: 2050, maxPrice: 2240, arrivalsTonnes: 1320, category: 'Cereals' },
  { id: 'm4', crop: 'Onion', variety: 'Red', market: 'Lasalgaon', unit: 'qtl', price: 2450, previousPrice: 2294, minPrice: 1900, maxPrice: 2710, arrivalsTonnes: 2150, category: 'Vegetables' },
  { id: 'm5', crop: 'Tomato', variety: 'Hybrid', market: 'Kolar', unit: 'qtl', price: 1680, previousPrice: 1860, minPrice: 1200, maxPrice: 2100, arrivalsTonnes: 740, category: 'Vegetables' },
  { id: 'm6', crop: 'Potato', variety: 'Jyoti', market: 'Agra', unit: 'qtl', price: 1240, previousPrice: 1225, minPrice: 1100, maxPrice: 1380, arrivalsTonnes: 1980, category: 'Vegetables' },
  { id: 'm7', crop: 'Chickpea', variety: 'Desi', market: 'Latur', unit: 'qtl', price: 5640, previousPrice: 5580, minPrice: 5420, maxPrice: 5810, arrivalsTonnes: 410, category: 'Pulses' },
  { id: 'm8', crop: 'Tur (Arhar)', variety: 'FAQ', market: 'Gulbarga', unit: 'qtl', price: 7120, previousPrice: 7260, minPrice: 6900, maxPrice: 7350, arrivalsTonnes: 280, category: 'Pulses' },
  { id: 'm9', crop: 'Soybean', variety: 'Yellow', market: 'Indore', unit: 'qtl', price: 4480, previousPrice: 4410, minPrice: 4300, maxPrice: 4620, arrivalsTonnes: 1130, category: 'Oilseeds' },
  { id: 'm10', crop: 'Mustard', variety: 'Black', market: 'Jaipur', unit: 'qtl', price: 5820, previousPrice: 5860, minPrice: 5650, maxPrice: 5990, arrivalsTonnes: 520, category: 'Oilseeds' },
  { id: 'm11', crop: 'Cotton', variety: 'Shankar-6', market: 'Rajkot', unit: 'qtl', price: 7240, previousPrice: 7105, minPrice: 6980, maxPrice: 7410, arrivalsTonnes: 890, category: 'Cash Crops' },
  { id: 'm12', crop: 'Sugarcane', variety: 'Co 86032', market: 'Kolhapur', unit: 'qtl', price: 340, previousPrice: 340, minPrice: 330, maxPrice: 350, arrivalsTonnes: 5200, category: 'Cash Crops' },
]

const historyBase: Record<string, number[]> = {
  m1: [2610, 2640, 2655, 2690, 2700, 2685, 2710, 2725, 2740, 2730, 2760, 2780],
  m2: [4180, 4220, 4260, 4310, 4350, 4400, 4420, 4380, 4370, 4390, 4350, 4320],
  m4: [1720, 1810, 1950, 2080, 2010, 2140, 2200, 2180, 2260, 2294, 2380, 2450],
  m5: [2240, 2180, 2100, 2050, 1980, 2010, 1940, 1900, 1880, 1860, 1720, 1680],
}

export function getPriceHistory(id: string): PriceHistoryPoint[] {
  const item = marketPrices.find((m) => m.id === id) ?? marketPrices[0]
  const series =
    historyBase[id] ??
    Array.from({ length: 12 }, (_, i) => {
      const wobble = Math.sin(i * 1.3 + item.price) * 0.03
      const drift = ((i - 11) / 11) * (item.price - item.previousPrice) * 2
      return Math.round(item.price * (1 + wobble) + drift)
    })
  const weeks = ['Sep 28', 'Oct 5', 'Oct 12', 'Oct 19', 'Oct 26', 'Nov 2', 'Nov 9', 'Nov 16', 'Nov 23', 'Nov 30', 'Dec 7', 'Dec 14']
  return series.map((price, i) => ({ date: weeks[i], price }))
}
