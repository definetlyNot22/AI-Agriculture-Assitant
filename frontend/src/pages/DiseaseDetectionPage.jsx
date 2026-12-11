import { useEffect, useState } from 'react';
import { UploadCloud, ScanSearch, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { diseaseApi, extractApiError } from '../services/api';
import { useToast } from '../hooks/useToast';
import AlertBanner from '../components/AlertBanner';
import LoadingSpinner from '../components/LoadingSpinner';

export default function DiseaseDetectionPage() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [result, setResult] = useState(null);
  const [pastReports, setPastReports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingReports, setLoadingReports] = useState(true);
  const [error, setError] = useState('');
  const { addToast } = useToast();

  const loadReports = async () => {
    try {
      const list = await diseaseApi.reports();
      setPastReports(list);
    } catch {
      // ignore initial empty/error silently here
    } finally {
      setLoadingReports(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const handleFileChange = (e) => {
    setError('');
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    const validExt = /\.(jpg|jpeg|png)$/i.test(file.name);
    if (!validTypes.includes(file.type) && !validExt) {
      setError('Unsupported file format. Please choose a JPG, JPEG, or PNG leaf image.');
      setSelectedFile(null);
      setPreviewUrl('');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('Image exceeds 10 MB limit.');
      return;
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setResult(null);
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setError('Please select a plant or leaf image first.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const data = await diseaseApi.predict(selectedFile);
      setResult(data);
      addToast('Leaf analysis completed and saved to your reports.', data.is_uncertain ? 'warning' : 'success');
      loadReports();
    } catch (err) {
      setError(extractApiError(err, 'Failed to analyze image.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Plant Disease Detection</h1>
        <p className="text-sm text-slate-600 mt-1">
          Upload a clear close-up photo of a plant leaf (JPG, JPEG, or PNG) for MobileNetV2 classification.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Upload Form */}
        <form onSubmit={handleAnalyze} className="card p-6 lg:col-span-5 space-y-4">
          <label
            htmlFor="leaf-upload"
            className="flex flex-col items-center justify-center border-2 border-dashed border-emerald-200 rounded-2xl p-6 bg-agri-50/40 hover:bg-agri-50 cursor-pointer transition text-center"
          >
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Selected leaf preview"
                className="max-h-56 rounded-xl object-contain shadow-sm mb-3"
              />
            ) : (
              <UploadCloud className="h-10 w-10 text-agri-700 mb-2" />
            )}
            <span className="text-sm font-semibold text-agri-800">
              {selectedFile ? selectedFile.name : 'Click to select leaf image'}
            </span>
            <span className="text-xs text-slate-500 mt-1">
              Accepted formats: JPG, JPEG, PNG (max 10 MB)
            </span>
            <input
              id="leaf-upload"
              type="file"
              accept=".jpg,.jpeg,.png,image/jpeg,image/png"
              className="sr-only"
              onChange={handleFileChange}
            />
          </label>

          {error && <AlertBanner type="error">{error}</AlertBanner>}

          <button
            type="submit"
            disabled={loading || !selectedFile}
            className="btn-primary w-full py-3"
          >
            <ScanSearch className="h-4 w-4" />
            {loading ? 'Analyzing Leaf Image...' : 'Analyze Plant Leaf'}
          </button>
        </form>

        {/* Results Panel */}
        <div className="lg:col-span-7 space-y-4">
          {loading && (
            <div className="card p-8">
              <LoadingSpinner label="Running MobileNetV2 disease classification and image quality checks..." />
            </div>
          )}

          {!loading && !result && (
            <div className="card p-8 text-center text-slate-500">
              <ScanSearch className="h-10 w-10 text-agri-600 mx-auto mb-2" />
              <p className="font-semibold text-slate-800">Ready for Leaf Inspection</p>
              <p className="text-sm mt-1">
                For best results, photograph a single leaf in natural daylight with the camera steady.
              </p>
            </div>
          )}

          {result && (
            <div className="card p-6 space-y-4">
              {result.is_uncertain && (
                <AlertBanner type="warning" title="Uncertain Prediction or Unclear Image">
                  <ul className="list-disc pl-4 space-y-1">
                    {result.uncertainty_reasons.map((reason, i) => (
                      <li key={i}>{reason}</li>
                    ))}
                  </ul>
                </AlertBanner>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Detected Condition ({result.crop_name})
                  </span>
                  <h2 className="text-xl font-bold text-slate-900 mt-0.5 flex items-center gap-2">
                    {result.is_healthy ? (
                      <CheckCircle2 className="h-5 w-5 text-agri-700" />
                    ) : (
                      <AlertTriangle className="h-5 w-5 text-amber-600" />
                    )}
                    {result.predicted_disease}
                  </h2>
                </div>
                <div className="text-right">
                  <span className="text-xs text-slate-500 block">Model Confidence</span>
                  <span className="text-2xl font-extrabold text-agri-700">
                    {(result.confidence * 100).toFixed(1)}%
                  </span>
                </div>
              </div>

              {/* Top Predictions */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                  Top Classification Probabilities
                </h3>
                <div className="space-y-2">
                  {result.top_predictions.map((pred) => (
                    <div key={pred.label} className="space-y-1">
                      <div className="flex justify-between text-xs font-medium text-slate-700">
                        <span>{pred.crop} — {pred.condition}</span>
                        <span>{(pred.confidence * 100).toFixed(1)}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-agri-600 rounded-full"
                          style={{ width: `${Math.min(100, pred.confidence * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Next Steps */}
              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-2">Recommended Next Steps</h3>
                <ul className="space-y-1.5 text-sm text-slate-700 list-disc pl-5">
                  {result.recommended_next_steps.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ul>
              </div>

              <AlertBanner type="info">
                <span className="flex items-start gap-1.5 text-xs">
                  <Info className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{result.diagnostic_disclaimer}</span>
                </span>
              </AlertBanner>
            </div>
          )}
        </div>
      </div>

      {/* Previous Disease Reports */}
      <div className="card p-6">
        <h2 className="text-lg font-bold text-slate-900 mb-4">Previous Disease Detection Reports</h2>
        {loadingReports ? (
          <LoadingSpinner label="Loading previous scans..." />
        ) : pastReports.length === 0 ? (
          <p className="text-sm text-slate-500">No previous disease detection reports yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2.5 pr-4">Date</th>
                  <th className="py-2.5 pr-4">Image</th>
                  <th className="py-2.5 pr-4">Crop</th>
                  <th className="py-2.5 pr-4">Prediction</th>
                  <th className="py-2.5 pr-4">Confidence</th>
                  <th className="py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pastReports.map((rep) => (
                  <tr key={rep.id}>
                    <td className="py-2.5 pr-4 text-xs text-slate-500 whitespace-nowrap">
                      {new Date(rep.created_at).toLocaleString()}
                    </td>
                    <td className="py-2.5 pr-4 font-medium text-slate-800">{rep.image_filename}</td>
                    <td className="py-2.5 pr-4">{rep.crop_name || '—'}</td>
                    <td className="py-2.5 pr-4 font-semibold">{rep.predicted_disease}</td>
                    <td className="py-2.5 pr-4">{(rep.confidence * 100).toFixed(1)}%</td>
                    <td className="py-2.5">
                      {rep.is_uncertain ? (
                        <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                          Uncertain
                        </span>
                      ) : rep.is_healthy ? (
                        <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-agri-800">
                          Healthy
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-800">
                          Diseased
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
