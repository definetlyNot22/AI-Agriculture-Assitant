import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Sprout, LogIn } from 'lucide-react';
import { authApi, extractApiError } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import AlertBanner from '../components/AlertBanner';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { loginSuccess } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await authApi.login({ email, password });
      loginSuccess(res);
      addToast(`Welcome back, ${res.user.full_name}!`, 'success');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Unable to sign in. Please verify your email and password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-agri-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link to="/" className="inline-flex items-center gap-2 text-agri-800 font-extrabold text-xl">
          <div className="h-10 w-10 rounded-xl bg-agri-700 text-white flex items-center justify-center">
            <Sprout className="h-6 w-6" />
          </div>
          <span>Smart Agriculture Assistant</span>
        </Link>
        <h1 className="mt-5 text-2xl font-bold text-slate-900">Sign in to your farm dashboard</h1>
        <p className="mt-1 text-sm text-slate-600">
          Access disease scans, soil crop insights, live weather, and AI guidance
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="card p-6 sm:p-8">
          {error && (
            <div className="mb-4">
              <AlertBanner type="error">{error}</AlertBanner>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1" htmlFor="login-email">
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                required
                className="input-field"
                placeholder="farmer@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1" htmlFor="login-password">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                className="input-field"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              <LogIn className="h-4 w-4" />
              {submitting ? 'Signing In...' : 'Sign In'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            New to Smart Agriculture Assistant?{' '}
            <Link to="/register" className="font-semibold text-agri-700 hover:text-agri-800">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
