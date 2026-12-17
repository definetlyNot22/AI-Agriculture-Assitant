import {
  Bot,
  CloudSun,
  FlaskConical,
  LayoutDashboard,
  ScanLine,
  Sprout,
  TrendingUp,
  UserCog,
} from 'lucide-react'

export const navItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/crop-recommendation', label: 'Crop Recommendation', icon: Sprout },
  { href: '/disease-detection', label: 'Disease Detection', icon: ScanLine },
  { href: '/weather', label: 'Weather Forecast', icon: CloudSun },
  { href: '/assistant', label: 'AI Assistant', icon: Bot },
  { href: '/fertilizer', label: 'Fertilizer Advisor', icon: FlaskConical },
  { href: '/market-prices', label: 'Market Prices', icon: TrendingUp },
  { href: '/profile', label: 'Profile & Settings', icon: UserCog },
] as const
