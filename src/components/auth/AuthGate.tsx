import React, { useState } from 'react';
import { Clock, Loader2, LogOut, Mail, RefreshCw, ShieldCheck, TrainFront } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { GlossyCard, InputClass, LabelClass, PillButton } from '../ui/Primitives';

export const AuthScreen: React.FC = () => {
  const { signInGoogle, signInEmail, registerEmail, theme, toggleTheme } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleGoogle = async () => {
    setBusy(true);
    setError('');
    try {
      await signInGoogle();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to sign in with Google.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (mode === 'login') {
        await signInEmail(email, password);
      } else {
        await registerEmail(name, email, password);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Authentication failed. Note: Email/Password sign-in must be enabled in Firebase Console.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Branding Panel */}
        <GlossyCard className="lg:col-span-6 p-7 sm:p-9 flex flex-col justify-between glossy-surface-blue text-white border-white/25">
          <div>
            <div className="flex items-center justify-between gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm border border-white/30">
                <TrainFront className="w-7 h-7 text-white" />
              </div>
              <button
                type="button"
                onClick={toggleTheme}
                className="rounded-full bg-white/15 hover:bg-white/25 px-3.5 py-1.5 text-xs font-semibold text-white transition"
              >
                {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
              </button>
            </div>
            <h1 className="mt-8 text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight text-balance">
              CBR Shop Management
            </h1>
            <p className="mt-3 text-sm sm:text-base text-blue-100 leading-relaxed max-w-md">
              Carriage Body Repair Shop · Central Workshop, Ashokapuram, Mysuru · South Western Railway
            </p>
          </div>

          <div className="mt-10 pt-6 border-t border-white/20 space-y-2.5 text-sm text-blue-50">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 shrink-0 text-amber-300" />
              <span>Unified coach position, work allotment, material, staff & safety registers</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 shrink-0 text-amber-300" />
              <span>Role-based access approved by Shop Administrator</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 shrink-0 text-amber-300" />
              <span>Instant Meeting Report Generator with A4 PDF & multi-sheet Excel export</span>
            </div>
          </div>
        </GlossyCard>

        {/* Right Sign-in Card */}
        <GlossyCard className="lg:col-span-6 p-7 sm:p-9 flex flex-col justify-center">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              {mode === 'login' ? 'Sign in to workshop' : 'Create account'}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Use your approved railway or registered Google account.
            </p>
          </div>

          <PillButton
            type="button"
            variant="blue"
            size="lg"
            className="w-full"
            disabled={busy}
            onClick={handleGoogle}
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
            Continue with Google Sign-In
          </PillButton>

          <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
            <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
            <span>or email & password</span>
            <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <div>
                <LabelClassFallback label="Full Name" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  className={InputClass}
                />
              </div>
            )}
            <div>
              <label className={LabelClass}>Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className={InputClass}
              />
            </div>
            <div>
              <label className={LabelClass}>Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className={InputClass}
              />
            </div>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950/60 px-3.5 py-2.5 text-xs leading-relaxed text-red-700 dark:text-red-300">
                {error}
              </div>
            )}

            <PillButton type="submit" variant="secondary" size="lg" className="w-full" disabled={busy}>
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              {mode === 'login' ? 'Sign In with Email' : 'Register Account'}
            </PillButton>
          </form>

          <div className="mt-4 text-center text-xs text-slate-600 dark:text-slate-400">
            {mode === 'login' ? (
              <>
                New staff member?{' '}
                <button
                  type="button"
                  onClick={() => { setMode('register'); setError(''); }}
                  className="font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                >
                  Request access
                </button>
              </>
            ) : (
              <>
                Already registered?{' '}
                <button
                  type="button"
                  onClick={() => { setMode('login'); setError(''); }}
                  className="font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                >
                  Back to sign in
                </button>
              </>
            )}
          </div>
          <p className="mt-5 text-[11px] text-slate-500 dark:text-slate-400 text-center">
            Use sample data until railway IT approves cloud storage of official records.
          </p>
        </GlossyCard>
      </div>
    </div>
  );
};

const LabelClassFallback: React.FC<{ label: string }> = ({ label }) => (
  <label className={LabelClass}>{label}</label>
);

export const PendingApprovalScreen: React.FC = () => {
  const { user, profile, refreshProfile, logout, toasts } = useAuth();
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState('');
  const latestToast = toasts[toasts.length - 1];

  const handleCheck = async () => {
    setChecking(true);
    setCheckError('');
    try {
      await refreshProfile();
    } catch (err) {
      setCheckError(err instanceof Error ? err.message : 'Unable to check approval status.');
    } finally {
      setChecking(false);
    }
  };

  const isDeactivated = Boolean(profile?.approved && !profile?.active);

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <GlossyCard className="max-w-md w-full p-7 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
          <Clock className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          {!user?.emailVerified
            ? 'Email Verification Required'
            : isDeactivated
              ? 'Account Deactivated'
              : 'Approval Pending'}
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          {!user?.emailVerified
            ? `Please verify ${user?.email} from your inbox, then refresh your status below.`
            : isDeactivated
              ? `Your account (${profile?.email || user?.email}) has been deactivated. Contact the CBR Shop Administrator.`
              : `Your account (${profile?.email || user?.email}) is registered. Only accounts approved by the CBR Shop Administrator can view workshop data.`}
        </p>
        {checkError ? (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950/60 px-3 py-2 text-xs text-red-700 dark:text-red-300">
            {checkError}
          </div>
        ) : latestToast ? (
          <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 dark:border-blue-900 dark:bg-blue-950/60 px-3 py-2 text-xs text-blue-800 dark:text-blue-200">
            {latestToast.message}
          </div>
        ) : null}
        <div className="mt-6 flex items-center justify-center gap-3">
          <PillButton variant="blue" onClick={handleCheck} disabled={checking}>
            <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
            Check Status
          </PillButton>
          <PillButton variant="secondary" onClick={logout}>
            <LogOut className="w-4 h-4" />
            Sign Out
          </PillButton>
        </div>
      </GlossyCard>
    </div>
  );
};
