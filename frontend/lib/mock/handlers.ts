import type {
  CropRecommendationInput,
  CropRecommendationResult,
  CropSuggestion,
  DiseaseDetectionResult,
  FertilizerInput,
  FertilizerRecommendationResult,
} from '@/lib/types'

interface CropProfile {
  crop: string
  n: [number, number]
  p: [number, number]
  k: [number, number]
  temp: [number, number]
  humidity: [number, number]
  ph: [number, number]
  rain: [number, number]
  soils: string[]
  season: string
  expectedYield: string
  waterNeed: CropSuggestion['waterNeed']
}

const cropProfiles: CropProfile[] = [
  { crop: 'Rice', n: [60, 100], p: [35, 60], k: [35, 45], temp: [20, 30], humidity: [75, 90], ph: [5.5, 7], rain: [180, 300], soils: ['Alluvial', 'Clay', 'Loamy'], season: 'Kharif', expectedYield: '22–28 qtl/acre', waterNeed: 'High' },
  { crop: 'Wheat', n: [80, 120], p: [40, 60], k: [30, 50], temp: [12, 25], humidity: [50, 70], ph: [6, 7.5], rain: [50, 100], soils: ['Alluvial', 'Loamy', 'Black'], season: 'Rabi', expectedYield: '18–22 qtl/acre', waterNeed: 'Medium' },
  { crop: 'Maize', n: [60, 100], p: [35, 60], k: [15, 25], temp: [18, 27], humidity: [55, 75], ph: [5.5, 7.5], rain: [60, 110], soils: ['Alluvial', 'Loamy', 'Red'], season: 'Kharif / Rabi', expectedYield: '25–32 qtl/acre', waterNeed: 'Medium' },
  { crop: 'Chickpea', n: [20, 60], p: [55, 80], k: [75, 85], temp: [17, 21], humidity: [14, 25], ph: [6, 8.5], rain: [60, 95], soils: ['Black', 'Loamy', 'Sandy'], season: 'Rabi', expectedYield: '7–10 qtl/acre', waterNeed: 'Low' },
  { crop: 'Cotton', n: [100, 140], p: [35, 60], k: [15, 25], temp: [22, 26], humidity: [75, 85], ph: [5.8, 8], rain: [60, 100], soils: ['Black', 'Alluvial'], season: 'Kharif', expectedYield: '8–12 qtl/acre', waterNeed: 'Medium' },
  { crop: 'Groundnut', n: [15, 40], p: [40, 70], k: [30, 50], temp: [24, 32], humidity: [50, 70], ph: [6, 7], rain: [50, 125], soils: ['Sandy', 'Red', 'Loamy'], season: 'Kharif', expectedYield: '10–14 qtl/acre', waterNeed: 'Low' },
  { crop: 'Sugarcane', n: [120, 180], p: [50, 80], k: [60, 100], temp: [21, 32], humidity: [65, 85], ph: [6.5, 7.5], rain: [150, 250], soils: ['Alluvial', 'Black', 'Loamy'], season: 'Annual', expectedYield: '320–400 qtl/acre', waterNeed: 'High' },
  { crop: 'Tea', n: [80, 120], p: [20, 40], k: [30, 60], temp: [18, 28], humidity: [70, 90], ph: [4.5, 5.5], rain: [150, 300], soils: ['Laterite', 'Red'], season: 'Perennial', expectedYield: '8–10 qtl/acre', waterNeed: 'High' },
]

function rangeScore(value: number, [min, max]: [number, number]) {
  if (value >= min && value <= max) return 1
  const span = Math.max(max - min, 1)
  const distance = value < min ? min - value : value - max
  return Math.max(0, 1 - distance / (span * 1.5))
}

export function mockRecommendCrop(input: CropRecommendationInput): CropRecommendationResult {
  const scored = cropProfiles
    .map((p) => {
      const parts = [
        rangeScore(input.nitrogen, p.n),
        rangeScore(input.phosphorus, p.p),
        rangeScore(input.potassium, p.k),
        rangeScore(input.temperature, p.temp) * 1.3,
        rangeScore(input.humidity, p.humidity),
        rangeScore(input.ph, p.ph) * 1.2,
        rangeScore(input.rainfall, p.rain),
        p.soils.includes(input.soilType) ? 1.2 : 0.4,
      ]
      const score = parts.reduce((a, b) => a + b, 0) / 8.7
      return { profile: p, score }
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)

  const suggestions: CropSuggestion[] = scored.map(({ profile, score }) => ({
    crop: profile.crop,
    confidence: Math.min(98, Math.round(score * 100)),
    season: profile.season,
    expectedYield: profile.expectedYield,
    waterNeed: profile.waterNeed,
    reason: `${profile.soils.includes(input.soilType) ? `${input.soilType} soil is well suited` : `Adaptable to ${input.soilType.toLowerCase()} soil`}; thrives at ${profile.temp[0]}–${profile.temp[1]}°C and pH ${profile.ph[0]}–${profile.ph[1]}.`,
  }))

  const notes: string[] = []
  if (input.ph < 5.5) notes.push('Soil is acidic — consider applying agricultural lime (1–2 t/acre).')
  if (input.ph > 8) notes.push('Soil is alkaline — gypsum and organic matter can help lower pH.')
  if (input.nitrogen < 40) notes.push('Low nitrogen — plan a basal dose of urea or well-rotted FYM.')
  if (input.potassium < 20) notes.push('Potassium is low — MOP application will improve grain filling.')
  if (notes.length === 0) notes.push('Soil nutrient levels are balanced for most field crops.')

  const soilHealthScore = Math.round(
    (rangeScore(input.ph, [6, 7.5]) * 40 +
      rangeScore(input.nitrogen, [50, 120]) * 20 +
      rangeScore(input.phosphorus, [30, 70]) * 20 +
      rangeScore(input.potassium, [30, 80]) * 20),
  )

  return { suggestions, soilHealthScore, notes }
}

const diseaseLibrary: DiseaseDetectionResult[] = [
  {
    disease: 'Early Blight',
    plant: 'Tomato',
    confidence: 94.2,
    severity: 'Moderate',
    description:
      'A fungal disease caused by Alternaria solani. It produces dark lesions with concentric rings, usually starting on older, lower leaves and moving upward.',
    symptoms: [
      'Brown spots with concentric "target" rings on lower leaves',
      'Yellow halo surrounding lesions',
      'Premature leaf drop reducing canopy cover',
    ],
    treatment: [
      'Spray Mancozeb 75% WP at 2 g/L of water every 7–10 days',
      'Alternatively use Chlorothalonil or Azoxystrobin as per label',
      'Remove and destroy heavily infected lower leaves',
    ],
    prevention: [
      'Rotate with non-solanaceous crops for 2–3 years',
      'Use drip irrigation to keep foliage dry',
      'Mulch around plants to prevent soil splash',
    ],
    alternatives: [
      { name: 'Septoria Leaf Spot', confidence: 3.6 },
      { name: 'Late Blight', confidence: 1.4 },
    ],
  },
  {
    disease: 'Leaf Rust',
    plant: 'Wheat',
    confidence: 89.7,
    severity: 'Mild',
    description:
      'Caused by Puccinia triticina, leaf rust forms small orange-brown pustules on leaves and spreads rapidly in cool, humid weather.',
    symptoms: [
      'Small, round orange-brown pustules on upper leaf surface',
      'Powdery spores rub off on fingers',
      'Leaves yellow and dry in severe infections',
    ],
    treatment: [
      'Apply Propiconazole 25% EC at 1 mL/L of water',
      'Repeat after 15 days if pustules continue to appear',
    ],
    prevention: [
      'Sow rust-resistant varieties (e.g. HD 3086, DBW 187)',
      'Avoid excessive nitrogen application',
      'Timely sowing to escape peak infection period',
    ],
    alternatives: [
      { name: 'Stripe Rust', confidence: 7.1 },
      { name: 'Healthy', confidence: 3.2 },
    ],
  },
]

export function mockDetectDisease(fileName: string): DiseaseDetectionResult {
  const index = fileName.toLowerCase().includes('wheat') ? 1 : 0
  return diseaseLibrary[index]
}

const cropTargets: Record<string, { n: number; p: number; k: number }> = {
  Wheat: { n: 120, p: 60, k: 40 },
  Rice: { n: 100, p: 50, k: 50 },
  Maize: { n: 120, p: 60, k: 40 },
  Cotton: { n: 150, p: 60, k: 60 },
  Sugarcane: { n: 250, p: 115, k: 115 },
  Tomato: { n: 100, p: 60, k: 60 },
  Potato: { n: 150, p: 80, k: 100 },
  Chickpea: { n: 20, p: 50, k: 20 },
  Onion: { n: 100, p: 50, k: 50 },
}

export const fertilizerCrops = Object.keys(cropTargets)

export function mockRecommendFertilizer(input: FertilizerInput): FertilizerRecommendationResult {
  const target = cropTargets[input.crop] ?? cropTargets.Wheat
  const gapN = Math.max(0, target.n - input.nitrogen)
  const gapP = Math.max(0, target.p - input.phosphorus)
  const gapK = Math.max(0, target.k - input.potassium)
  const area = Math.max(input.areaAcres, 0.1)

  const dapKg = Math.round(((gapP / 0.46) * area) / 2.47)
  const nFromDap = dapKg * 0.18
  const ureaKg = Math.max(0, Math.round(((gapN * area) / 2.47 - nFromDap) / 0.46))
  const mopKg = Math.round(((gapK / 0.6) * area) / 2.47)

  const products = [
    { name: 'Urea', npk: '46-0-0', quantityKg: ureaKg, timing: 'Split: 50% basal, 25% at tillering, 25% at flowering', method: 'Broadcast & incorporate', gap: gapN, price: 5.6 },
    { name: 'DAP', npk: '18-46-0', quantityKg: dapKg, timing: 'Full dose at sowing (basal)', method: 'Band placement near seed row', gap: gapP, price: 27 },
    { name: 'MOP (Muriate of Potash)', npk: '0-0-60', quantityKg: mopKg, timing: 'Basal, before final ploughing', method: 'Broadcast & mix into soil', gap: gapK, price: 34 },
  ].sort((a, b) => b.gap - a.gap)

  const [primary, ...rest] = products.map(({ gap: _gap, price: _price, ...p }) => p)
  const estimatedCost = Math.round(products.reduce((sum, p) => sum + p.quantityKg * p.price, 0))

  const tips = [
    input.moisture < 30
      ? 'Soil moisture is low — irrigate lightly before applying fertilizer to avoid nutrient burn.'
      : 'Soil moisture is adequate for fertilizer application.',
    'Avoid applying urea before forecast heavy rain to prevent leaching losses.',
    'Get a soil test every 2–3 seasons to fine-tune doses.',
  ]

  return {
    primary,
    supplementary: rest.filter((p) => p.quantityKg > 0),
    nutrientGap: [
      { nutrient: 'N', current: input.nitrogen, target: target.n },
      { nutrient: 'P', current: input.phosphorus, target: target.p },
      { nutrient: 'K', current: input.potassium, target: target.k },
    ],
    estimatedCost,
    organicAlternatives: [
      `Farmyard manure: ${Math.round(4 * area)} t applied 3–4 weeks before sowing`,
      'Vermicompost at 1 t/acre to boost microbial activity',
      'Neem-coated urea to reduce nitrogen loss by 10–15%',
    ],
    tips,
  }
}

const chatKnowledge: { keywords: string[]; answer: string }[] = [
  {
    keywords: ['yellow', 'yellowing'],
    answer:
      'Yellowing leaves usually point to one of three causes:\n\n1. **Nitrogen deficiency** — older, lower leaves turn pale yellow first. Apply 20–25 kg urea/acre as a top-dressing.\n2. **Waterlogging** — roots can\'t breathe. Improve drainage and pause irrigation.\n3. **Iron or zinc deficiency** — yellowing between veins on new leaves. A foliar spray of 0.5% ZnSO₄ or FeSO₄ helps.\n\nCould you tell me the crop and whether the yellowing starts on old or new leaves?',
  },
  {
    keywords: ['aphid', 'pest', 'insect'],
    answer:
      'For aphids, start with low-cost controls:\n\n- Spray **neem oil (1500 ppm) at 5 mL/L** with a few drops of soap, in the evening.\n- Install **yellow sticky traps** at 10–12 per acre to monitor populations.\n- If colonies exceed ~10 aphids per tiller, use **Imidacloprid 17.8 SL at 0.3 mL/L**.\n\nAvoid spraying during flowering hours to protect pollinators.',
  },
  {
    keywords: ['irrigat', 'water'],
    answer:
      'With rain expected on Sunday and Monday in your area, I\'d recommend **skipping irrigation until Tuesday**. For wheat at tillering, the critical irrigation stages are:\n\n- Crown root initiation (20–25 DAS)\n- Tillering (40–45 DAS)\n- Jointing, flowering and milk stage\n\nCheck soil moisture at 10 cm depth — if it forms a ball when squeezed, you can wait.',
  },
  {
    keywords: ['price', 'sell', 'market'],
    answer:
      'Current mandi trends:\n\n- **Onion** at Lasalgaon is up 6.8% to ₹2,450/qtl — a good selling window.\n- **Tomato** at Kolar is down 9.7% due to high arrivals — consider holding if you have cold storage.\n- **Wheat** is steady at ₹2,780/qtl in Indore, above MSP.\n\nYou can see full details on the Market Prices page.',
  },
  {
    keywords: ['fertilizer', 'urea', 'npk', 'dap'],
    answer:
      'For balanced nutrition, a typical wheat schedule per acre is:\n\n- **Basal:** 50 kg DAP + 20 kg MOP + 25 kg urea\n- **First irrigation (~21 DAS):** 35 kg urea\n- **Second irrigation (~45 DAS):** 25 kg urea\n\nFor precise doses based on your soil test, try the Fertilizer Recommendation tool.',
  },
]

export function mockChatReply(message: string): string {
  const lower = message.toLowerCase()
  const match = chatKnowledge.find((k) => k.keywords.some((kw) => lower.includes(kw)))
  if (match) return match.answer
  return 'That\'s a good question. Based on your farm profile (Nashik, 42.5 acres — wheat, onion, tomato and chickpea), here\'s what I\'d suggest:\n\n- Keep monitoring the **rain forecast for Sun–Mon** before any spraying or fertilizer application.\n- Your **tomato field (76% health)** needs attention — scout for early blight and whiteflies.\n- Share a photo on the Disease Detection page if you notice spots or wilting.\n\nCan you share more details such as the crop, its growth stage and what you\'re observing?'
}
