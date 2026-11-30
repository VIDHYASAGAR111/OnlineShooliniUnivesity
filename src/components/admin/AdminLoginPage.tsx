import { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { MASTER_ADMIN_EMAIL, UNIVERSITY_FULL_NAME, WEBSITE_ID } from '../../data/universityData';
import {
  type BlogAdminUser,
  completePasswordResetApi,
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
  const [view, setView] = useState<'login' | 'reset' | 'first_setup' | 'new_password'>('login');
  const [hasAnyAdmin, setHasAnyAdmin] = useState<boolean>(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [recoveryToken, setRecoveryToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pastedRecoveryUrl, setPastedRecoveryUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.hash) {
      const rawHash = window.location.hash.replace(/^#/, '');
      const hashParams = new URLSearchParams(rawHash);
      const token = hashParams.get('access_token') || '';
      const errDesc = hashParams.get('error_description') || hashParams.get('error') || '';
      if (token) {
        setRecoveryToken(token);
        setView('new_password');
        setInfo('Reset link verified. Enter your new 8+ character password below.');
        window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
      } else if (errDesc) {
        setError(errDesc);
        window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
      }
    }

    getAdminAuthStatus().then((status) => {
      setHasAnyAdmin(status.hasAnyAdmin);
      if (!status.hasAnyAdmin) {
        setView((prev) => (prev === 'new_password' ? prev : 'first_setup'));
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

  const handleLoadPastedRecoveryLink = () => {
    setError('');
    const raw = pastedRecoveryUrl.trim();
    const hashIdx = raw.indexOf('#');
    const queryLike = hashIdx >= 0 ? raw.slice(hashIdx + 1) : raw;
    const params = new URLSearchParams(queryLike);
    const token = params.get('access_token') || (raw.startsWith('eyJ') ? raw : '');
    if (!token) {
      setError('Could not find access_token in the pasted link. Paste the full URL from your browser address bar.');
      return;
    }
    setRecoveryToken(token);
    setPastedRecoveryUrl('');
    setView('new_password');
    setInfo('Reset token loaded. Choose your new password below.');
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError('');
    setInfo('');
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }
    setBusy(true);
    const res = await completePasswordResetApi(recoveryToken, newPassword);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setNewPassword('');
    setConfirmPassword('');
    setRecoveryToken('');
    onLoginSuccess(res.token, res.user);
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
          {view === 'new_password'
            ? 'Set New Password'
            : view === 'reset'
              ? 'Reset Admin Password'
              : view === 'first_setup' && !hasAnyAdmin
                ? 'First Administrator Setup'
                : 'Administrator Sign In'}
        </h1>
        <p className="text-xs sm:text-sm text-gray-600 mt-1">
          {view === 'new_password'
            ? 'Create a new 8+ character password to regain immediate access to the CMS.'
            : view === 'reset'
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

        {view === 'new_password' ? (
          <form onSubmit={handleUpdatePassword} className="mt-5 space-y-4">
            <div>
              <label htmlFor="new-pass" className="block text-xs font-bold text-gray-700 mb-1">
                New Password (8+ characters)
              </label>
              <input
                id="new-pass"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter your new password"
                className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#FC1846]"
              />
            </div>

            <div>
              <label htmlFor="confirm-pass" className="block text-xs font-bold text-gray-700 mb-1">
                Confirm New Password
              </label>
              <input
                id="confirm-pass"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your new password"
                className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#FC1846]"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full shoolini-gradient-btn text-white font-semibold text-sm py-2.5 rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <KeyRound className="w-4 h-4" />
              <span>{busy ? 'Updating Password...' : 'Save New Password & Sign In'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setView('login');
                setRecoveryToken('');
                setError('');
                setInfo('');
              }}
              className="w-full text-xs font-semibold text-gray-600 hover:text-gray-900 cursor-pointer"
            >
              Back to Sign In
            </button>
          </form>
        ) : view === 'reset' ? (
          <div className="mt-5 space-y-4">
            <form onSubmit={handleReset} className="space-y-4">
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
                  placeholder={`e.g. vidyasagarchaurasiya38@gmail.com or ${MASTER_ADMIN_EMAIL}`}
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
            </form>

            <div className="pt-3 border-t border-gray-100 space-y-2">
              <label htmlFor="paste-recovery-url" className="block text-[11px] font-semibold text-gray-600">
                Did the email link open localhost:3000? Paste that full URL here:
              </label>
              <div className="flex gap-2">
                <input
                  id="paste-recovery-url"
                  type="text"
                  value={pastedRecoveryUrl}
                  onChange={(e) => setPastedRecoveryUrl(e.target.value)}
                  placeholder="http://localhost:3000/#access_token=..."
                  className="flex-1 min-w-0 border border-gray-300 rounded-lg px-2.5 py-1.5 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#1B3C87]"
                />
                <button
                  type="button"
                  onClick={handleLoadPastedRecoveryLink}
                  className="px-3 py-1.5 rounded-lg bg-[#1B3C87] text-white text-xs font-semibold hover:bg-[#142E6B] cursor-pointer shrink-0"
                >
                  Use Link
                </button>
              </div>
            </div>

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
          </div>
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
                placeholder={`Enter your registered email (e.g. ${MASTER_ADMIN_EMAIL})`}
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
