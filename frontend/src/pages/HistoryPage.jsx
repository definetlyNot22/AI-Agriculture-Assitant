import { useEffect, useState } from 'react';
import { History, ScanSearch, Wheat, CloudSun, MessageSquareText } from 'lucide-react';
import { historyApi, extractApiError } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertBanner from '../components/AlertBanner';
import EmptyState from '../components/EmptyState';

export default function HistoryPage() {
  const [history, setHistory] = useState(null);
  const [activeTab, setActiveTab] = useState('disease');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    historyApi
      .get()
      .then((res) => setHistory(res))
      .catch((err) => setError(extractApiError(err, 'Unable to load reports history.')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading your reports and history..." size="lg" />;
  if (error) return <AlertBanner type="error">{error}</AlertBanner>;

  const tabs = [
    { id: 'disease', label: `Disease Scans (${history.disease_reports.length})`, icon: ScanSearch },
    { id: 'crop', label: `Crop Plans (${history.crop_recommendations.length})`, icon: Wheat },
    { id: 'weather', label: `Weather Logs (${history.weather_reports.length})`, icon: CloudSun },
    { id: 'chat', label: `AI Chats (${history.chat_history.length})`, icon: MessageSquareText },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">History & Reports</h1>
        <p className="text-sm text-slate-600 mt-1">
          Complete audit log of your leaf disease scans, soil crop recommendations, weather checks, and chatbot Q&A.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition ${
                active
                  ? 'bg-agri-700 text-white shadow-sm'
                  : 'bg-white border border-emerald-100 text-slate-700 hover:bg-agri-50'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'disease' && (
        <div className="card p-5">
          {history.disease_reports.length === 0 ? (
            <EmptyState
              icon={History}
              title="No disease scan history"
              description="Uploaded leaf scans will appear here with confidence scores and guidance."
            />
          ) : (
            <div className="space-y-3">
              {history.disease_reports.map((r) => (
                <div key={r.id} className="rounded-xl border border-slate-100 p-4 bg-slate-50/60">
                  <div className="flex flex-wrap justify-between gap-2">
                    <p className="font-bold text-slate-900">
                      {r.crop_name} — {r.predicted_disease} ({(r.confidence * 100).toFixed(1)}%)
                    </p>
                    <span className="text-xs text-slate-500">
                      {new Date(r.created_at).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">Image: {r.image_filename}</p>
                  {r.quality_warning && (
                    <p className="text-xs text-amber-800 mt-1">Warning: {r.quality_warning}</p>
                  )}
                  <p className="text-xs text-slate-700 mt-2 whitespace-pre-line">{r.guidance}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'crop' && (
        <div className="card p-5">
          {history.crop_recommendations.length === 0 ? (
            <EmptyState
              icon={Wheat}
              title="No crop recommendations yet"
              description="Your soil & climate recommendation runs will be logged here."
            />
          ) : (
            <div className="space-y-3">
              {history.crop_recommendations.map((c) => (
                <div key={c.id} className="rounded-xl border border-slate-100 p-4 bg-slate-50/60">
                  <div className="flex flex-wrap justify-between gap-2">
                    <p className="font-bold text-agri-800 capitalize">
                      {c.recommended_crop} ({(c.confidence * 100).toFixed(1)}% match)
                    </p>
                    <span className="text-xs text-slate-500">
                      {new Date(c.created_at).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    N: {c.nitrogen} | P: {c.phosphorus} | K: {c.potassium} | pH: {c.ph} | Temp: {c.temperature}°C | Humidity: {c.humidity}% | Rain: {c.rainfall} mm
                  </p>
                  <p className="text-xs text-slate-700 mt-2">{c.cultivation_guidance}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'weather' && (
        <div className="card p-5">
          {history.weather_reports.length === 0 ? (
            <EmptyState
              icon={CloudSun}
              title="No weather logs yet"
              description="Locations you check on the Weather page will appear here."
            />
          ) : (
            <div className="space-y-3">
              {history.weather_reports.map((w) => (
                <div key={w.id} className="rounded-xl border border-slate-100 p-4 bg-slate-50/60">
                  <div className="flex flex-wrap justify-between gap-2">
                    <p className="font-bold text-slate-900">
                      {w.location} — {w.temperature_c}°C ({w.condition_text})
                    </p>
                    <span className="text-xs text-slate-500">
                      {new Date(w.fetched_at).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    Humidity: {w.humidity}% | Rainfall: {w.rainfall_mm} mm | Provider: {w.provider}
                  </p>
                  <p className="text-xs text-slate-700 mt-2">{w.advisory}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'chat' && (
        <div className="card p-5">
          {history.chat_history.length === 0 ? (
            <EmptyState
              icon={MessageSquareText}
              title="No chat history yet"
              description="Questions asked in the AI Farming Chatbot will appear here."
            />
          ) : (
            <div className="space-y-3">
              {history.chat_history.map((ch) => (
                <div key={ch.id} className="rounded-xl border border-slate-100 p-4 bg-slate-50/60 space-y-2">
                  <div className="flex flex-wrap justify-between gap-2">
                    <p className="font-bold text-slate-900">Q: {ch.user_message}</p>
                    <span className="text-xs text-slate-500">
                      {new Date(ch.created_at).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 whitespace-pre-line">{ch.bot_response}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
