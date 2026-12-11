import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ScanSearch,
  CheckCircle2,
  AlertTriangle,
  Wheat,
  CloudSun,
  MessageSquareText,
  ArrowRight,
  Activity,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { dashboardApi, extractApiError } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import StatCard from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertBanner from '../components/AlertBanner';
import EmptyState from '../components/EmptyState';

const PIE_COLORS = ['#15803d', '#f59e0b', '#0284c7', '#ef4444', '#6366f1', '#14b8a6'];

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    dashboardApi
      .get()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Failed to load dashboard data.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <LoadingSpinner label="Loading your farm analytics..." size="lg" />;
  if (error) return <AlertBanner type="error" title="Dashboard Error">{error}</AlertBanner>;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome back, {user?.full_name || 'Farmer'}
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Live summary of your plant health scans, crop plans, weather checks, and AI chats.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/disease-detection" className="btn-primary">
            <ScanSearch className="h-4 w-4" /> Scan Leaf
          </Link>
          <Link to="/crop-recommendation" className="btn-secondary">
            <Wheat className="h-4 w-4" /> Recommend Crop
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Disease Scans"
          value={data.total_disease_scans}
          subtitle="All uploaded leaf diagnostics"
          icon={ScanSearch}
          tone="green"
        />
        <StatCard
          title="Healthy Plant Reports"
          value={data.healthy_scans}
          subtitle={`${data.diseased_or_uncertain_scans} flagged for attention/review`}
          icon={CheckCircle2}
          tone="green"
        />
        <StatCard
          title="Crop Recommendations"
          value={data.total_crop_recommendations}
          subtitle="Soil & climate evaluations"
          icon={Wheat}
          tone="amber"
        />
        <StatCard
          title="AI Assistant Queries"
          value={data.total_chat_queries}
          subtitle="RAG-grounded farming answers"
          icon={MessageSquareText}
          tone="sky"
        />
      </div>

      {/* Weather Snapshot & Farming Insights */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="card p-5 lg:col-span-1">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-slate-900 flex items-center gap-2">
              <CloudSun className="h-5 w-5 text-agri-700" />
              Latest Weather Report
            </h2>
            <Link to="/weather" className="text-xs font-semibold text-agri-700 hover:underline">
              Check live
            </Link>
          </div>
          {data.latest_weather ? (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-agri-50 border border-emerald-100">
                <p className="text-xs font-medium text-agri-800">{data.latest_weather.location}</p>
                <div className="flex items-baseline justify-between mt-1">
                  <span className="text-3xl font-extrabold text-slate-900">
                    {data.latest_weather.temperature_c}°C
                  </span>
                  <span className="text-sm font-medium text-slate-700">
                    {data.latest_weather.condition_text}
                  </span>
                </div>
                <div className="mt-2 flex gap-4 text-xs text-slate-600">
                  <span>Humidity: {data.latest_weather.humidity}%</span>
                  <span>Rain: {data.latest_weather.rainfall_mm} mm</span>
                </div>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {data.latest_weather.advisory}
              </p>
            </div>
          ) : (
            <div className="py-6 text-center">
              <p className="text-sm text-slate-500">No weather report fetched yet.</p>
              <Link to="/weather" className="btn-secondary mt-3 text-xs">
                Fetch Local Weather <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>

        <div className="card p-5 lg:col-span-2">
          <h2 className="font-bold text-slate-900 mb-3 flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-600" />
            Farming Insights & Action Items
          </h2>
          <ul className="space-y-2.5">
            {data.insights.map((insight, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 rounded-xl bg-slate-50 border border-slate-100 p-3 text-sm text-slate-700"
              >
                <span className="h-2 w-2 rounded-full bg-agri-600 mt-1.5 shrink-0" />
                <span>{insight}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <h2 className="font-bold text-slate-900 mb-4">Disease Detection Breakdown</h2>
          {data.disease_breakdown.length === 0 ? (
            <EmptyState
              icon={ScanSearch}
              title="No disease scans yet"
              description="Upload a leaf photo to view disease vs. healthy distribution charts."
              action={
                <Link to="/disease-detection" className="btn-primary text-xs">
                  Upload Leaf Photo
                </Link>
              }
            />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.disease_breakdown}
                    dataKey="count"
                    nameKey="label"
                    cx="50%"
                    cy="50%"
                    outerRadius={85}
                    label
                  >
                    {data.disease_breakdown.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card p-5">
          <h2 className="font-bold text-slate-900 mb-4">Recommended Crops Frequency</h2>
          {data.crop_breakdown.length === 0 ? (
            <EmptyState
              icon={Wheat}
              title="No crop recommendations yet"
              description="Submit soil N-P-K and climate parameters to generate crop analytics."
              action={
                <Link to="/crop-recommendation" className="btn-primary text-xs">
                  Analyze Soil Inputs
                </Link>
              }
            />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.crop_breakdown}>
                  <XAxis dataKey="crop" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#15803d" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Recent Activities */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-slate-900 flex items-center gap-2">
            <Activity className="h-5 w-5 text-agri-700" />
            Recent Farm Activities
          </h2>
          <Link to="/history" className="text-xs font-semibold text-agri-700 hover:underline">
            View Full History
          </Link>
        </div>
        {data.recent_activities.length === 0 ? (
          <p className="text-sm text-slate-500 py-4 text-center">
            No recorded activities yet. Try scanning a leaf or recommending a crop!
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {data.recent_activities.map((act, idx) => (
              <div key={`${act.activity_type}-${act.id}-${idx}`} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{act.title}</p>
                  <p className="text-xs text-slate-500">{act.summary}</p>
                </div>
                <span className="text-xs text-slate-400 shrink-0">
                  {new Date(act.timestamp).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
