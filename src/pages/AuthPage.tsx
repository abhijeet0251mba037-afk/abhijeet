import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
} from 'firebase/auth';
import { ArrowRight, AlertCircle, CheckCircle2, ArrowLeft } from 'lucide-react';
import { auth, googleProvider, isFirebaseConfigured } from '../firebase';
import { LEGAL_DISCLAIMER } from '../data/demoData';
import { GoogleIcon } from '../components/GoogleIcon';

interface AuthPageProps {
  onEnterDemo: () => void;
  onCancelToApp?: () => void;
  onAuthSuccess: (email: string | null, isNewUser: boolean) => void;
}

const HERO_IMAGE = '/src/assets/images/export_handicraft_hero_1797776137518.jpg';

export const AuthPage: React.FC<AuthPageProps> = ({
  onEnterDemo,
  onCancelToApp,
  onAuthSuccess,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [imgFailed, setImgFailed] = useState(false);

  const mapAuthError = (err: unknown): string => {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('auth/invalid-credential') || msg.includes('auth/wrong-password')) {
      return 'Incorrect email or password. Please check and try again.';
    }
    if (msg.includes('auth/user-not-found')) {
      return 'No account found with that email. Switch to Register to create one.';
    }
    if (msg.includes('auth/email-already-in-use')) {
      return 'An account already exists with this email. Try signing in instead.';
    }
    if (msg.includes('auth/weak-password')) {
      return 'Password should be at least 6 characters long.';
    }
    if (msg.includes('auth/operation-not-allowed')) {
      return 'Please use Google Sign-In above, or explore in Demo Mode.';
    }
    if (msg.includes('auth/popup-closed-by-user')) {
      return 'Sign-in window was closed before completing login.';
    }
    return 'Could not sign in right now. Please try Google Sign-In or continue in Demo Mode.';
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');

    if (!isFirebaseConfigured || !auth) {
      onEnterDemo();
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid business email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (mode === 'register' && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'register') {
        const cred = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
        try {
          await sendEmailVerification(cred.user);
        } catch {
          // Non-blocking: user can resend verification later
        }
        setInfo('Account created! Please check your email inbox for a verification link.');
        onAuthSuccess(cred.user.email, true);
      } else {
        const cred = await signInWithEmailAndPassword(auth, trimmedEmail, password);
        onAuthSuccess(cred.user.email, false);
      }
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setInfo('');
    if (!isFirebaseConfigured || !auth) {
      onEnterDemo();
      return;
    }
    setLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      onAuthSuccess(cred.user.email, false);
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6F9] grid grid-cols-1 lg:grid-cols-12">
      {/* Left Brand / Editorial Panel */}
      <div className="relative hidden lg:flex lg:col-span-6 bg-[#0B2545] text-white flex-col justify-between p-12 overflow-hidden">
        {!imgFailed && (
          <img
            src={HERO_IMAGE}
            alt="Indian handloom indigo textiles and brass handicrafts prepared for export"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#06172B] via-[#0B2545]/80 to-[#0B2545]/55"
          aria-hidden="true"
        />

        <div className="relative z-10 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#14B8A6]/20 border border-[#14B8A6]/40 flex items-center justify-center">
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
              <path d="M4 17L12 5L20 17H16.2L12 10.6L7.8 17H4Z" fill="#FFFFFF" />
              <path d="M8.5 19.5H15.5" stroke="#14B8A6" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </div>
          <span className="text-xl font-bold tracking-tight">ExportMitra</span>
        </div>

        <div className="relative z-10 max-w-lg space-y-6">
          <h1 className="text-4xl font-semibold leading-tight tracking-tight [text-wrap:balance]">
            Your Gateway to Global Markets.
          </h1>
          <p className="text-base text-slate-200 leading-relaxed">
            Built for Indian handicraft and textile MSMEs to organize export documentation,
            estimate RoDTEP benefits, prepare Amazon Global Selling onboarding, and compare
            sample shipping routes in one workspace.
          </p>
          <ul className="space-y-2.5 text-sm text-slate-200">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#14B8A6] shrink-0" />
              One-click Google Sign-In to save all your orders privately
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#14B8A6] shrink-0" />
              Guided printable checklist for invoices, packing lists, and shipping bills
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#14B8A6] shrink-0" />
              Instant Demo Mode to try every feature right away
            </li>
          </ul>
        </div>

        <p className="relative z-10 text-xs text-slate-400 leading-relaxed max-w-md">
          {LEGAL_DISCLAIMER}
        </p>
      </div>

      {/* Right Authentication Form Panel */}
      <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          {onCancelToApp && (
            <button
              type="button"
              onClick={onCancelToApp}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0B2545] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Workspace
            </button>
          )}

          {/* Mobile Brand Header */}
          <div className="lg:hidden space-y-1">
            <p className="text-xl font-bold text-[#0B2545] tracking-tight">ExportMitra</p>
            <p className="text-sm text-slate-600">Your Gateway to Global Markets.</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
            <div className="space-y-1">
              <h2 className="text-xl font-semibold text-[#0B2545]">
                {mode === 'login' ? 'Sign in to ExportMitra' : 'Create exporter account'}
              </h2>
              <p className="text-sm text-slate-500">
                Sign in easily to save your export orders, checklists, and estimates.
              </p>
            </div>

            {/* Primary Google Sign-In Button */}
            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleSignIn}
              className="w-full flex items-center justify-center gap-2.5 py-3 px-4 rounded-lg bg-white border border-slate-300 text-slate-900 text-sm font-semibold hover:bg-slate-50 hover:border-slate-400 disabled:opacity-60 transition-colors cursor-pointer shadow-xs"
            >
              <GoogleIcon className="w-5 h-5 shrink-0" />
              {loading ? 'Please wait...' : 'Continue with Google'}
            </button>

            <div className="flex items-center gap-3 text-xs text-slate-400">
              <span className="h-px bg-slate-200 flex-1" />
              <span>or use email</span>
              <span className="h-px bg-slate-200 flex-1" />
            </div>

            {/* Segmented Mode Switch */}
            <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                  setInfo('');
                }}
                className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white text-[#0B2545] shadow-sm'
                    : 'text-slate-600 hover:text-[#0B2545]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                  setInfo('');
                }}
                className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === 'register'
                    ? 'bg-white text-[#0B2545] shadow-sm'
                    : 'text-slate-600 hover:text-[#0B2545]'
                }`}
              >
                Register
              </button>
            </div>

            {error && (
              <div className="flex items-start gap-2.5 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 leading-relaxed">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                <span>{error}</span>
              </div>
            )}

            {info && (
              <div className="flex items-start gap-2.5 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 leading-relaxed">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                <span>{info}</span>
              </div>
            )}

            <form onSubmit={handleEmailSubmit} className="space-y-4">
              <div>
                <label htmlFor="auth-email" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Business Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.in"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0D9488]"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0D9488]"
                />
              </div>

              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-confirm" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Confirm Password
                  </label>
                  <input
                    id="auth-confirm"
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0D9488]"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-lg bg-[#0B2545] text-white text-sm font-medium hover:bg-[#133660] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {loading
                  ? 'Please wait...'
                  : mode === 'login'
                    ? 'Sign In with Email'
                    : 'Create Account'}
              </button>
            </form>

            <div className="pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={onEnterDemo}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#F0FDFA] text-[#0F766E] border border-teal-200 text-sm font-medium hover:bg-teal-100/70 transition-colors cursor-pointer"
              >
                Explore in Demo Mode
                <ArrowRight className="w-4 h-4" />
              </button>
              <p className="text-[11px] text-slate-500 text-center mt-2">
                Try sample Indian export data immediately without signing in.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
