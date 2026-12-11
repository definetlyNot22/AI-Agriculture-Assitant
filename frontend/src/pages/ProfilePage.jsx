import { useState } from 'react';
import { Save, UserCircle } from 'lucide-react';
import { authApi, extractApiError } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import AlertBanner from '../components/AlertBanner';

export default function ProfilePage() {
  const { user, updateUserLocal } = useAuth();
  const { addToast } = useToast();

  const [form, setForm] = useState({
    full_name: user?.full_name || '',
    location: user?.location || '',
    farm_size_acres: user?.farm_size_acres ?? '',
    primary_crops: user?.primary_crops || '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const updateField = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        full_name: form.full_name,
        location: form.location,
        farm_size_acres: form.farm_size_acres !== '' ? Number(form.farm_size_acres) : null,
        primary_crops: form.primary_crops,
      };
      const updated = await authApi.updateProfile(payload);
      updateUserLocal(updated);
      addToast('Profile updated successfully.', 'success');
    } catch (err) {
      setError(extractApiError(err, 'Failed to update profile.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Farmer Profile</h1>
        <p className="text-sm text-slate-600 mt-1">
          Keep your farm location and primary crops up to date for tailored weather checks.
        </p>
      </div>

      <div className="card p-6 space-y-5">
        <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
          <div className="h-12 w-12 rounded-2xl bg-agri-100 text-agri-700 flex items-center justify-center">
            <UserCircle className="h-7 w-7" />
          </div>
          <div>
            <p className="font-bold text-slate-900">{user?.full_name}</p>
            <p className="text-xs text-slate-500">{user?.email}</p>
          </div>
        </div>

        {error && <AlertBanner type="error">{error}</AlertBanner>}

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              required
              className="input-field"
              value={form.full_name}
              onChange={updateField('full_name')}
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Default Farm Location
              </label>
              <input
                type="text"
                className="input-field"
                placeholder="City / District"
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
                value={form.farm_size_acres}
                onChange={updateField('farm_size_acres')}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Primary Crops
            </label>
            <input
              type="text"
              className="input-field"
              placeholder="e.g. Tomato, Wheat, Rice"
              value={form.primary_crops}
              onChange={updateField('primary_crops')}
            />
          </div>

          <button type="submit" disabled={saving} className="btn-primary px-6">
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  );
}
