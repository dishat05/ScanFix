import React, { useEffect, useRef, useState } from 'react';
import {
  QrCode,
  ShieldCheck,
  FileBarChart2,
  User,
  Lock,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Building2,
  X,
} from 'lucide-react';
import { api } from '../api';

function GoogleLogo() {
  return (
    <svg className="h-4.5 w-4.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.49 12.27c0-.8-.07-1.6-.21-2.36H12v4.47h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.72z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.29v3.11A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.29 14.29A7.2 7.2 0 0 1 4.91 12c0-.8.14-1.57.38-2.29V6.6H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.4l4-3.11z" />
      <path fill="#EA4335" d="M12 4.76c1.76 0 3.34.6 4.58 1.8l3.43-3.43C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.6l4 3.11c.94-2.84 3.59-4.95 6.71-4.95z" />
    </svg>
  );
}

const HIGHLIGHTS = [
  {
    icon: QrCode,
    title: 'Raise complaint — no login needed',
    desc: 'Scan any QR sticker across all 9 floors, 4 lifts, labs, library, seminar hall, or washrooms.',
  },
  {
    icon: ShieldCheck,
    title: 'Simple Google login for tracking',
    desc: 'No password or OTP — sign in with Google to track complaint status and live notifications.',
  },
  {
    icon: FileBarChart2,
    title: 'Admin live score & monthly reports',
    desc: 'Password-protected Admin dashboard with live resolution score, 9-floor heatmap, and CSV/PDF reports.',
  },
];

const QUICK_LOCAL_ACCOUNTS = [
  { name: 'Disha More', email: 'disha.more@gmail.com', initials: 'DM', color: 'bg-blue-600' },
  { name: 'Ashwini Pardhi', email: 'ashwini.pardhi@gmail.com', initials: 'AP', color: 'bg-teal-600' },
];

export default function LoginView({ onAuthenticated, onOpenPublicScan }) {
  const [tab, setTab] = useState('google'); // 'google' | 'admin'
  const [googleClientId, setGoogleClientId] = useState(
    import.meta.env.VITE_GOOGLE_CLIENT_ID || ''
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [customEmail, setCustomEmail] = useState('');
  const [customName, setCustomName] = useState('');

  const [adminId, setAdminId] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [error, setError] = useState('');
  const googleBtnRef = useRef(null);

  useEffect(() => {
    let mounted = true;
    api
      .authConfig()
      .then((cfg) => {
        if (mounted && cfg.googleClientId) {
          setGoogleClientId(cfg.googleClientId);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  // Real Google Identity Services when GOOGLE_CLIENT_ID is configured
  useEffect(() => {
    if (tab !== 'google' || !googleClientId) return undefined;

    let timer = null;
    let cancelled = false;

    const initGsi = () => {
      if (cancelled) return;
      if (!window.google?.accounts?.id || !googleBtnRef.current) {
        timer = setTimeout(initGsi, 200);
        return;
      }

      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async (response) => {
          if (!response?.credential) {
            setError('Google sign-in did not return a token. Please try again.');
            return;
          }
          setError('');
          setStatusMessage('');
          setLoading(true);
          try {
            const res = await api.googleLogin({ credential: response.credential });
            setStatusMessage(`Signed in as ${res.user.email}. Redirecting...`);
            onAuthenticated(res);
          } catch (err) {
            setError(err.message || 'Google login failed.');
          } finally {
            setLoading(false);
          }
        },
        auto_select: false,
      });

      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        type: 'standard',
        text: 'continue_with',
        shape: 'rectangular',
        logo_alignment: 'left',
        width: Math.min(340, googleBtnRef.current.parentElement?.clientWidth || 340),
      });
    };

    initGsi();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [tab, googleClientId, onAuthenticated]);

  const handleLocalGooglePick = async (pickedEmail, pickedName = '') => {
    setError('');
    setStatusMessage('');
    setLoading(true);
    try {
      const res = await api.simpleGoogleLogin({
        email: pickedEmail.trim().toLowerCase(),
        name: pickedName.trim() || undefined,
      });
      setPickerOpen(false);
      onAuthenticated(res);
    } catch (err) {
      setError(err.message || 'Could not sign in.');
    } finally {
      setLoading(false);
    }
  };

  const handleAdminSignIn = async (e) => {
    e.preventDefault();
    setError('');
    setStatusMessage('');
    setLoading(true);
    try {
      const res = await api.login({ email: adminId.trim(), password });
      setStatusMessage('Signed in successfully. Redirecting...');
      onAuthenticated(res);
    } catch (err) {
      setError(err.message || 'Invalid Admin ID or password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-[#060f24] via-[#0b1c40] to-[#0f2957] text-white flex flex-col">
      {/* Ambient glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-32 h-[420px] w-[420px] rounded-full bg-blue-500/20 blur-[120px]" />
        <div className="absolute -bottom-40 -right-24 h-[460px] w-[460px] rounded-full bg-cyan-500/15 blur-[130px]" />
        <div className="absolute inset-0 bg-[radial-gradient(rgba(148,163,184,0.08)_1px,transparent_1px)] [background-size:28px_28px]" />
      </div>

      {/* Minimal top header */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/20 border border-blue-300/25">
            <img src="/icon.svg" alt="ScanFix" className="h-6 w-6" />
          </div>
          <span className="text-lg font-bold tracking-tight text-white">ScanFix</span>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-200/75">
          <Building2 className="h-3.5 w-3.5 text-cyan-300" />
          Dr. Bmn College · 9 Floors
        </span>
      </header>

      {/* Main layout */}
      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col lg:flex-row items-center justify-center gap-12 lg:gap-16 px-6 py-6">
        {/* Left Hero */}
        <section className="w-full max-w-xl space-y-7 text-center lg:text-left">
          <div className="space-y-4">
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-white leading-[1.12]">
              Campus issues,{' '}
              <span className="bg-gradient-to-r from-cyan-300 to-blue-300 bg-clip-text text-transparent">
                resolved faster.
              </span>
            </h1>
            <p className="text-base sm:text-lg text-blue-100/75 leading-relaxed max-w-lg mx-auto lg:mx-0">
              Scan a room QR to raise a complaint without logging in. Sign in with Google to track
              your complaints live, or use Admin Login to monitor the live score.
            </p>
          </div>

          <div className="flex justify-center lg:justify-start">
            <button
              type="button"
              onClick={onOpenPublicScan}
              className="inline-flex items-center gap-2.5 rounded-xl bg-cyan-400 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-950/30 hover:bg-cyan-300 transition-colors cursor-pointer"
            >
              <QrCode className="h-5 w-5" />
              Raise Complaint (No Login)
            </button>
          </div>

          <div className="space-y-3.5 text-left max-w-md mx-auto lg:mx-0 pt-1">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-3.5">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-400/15 border border-blue-300/20 text-cyan-300">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">{item.title}</p>
                    <p className="text-xs text-blue-200/70 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right Card: Simple Google Login OR Admin Login */}
        <section className="w-full max-w-md">
          <div className="rounded-2xl border border-blue-300/20 bg-[#0d1f44]/85 p-7 sm:p-8 shadow-2xl shadow-slate-950/50 backdrop-blur-xl space-y-5">
            {/* Mode Switch */}
            <div className="grid grid-cols-2 rounded-xl border border-blue-300/15 bg-[#07132c]/80 p-1">
              <button
                type="button"
                onClick={() => {
                  setTab('google');
                  setError('');
                  setStatusMessage('');
                }}
                className={`rounded-lg py-2 text-xs font-semibold transition-all cursor-pointer ${
                  tab === 'google'
                    ? 'bg-blue-500 text-white shadow-sm'
                    : 'text-blue-200/75 hover:text-white'
                }`}
              >
                User Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('admin');
                  setError('');
                  setStatusMessage('');
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-all cursor-pointer ${
                  tab === 'admin'
                    ? 'bg-blue-500 text-white shadow-sm'
                    : 'text-blue-200/75 hover:text-white'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Admin Login
              </button>
            </div>

            {tab === 'google' ? (
              <div className="space-y-4">
                <div>
                  <h2 className="text-xl font-bold text-white">Sign in to ScanFix</h2>
                  <p className="mt-1 text-xs text-blue-200/70 leading-relaxed">
                    Sign in with Google to view live tracking and notifications on your complaints.
                  </p>
                </div>

                {googleClientId ? (
                  <div className="flex flex-col items-center gap-2 py-2">
                    <div
                      ref={googleBtnRef}
                      className={`flex justify-center w-full min-h-[44px] ${
                        loading ? 'opacity-60 pointer-events-none' : ''
                      }`}
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      setError('');
                      setPickerOpen(true);
                    }}
                    className="flex w-full items-center justify-center gap-3 rounded-md border border-[#dadce0] bg-white px-4 py-3 text-sm font-medium text-[#3c4043] shadow hover:bg-[#f8f9fa] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    <GoogleLogo />
                    <span>Continue with Google</span>
                  </button>
                )}

                {loading && (
                  <div className="flex items-center justify-center gap-2 rounded-xl border border-blue-400/25 bg-blue-500/10 p-3 text-xs text-blue-100">
                    <Loader2 className="h-4 w-4 animate-spin text-cyan-300" />
                    <span>Signing you in...</span>
                  </div>
                )}

                {statusMessage && (
                  <div className="flex items-start gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/15 p-3 text-xs text-emerald-200">
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{statusMessage}</span>
                  </div>
                )}

                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-500/15 p-3 text-xs text-rose-200"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}
              </div>
            ) : (
              <>
                <div>
                  <h2 className="text-xl font-bold text-white">Admin Sign In</h2>
                  <p className="mt-1 text-xs text-blue-200/70">
                    Password is required for administrator access to live score, monthly reports, and complaint resolution.
                  </p>
                </div>

                <form onSubmit={handleAdminSignIn} className="space-y-3.5">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-blue-100/90">
                      Admin ID
                    </label>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-blue-300/60" />
                      <input
                        type="text"
                        value={adminId}
                        onChange={(e) => setAdminId(e.target.value)}
                        placeholder="bmn@123"
                        autoComplete="username"
                        className="w-full rounded-xl border border-blue-300/20 bg-[#081533]/80 pl-10 pr-3.5 py-2.5 text-sm text-white placeholder:text-blue-200/35 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/25"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-blue-100/90">
                      Password <span className="text-rose-400">*</span>
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-blue-300/60" />
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter password"
                        autoComplete="current-password"
                        className="w-full rounded-xl border border-blue-300/20 bg-[#081533]/80 pl-10 pr-3.5 py-2.5 text-sm text-white placeholder:text-blue-200/35 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/25"
                        required
                      />
                    </div>
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-500/15 p-3 text-xs text-rose-200"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-500 to-cyan-500 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-950/40 hover:from-blue-400 hover:to-cyan-400 disabled:opacity-60 transition-all cursor-pointer"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Verifying...
                      </>
                    ) : (
                      <>
                        Sign in to Admin
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </form>
              </>
            )}
          </div>
        </section>
      </main>

      <footer className="relative z-10 py-5 text-center text-xs text-blue-200/45">
        © 2026 ScanFix · Dr. Bmn College Of Home Science
      </footer>

      {/* Local Google Account Chooser Modal (used automatically when GOOGLE_CLIENT_ID is not yet set) */}
      {pickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
          <div className="animate-fade-up w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <GoogleLogo />
                <div>
                  <h3 className="text-base font-bold text-slate-900 leading-tight">
                    Choose an account
                  </h3>
                  <p className="text-[11px] text-slate-500">to continue to ScanFix</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
              {QUICK_LOCAL_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  disabled={loading}
                  onClick={() => handleLocalGooglePick(acc.email, acc.name)}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${acc.color}`}
                  >
                    {acc.initials}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{acc.name}</p>
                    <p className="text-xs text-slate-500 truncate">{acc.email}</p>
                  </div>
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!customEmail.trim()) return;
                handleLocalGooglePick(customEmail, customName);
              }}
              className="space-y-2.5 pt-1"
            >
              <p className="text-[11px] font-semibold text-slate-500">Use another Google account</p>
              <input
                type="email"
                value={customEmail}
                onChange={(e) => setCustomEmail(e.target.value)}
                placeholder="yourname@gmail.com"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                required
              />
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Name (optional)"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              {error && (
                <p className="rounded-lg border border-rose-200 bg-rose-50 p-2 text-xs text-rose-700">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
              >
                {loading ? 'Signing in...' : 'Continue'}
              </button>
            </form>

            <p className="text-[10px] text-center text-slate-400">
              Local account chooser (add <code>GOOGLE_CLIENT_ID</code> in <code>.env</code> for live Google OAuth).
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
