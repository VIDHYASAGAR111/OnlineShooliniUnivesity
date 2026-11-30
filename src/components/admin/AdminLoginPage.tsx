import { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { MASTER_ADMIN_EMAIL, UNIVERSITY_FULL_NAME, WEBSITE_ID } from '../../data/universityData';
import {
  type BlogAdminUser,
  getAdminAuthStatus,
  loginSupabaseBlogAdmin,
  registerFirstAdminApi,
  requestPasswordResetApi,
} from '../../utils/blogApi';
import { ShooliniLogo } from '../ShooliniLogo';

interface AdminLoginPageProps {
  onLoginSuccess: (token: string, user: BlogAdminUser) => void;
  onBackToWebsite: () => void;
}

export function AdminLoginPage({ onLoginSuccess, onBackToWebsite }: AdminLoginPageProps) {
  const [view, setView] = useState<'login' | 'reset' | 'first_setup'>('login');
  const [hasAnyAdmin, setHasAnyAdmin] = useState<boolean>(true);
  const [email, setEmail] = useState(MASTER_ADMIN_EMAIL);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  useEffect(() => {
    getAdminAuthStatus().then((status) => {
      setHasAnyAdmin(status.hasAnyAdmin);
      if (!status.hasAnyAdmin) {
        setView('first_setup');
      }
    });
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError('');
    setInfo('');
    setBusy(true);
    const res = await loginSupabaseBlogAdmin(email, password);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setPassword('');
    onLoginSuccess(res.token, res.user);
  };

  const handleFirstSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || hasAnyAdmin) return;
    setError('');
    setBusy(true);
    const res = await registerFirstAdminApi(email, password);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setPassword('');
    onLoginSuccess(res.token, res.user);
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError('');
    setInfo('');
    setBusy(true);
    const res = await requestPasswordResetApi(email);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setInfo('Password reset link sent to your email address (check spam/inbox).');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center px-4 py-10">
      <div className="max-w-md w-full bg-white rounded-2xl border border-gray-200 shadow-lg p-6 sm:p-8">
        <div className="flex items-center justify-between mb-6">
          <ShooliniLogo compact />
          <button
            type="button"
            onClick={onBackToWebsite}
            className="inline-flex items-center gap-1 text-xs font-semibold text-gray-600 hover:text-[#FC1846] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Site</span>
          </button>
        </div>

        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FC1846]">
          <ShieldCheck className="w-4 h-4" />
          <span>{UNIVERSITY_FULL_NAME} CMS</span>
        </div>

        <h1 className="font-display text-2xl font-extrabold text-gray-900 mt-1">
          {view === 'reset'
            ? 'Reset Admin Password'
            : view === 'first_setup' && !hasAnyAdmin
              ? 'First Administrator Setup'
              : 'Administrator Sign In'}
        </h1>
        <p className="text-xs sm:text-sm text-gray-600 mt-1">
          {view === 'reset'
            ? 'Enter your authorized administrator email to receive a password reset link.'
            : view === 'first_setup' && !hasAnyAdmin
              ? 'Register the initial administrator account. Public registration locks permanently afterwards.'
              : `Protected portal for ${UNIVERSITY_FULL_NAME} (scope: ${WEBSITE_ID}) blogs, SEO, and leads.`}
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-700"
          >
            {error}
          </div>
        )}

        {info && (
          <div className="mt-4 rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-medium text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{info}</span>
          </div>
        )}

        {view === 'reset' ? (
          <form onSubmit={handleReset} className="mt-5 space-y-4">
            <div>
              <label htmlFor="reset-email" className="block text-xs font-bold text-gray-700 mb-1">
                Admin Email Address
              </label>
              <input
                id="reset-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#FC1846]"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full shoolini-gradient-btn text-white font-semibold text-sm py-2.5 rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <KeyRound className="w-4 h-4" />
              <span>{busy ? 'Sending Reset Email...' : 'Send Reset Link'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setView('login');
                setError('');
                setInfo('');
              }}
              className="w-full text-xs font-semibold text-gray-600 hover:text-gray-900 cursor-pointer"
            >
              Back to Sign In
            </button>
          </form>
        ) : (
          <form
            onSubmit={view === 'first_setup' && !hasAnyAdmin ? handleFirstSetup : handleLogin}
            className="mt-5 space-y-4"
          >
            <div>
              <label htmlFor="admin-email" className="block text-xs font-bold text-gray-700 mb-1">
                Administrator Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#FC1846]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="admin-pass" className="block text-xs font-bold text-gray-700">
                  Password
                </label>
                {hasAnyAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setView('reset');
                      setError('');
                      setInfo('');
                    }}
                    className="text-xs font-semibold text-[#1B3C87] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <input
                id="admin-pass"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your Supabase Auth password"
                className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#FC1846]"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full shoolini-gradient-btn text-white font-semibold text-sm py-2.5 rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Lock className="w-4 h-4" />
              <span>
                {busy
                  ? 'Signing In...'
                  : view === 'first_setup' && !hasAnyAdmin
                    ? 'Create Initial Admin Account'
                    : 'Sign In to Admin Panel'}
              </span>
            </button>
          </form>
        )}

        <p className="mt-6 pt-4 border-t border-gray-100 text-[11px] text-gray-500 text-center">
          Authenticated via Supabase Auth · Verified server-side via PostgreSQL role policies.
        </p>
      </div>
    </div>
  );
}
