import { useEffect, useState } from 'react';
import { CloudSun, Search, Droplets, Thermometer, CloudRain, Wind } from 'lucide-react';
import { weatherApi, extractApiError } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import AlertBanner from '../components/AlertBanner';
import LoadingSpinner from '../components/LoadingSpinner';

export default function WeatherPage() {
  const { user } = useAuth();
  const [location, setLocation] = useState(user?.location || '');
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchWeather = async (targetLoc) => {
    if (!targetLoc?.trim()) {
      setError('Enter a city, town, or district name to check live weather.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const data = await weatherApi.get(targetLoc.trim());
      setWeather(data);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch live weather.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.location) {
      setLocation(user.location);
      fetchWeather(user.location);
    }
  }, [user?.location]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchWeather(location);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Weather Information & Advisories</h1>
        <p className="text-sm text-slate-600 mt-1">
          Live weather data and 5-day forecasts to help plan irrigation, fertilizing, and spraying.
        </p>
      </div>

      <form onSubmit={handleSearch} className="card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            className="input-field pl-10"
            placeholder="Enter farm location (e.g. Pune, Nashik, Des Moines, Fresno)"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
        </div>
        <button type="submit" disabled={loading} className="btn-primary px-6">
          <CloudSun className="h-4 w-4" />
          {loading ? 'Fetching...' : 'Get Live Weather'}
        </button>
      </form>

      {error && <AlertBanner type="error">{error}</AlertBanner>}

      {loading && (
        <div className="card p-8">
          <LoadingSpinner label="Contacting live weather API..." />
        </div>
      )}

      {!loading && weather && !weather.available && (
        <AlertBanner type="warning" title="Weather Data Unavailable">
          {weather.error_message ||
            'Live weather service could not be reached. No synthetic weather data is displayed.'}
        </AlertBanner>
      )}

      {!loading && weather && weather.available && (
        <div className="space-y-6">
          {/* Current Weather Card */}
          <div className="card p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wide text-agri-700">
                  Live Conditions ({weather.provider})
                </span>
                <h2 className="text-xl font-bold text-slate-900 mt-0.5">{weather.location}</h2>
                <p className="text-sm text-slate-600">{weather.condition_text}</p>
              </div>
              <div className="text-4xl font-extrabold text-agri-800">
                {weather.temperature_c}°C
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4">
              <div className="rounded-xl bg-agri-50/70 p-3.5">
                <span className="text-xs text-slate-500 flex items-center gap-1">
                  <Thermometer className="h-3.5 w-3.5 text-agri-700" /> Temperature
                </span>
                <p className="text-lg font-bold text-slate-900 mt-1">{weather.temperature_c}°C</p>
              </div>
              <div className="rounded-xl bg-agri-50/70 p-3.5">
                <span className="text-xs text-slate-500 flex items-center gap-1">
                  <Droplets className="h-3.5 w-3.5 text-sky-600" /> Humidity
                </span>
                <p className="text-lg font-bold text-slate-900 mt-1">{weather.humidity}%</p>
              </div>
              <div className="rounded-xl bg-agri-50/70 p-3.5">
                <span className="text-xs text-slate-500 flex items-center gap-1">
                  <CloudRain className="h-3.5 w-3.5 text-indigo-600" /> Rainfall
                </span>
                <p className="text-lg font-bold text-slate-900 mt-1">{weather.rainfall_mm} mm</p>
              </div>
              <div className="rounded-xl bg-agri-50/70 p-3.5">
                <span className="text-xs text-slate-500 flex items-center gap-1">
                  <Wind className="h-3.5 w-3.5 text-slate-600" /> Wind Speed
                </span>
                <p className="text-lg font-bold text-slate-900 mt-1">{weather.wind_speed_kmh} km/h</p>
              </div>
            </div>
          </div>

          {/* Farming Advisories */}
          <div className="card p-6">
            <h3 className="text-base font-bold text-slate-900 mb-3">
              Weather-Based Farming Advisories
            </h3>
            <ul className="space-y-2">
              {weather.advisories.map((adv, idx) => (
                <li
                  key={idx}
                  className="rounded-xl bg-agri-50/70 border border-emerald-100 p-3 text-sm text-slate-800"
                >
                  {adv}
                </li>
              ))}
            </ul>
          </div>

          {/* 5-Day Forecast */}
          {weather.forecast?.length > 0 && (
            <div className="card p-6">
              <h3 className="text-base font-bold text-slate-900 mb-4">5-Day Forecast</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {weather.forecast.map((day) => (
                  <div
                    key={day.date}
                    className="rounded-xl border border-emerald-100 bg-slate-50/60 p-3.5 space-y-1.5"
                  >
                    <p className="text-xs font-bold text-agri-800">{day.date}</p>
                    <p className="text-xs font-medium text-slate-700">{day.condition}</p>
                    <p className="text-sm font-bold text-slate-900">
                      {day.temp_min_c}° – {day.temp_max_c}°C
                    </p>
                    <p className="text-xs text-slate-500">Rain: {day.precipitation_mm} mm</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
