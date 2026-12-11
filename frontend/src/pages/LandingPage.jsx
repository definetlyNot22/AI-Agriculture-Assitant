import { Link } from 'react-router-dom';
import {
  Sprout,
  ScanSearch,
  Wheat,
  CloudSun,
  MessageSquareText,
  ShieldCheck,
  ArrowRight,
  BarChart3,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const FEATURES = [
  {
    icon: ScanSearch,
    title: 'Plant Disease Detection',
    description:
      'Upload leaf photos (JPG/PNG) for MobileNetV2 transfer-learning classification with blur/light checks and confidence warnings.',
  },
  {
    icon: Wheat,
    title: 'Crop Recommendation',
    description:
      'Analyze Nitrogen, Phosphorus, Potassium, pH, temperature, humidity, and rainfall with a Random Forest model.',
  },
  {
    icon: CloudSun,
    title: 'Live Weather Advisories',
    description:
      'Fetch real-time local conditions and 5-day forecasts paired with actionable spraying and irrigation advisories.',
  },
  {
    icon: MessageSquareText,
    title: 'AI Farming Chatbot (RAG)',
    description:
      'Ask questions about soil, pests, irrigation, and fertilizers—grounded in curated agricultural extension guides.',
  },
];

export default function LandingPage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-gradient-to-b from-agri-50 via-white to-agri-50/40 text-slate-800">
      {/* Top Bar */}
      <header className="border-b border-emerald-100 bg-white/80 backdrop-blur sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 font-extrabold text-agri-900 text-lg">
            <div className="h-9 w-9 rounded-xl bg-agri-700 text-white flex items-center justify-center">
              <Sprout className="h-5 w-5" />
            </div>
            <span>Smart Agriculture Assistant</span>
          </Link>
          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link to="/dashboard" className="btn-primary">
                Go to Dashboard <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-secondary">
                  Sign In
                </Link>
                <Link to="/register" className="btn-primary">
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-16 lg:pt-20 lg:pb-24">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-agri-100 text-agri-800 text-xs font-semibold mb-4">
              <ShieldCheck className="h-4 w-4" />
              AI & Machine Learning Decision Support for Farmers
            </span>
            <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight">
              Smarter Crop Care, Backed by{' '}
              <span className="text-agri-700">Real Agronomic AI</span>
            </h1>
            <p className="mt-5 text-lg text-slate-600 leading-relaxed">
              Detect leaf diseases early, match soil NPK and weather patterns to suitable crops,
              monitor live forecasts, and get plain-language farming guidance in one unified platform.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to={isAuthenticated ? '/dashboard' : '/register'}
                className="btn-primary px-6 py-3 text-base"
              >
                {isAuthenticated ? 'Open Farmer Dashboard' : 'Create Free Farmer Account'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/login" className="btn-secondary px-6 py-3 text-base">
                Sign In to Your Farm
              </Link>
            </div>
            <p className="mt-4 text-xs text-slate-500">
              Transparent ML confidence scores, uncertainty warnings on unclear photos, and live weather API integration.
            </p>
          </div>

          {/* Feature Preview Panel */}
          <div className="card p-6 sm:p-8 bg-gradient-to-br from-white to-agri-50/70">
            <div className="flex items-center justify-between pb-4 border-b border-emerald-100">
              <div className="flex items-center gap-2 text-agri-800 font-bold">
                <BarChart3 className="h-5 w-5" />
                <span>Platform Capabilities</span>
              </div>
              <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-100 text-agri-800">
                Full-Stack ML
              </span>
            </div>
            <div className="mt-5 grid sm:grid-cols-2 gap-4">
              {FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <div
                    key={feat.title}
                    className="rounded-xl border border-emerald-100 bg-white p-4 shadow-sm"
                  >
                    <div className="h-9 w-9 rounded-lg bg-agri-100 text-agri-700 flex items-center justify-center mb-3">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">{feat.title}</h3>
                    <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                      {feat.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-emerald-100 bg-white py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>Smart Agriculture Assistant — AI/ML Decision Support Platform</span>
          <span>Always confirm critical field treatments with your local agricultural extension office.</span>
        </div>
      </footer>
    </div>
  );
}
