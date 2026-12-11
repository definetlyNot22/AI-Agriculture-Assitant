import { useState } from 'react';
import { Wheat, Sparkles, Info } from 'lucide-react';
import { cropApi, extractApiError } from '../services/api';
import { useToast } from '../hooks/useToast';
import AlertBanner from '../components/AlertBanner';
import LoadingSpinner from '../components/LoadingSpinner';

const INITIAL_INPUTS = {
  nitrogen: '85',
  phosphorus: '50',
  potassium: '42',
  ph: '6.5',
  temperature: '24',
  humidity: '80',
  rainfall: '210',
};

const FIELD_META = [
  { key: 'nitrogen', label: 'Nitrogen (N)', min: 0, max: 300, step: '1', unit: 'kg/ha' },
  { key: 'phosphorus', label: 'Phosphorus (P)', min: 0, max: 300, step: '1', unit: 'kg/ha' },
  { key: 'potassium', label: 'Potassium (K)', min: 0, max: 350, step: '1', unit: 'kg/ha' },
  { key: 'ph', label: 'Soil pH', min: 3, max: 10.5, step: '0.1', unit: 'pH' },
  { key: 'temperature', label: 'Temperature', min: -5, max: 55, step: '0.1', unit: '°C' },
  { key: 'humidity', label: 'Relative Humidity', min: 0, max: 100, step: '0.5', unit: '%' },
  { key: 'rainfall', label: 'Rainfall', min: 0, max: 1000, step: '1', unit: 'mm' },
];

export default function CropRecommendationPage() {
  const [inputs, setInputs] = useState(INITIAL_INPUTS);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { addToast } = useToast();

  const handleChange = (key) => (e) => setInputs((prev) => ({ ...prev, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload = {
        nitrogen: Number(inputs.nitrogen),
        phosphorus: Number(inputs.phosphorus),
        potassium: Number(inputs.potassium),
        ph: Number(inputs.ph),
        temperature: Number(inputs.temperature),
        humidity: Number(inputs.humidity),
        rainfall: Number(inputs.rainfall),
      };
      const res = await cropApi.recommend(payload);
      setResult(res);
      addToast(`Crop match found: ${res.recommended_crop.toUpperCase()}`, 'success');
    } catch (err) {
      setError(extractApiError(err, 'Unable to compute crop recommendation.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Crop Recommendation System</h1>
        <p className="text-sm text-slate-600 mt-1">
          Enter soil nutrient levels and local climate readings to evaluate suitable crops using our Random Forest model.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <form onSubmit={handleSubmit} className="card p-6 lg:col-span-5 space-y-4">
          <h2 className="font-bold text-slate-900">Soil & Climate Parameters</h2>
          <div className="grid sm:grid-cols-2 gap-3.5">
            {FIELD_META.map((field) => (
              <div key={field.key}>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {field.label} ({field.unit})
                </label>
                <input
                  type="number"
                  required
                  min={field.min}
                  max={field.max}
                  step={field.step}
                  className="input-field"
                  value={inputs[field.key]}
                  onChange={handleChange(field.key)}
                />
              </div>
            ))}
          </div>

          {error && <AlertBanner type="error">{error}</AlertBanner>}

          <button type="submit" disabled={loading} className="btn-primary w-full py-3">
            <Sparkles className="h-4 w-4" />
            {loading ? 'Evaluating Soil Profile...' : 'Recommend Suitable Crop'}
          </button>
        </form>

        <div className="lg:col-span-7 space-y-4">
          {loading && (
            <div className="card p-8">
              <LoadingSpinner label="Running Random Forest classifier..." />
            </div>
          )}

          {!loading && !result && (
            <div className="card p-8 text-center text-slate-500">
              <Wheat className="h-10 w-10 text-agri-600 mx-auto mb-2" />
              <p className="font-semibold text-slate-800">Enter Your Soil Test Values</p>
              <p className="text-sm mt-1">
                Receive ranked crop suitability probabilities, soil summary, and cultivation practices.
              </p>
            </div>
          )}

          {result && (
            <div className="card p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Top Dataset Match
                  </span>
                  <h2 className="text-2xl font-extrabold text-agri-800 capitalize mt-0.5">
                    {result.recommended_crop}
                  </h2>
                </div>
                <div className="text-right">
                  <span className="text-xs text-slate-500 block">Model Confidence</span>
                  <span className="text-2xl font-extrabold text-agri-700">
                    {(result.confidence * 100).toFixed(1)}%
                  </span>
                </div>
              </div>

              {/* Input Soil Summary */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                  Submitted Soil & Weather Summary
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  {Object.entries(result.input_parameters).map(([k, v]) => (
                    <div key={k} className="rounded-lg bg-agri-50/70 border border-emerald-100 p-2.5">
                      <span className="text-slate-500 block uppercase">{k}</span>
                      <span className="font-bold text-slate-900">{v}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Top Alternatives */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                  Top Candidate Probabilities
                </h3>
                <div className="space-y-2">
                  {result.top_alternatives.map((alt) => (
                    <div key={alt.crop} className="space-y-1">
                      <div className="flex justify-between text-xs font-medium text-slate-700 capitalize">
                        <span>{alt.crop}</span>
                        <span>{(alt.confidence * 100).toFixed(1)}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-agri-600 rounded-full"
                          style={{ width: `${Math.min(100, alt.confidence * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Cultivation Guidance */}
              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-2">Cultivation Guidance</h3>
                <div className="grid sm:grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                    <p className="text-xs font-bold text-agri-800 uppercase mb-1">Soil Preparation</p>
                    <p className="text-slate-700 text-xs leading-relaxed">
                      {result.cultivation_guidance.soil_prep}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                    <p className="text-xs font-bold text-agri-800 uppercase mb-1">Sowing Window</p>
                    <p className="text-slate-700 text-xs leading-relaxed">
                      {result.cultivation_guidance.sowing_season}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                    <p className="text-xs font-bold text-agri-800 uppercase mb-1">Water Management</p>
                    <p className="text-slate-700 text-xs leading-relaxed">
                      {result.cultivation_guidance.water_management}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                    <p className="text-xs font-bold text-agri-800 uppercase mb-1">Nutrient Tip</p>
                    <p className="text-slate-700 text-xs leading-relaxed">
                      {result.cultivation_guidance.nutrient_tip}
                    </p>
                  </div>
                </div>
              </div>

              <AlertBanner type="info">
                <span className="flex items-start gap-1.5 text-xs">
                  <Info className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{result.agronomic_disclaimer}</span>
                </span>
              </AlertBanner>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
