import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sprout, UserPlus } from 'lucide-react';
import { authApi, extractApiError } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import AlertBanner from '../components/AlertBanner';

export default function RegisterPage() {
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    location: '',
    farm_size_acres: '',
    primary_crops: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { loginSuccess } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const updateField = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        full_name: form.full_name,
        email: form.email,
        password: form.password,
        location: form.location || null,
        farm_size_acres: form.farm_size_acres ? Number(form.farm_size_acres) : null,
        primary_crops: form.primary_crops || null,
      };
      const res = await authApi.register(payload);
      loginSuccess(res);
      addToast('Account created! Welcome to Smart Agriculture Assistant.', 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Registration failed. Please check your details.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-agri-50 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-lg text-center">
        <Link to="/" className="inline-flex items-center gap-2 text-agri-800 font-extrabold text-xl">
          <div className="h-10 w-10 rounded-xl bg-agri-700 text-white flex items-center justify-center">
            <Sprout className="h-6 w-6" />
          </div>
          <span>Smart Agriculture Assistant</span>
        </Link>
        <h1 className="mt-4 text-2xl font-bold text-slate-900">Create your farmer account</h1>
        <p className="mt-1 text-sm text-slate-600">
          Save your disease scans, crop plans, and local weather advisories
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-lg">
        <div className="card p-6 sm:p-8">
          {error && (
            <div className="mb-4">
              <AlertBanner type="error">{error}</AlertBanner>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Full Name *</label>
              <input
                type="text"
                required
                className="input-field"
                placeholder="e.g. Ramesh Kumar"
                value={form.full_name}
                onChange={updateField('full_name')}
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Email *</label>
                <input
                  type="email"
                  required
                  className="input-field"
                  placeholder="farmer@example.com"
                  value={form.email}
                  onChange={updateField('email')}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Password (min 8 chars) *
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  className="input-field"
                  placeholder="Strong password"
                  value={form.password}
                  onChange={updateField('password')}
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Farm Location (City / District)
                </label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. Pune, Nashik, Fresno"
                  value={form.location}
                  onChange={updateField('location')}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Farm Size (acres)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  className="input-field"
                  placeholder="e.g. 5.5"
                  value={form.farm_size_acres}
                  onChange={updateField('farm_size_acres')}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Primary Crops (optional)
              </label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. Tomato, Wheat, Rice"
                value={form.primary_crops}
                onChange={updateField('primary_crops')}
              />
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              <UserPlus className="h-4 w-4" />
              {submitting ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-agri-700 hover:text-agri-800">
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
