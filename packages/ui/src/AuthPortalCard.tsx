'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
  UtensilsCrossed,
} from 'lucide-react';
import { GlassCard } from './GlassCard';
import { SpringButton } from './SpringButton';
import { registerCapacitorPush } from './CapacitorPushBridge';
import {
  getFirebaseAuth,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  type ConfirmationResult,
} from './firebaseAuth';

export type PortalRole = 'CUSTOMER' | 'SHOPKEEPER' | 'RIDER';

export interface PortalUser {
  id: string;
  email: string;
  name: string;
  role: PortalRole;
}

interface AuthPortalCardProps {
  role: PortalRole;
  title: string;
  subtitle: string;
  apiBase?: string;
  bare?: boolean;
  onAuthenticated?: (user: PortalUser, accessToken: string) => void;
}

const PASSWORD_RULES = [
  { label: '8+ chars', test: (p: string) => p.length >= 8 },
  { label: 'Uppercase', test: (p: string) => /[A-Z]/.test(p) },
  { label: 'Number', test: (p: string) => /[0-9]/.test(p) },
  { label: 'Special', test: (p: string) => /[^A-Za-z0-9]/.test(p) },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthPortalCard({
  role,
  title,
  subtitle,
  apiBase = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1',
  bare = false,
  onAuthenticated,
}: AuthPortalCardProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [authMethod, setAuthMethod] = useState<'phone' | 'email'>('phone');
  const [otpStep, setOtpStep] = useState<'phone' | 'otp'>('phone');
  const [otpCode, setOtpCode] = useState('');
  const [demoOtpHint, setDemoOtpHint] = useState<string | null>(null);
  const [verifyingProgress, setVerifyingProgress] = useState(0);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<PortalUser | null>(null);
  const [firebaseConfirmation, setFirebaseConfirmation] = useState<ConfirmationResult | null>(null);
  const recaptchaVerifierRef = useRef<RecaptchaVerifier | null>(null);
  const recaptchaContainerRef = useRef<HTMLDivElement>(null);
  const googleRef = useRef<HTMLDivElement>(null);
  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  const emailInvalid = email.length > 0 && !EMAIL_RE.test(email);

  useEffect(() => {
    if (!googleClientId || !googleRef.current || user) return;

    let unmounted = false;
    const initGsi = () => {
      const g = (window as unknown as {
        google?: {
          accounts: {
            id: {
              initialize: (c: {
                client_id: string;
                callback: (r: { credential?: string }) => void;
              }) => void;
              renderButton: (el: HTMLElement, o: Record<string, unknown>) => void;
            };
          };
        };
      }).google;

      if (!g || !googleRef.current || unmounted) return;

      try {
        g.accounts.id.initialize({
          client_id: googleClientId,
          callback: async (res) => {
            if (!res.credential) return;
            setError(null);
            try {
              const r = await fetch(`${apiBase}/auth/google`, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ idToken: res.credential, role }),
              });
              const data = (await r.json()) as {
                user?: PortalUser;
                accessToken?: string;
                message?: string;
              };
              if (!r.ok || !data.user || !data.accessToken) {
                throw new Error(data.message ?? 'Google sign-in failed');
              }
              setUser(data.user);
              void registerCapacitorPush(data.accessToken, apiBase);
              onAuthenticated?.(data.user, data.accessToken);
            } catch (err) {
              setError(err instanceof Error ? err.message : 'Google sign-in failed');
            }
          },
        });

        googleRef.current.innerHTML = '';
        g.accounts.id.renderButton(googleRef.current, {
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          width: 300,
        });
      } catch {
        // Suppress GSI origin or re-init warnings
      }
    };

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]',
    );

    if (existingScript) {
      if ((window as unknown as { google?: unknown }).google) {
        initGsi();
      } else {
        existingScript.addEventListener('load', initGsi);
      }
    } else {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.onload = initGsi;
      document.body.appendChild(script);
    }

    return () => {
      unmounted = true;
    };
  }, [apiBase, googleClientId, onAuthenticated, role, user]);

  const handleDirectGoogleLogin = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const r = await fetch(`${apiBase}/auth/google`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: 'demo-google-token', role }),
      });
      const data = (await r.json()) as {
        user?: PortalUser;
        accessToken?: string;
        message?: string;
      };
      if (!r.ok || !data.user || !data.accessToken) {
        throw new Error(data.message ?? 'Google sign-in failed');
      }
      setUser(data.user);
      void registerCapacitorPush(data.accessToken, apiBase);
      onAuthenticated?.(data.user, data.accessToken);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const rawDigits = phone.replace(/\D/g, '').slice(-10);
    if (rawDigits.length !== 10) {
      setError('Enter a valid 10-digit Indian mobile number');
      setSubmitting(false);
      return;
    }
    const e164Phone = `+91${rawDigits}`;

    const fbAuth = getFirebaseAuth();
    if (fbAuth && typeof window !== 'undefined') {
      try {
        if (!recaptchaVerifierRef.current) {
          recaptchaVerifierRef.current = new RecaptchaVerifier(
            fbAuth,
            'recaptcha-container',
            {
              size: 'invisible',
              callback: () => {},
            },
          );
        }
        const confirmation = await signInWithPhoneNumber(
          fbAuth,
          e164Phone,
          recaptchaVerifierRef.current,
        );
        setFirebaseConfirmation(confirmation);
        setDemoOtpHint(null);
        setOtpCode('');
        setOtpStep('otp');
        setSubmitting(false);
        return;
      } catch (fbErr) {
        console.warn('Firebase phone auth fallback to backend OTP:', fbErr);
        if (recaptchaVerifierRef.current) {
          try {
            recaptchaVerifierRef.current.clear();
          } catch {}
          recaptchaVerifierRef.current = null;
        }
      }
    }

    try {
      const res = await fetch(`${apiBase}/auth/phone/send-otp`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: e164Phone, role }),
      });
      const data = (await res.json()) as {
        sent?: boolean;
        demoOtp?: string;
        message?: string | string[];
      };
      if (!res.ok || !data.sent) {
        const msg = Array.isArray(data.message)
          ? data.message[0]
          : data.message;
        throw new Error(msg ?? 'Enter a valid 10-digit +91 mobile number');
      }
      setDemoOtpHint(data.demoOtp ?? null);
      if (data.demoOtp) {
        setOtpCode(data.demoOtp);
      } else {
        setOtpCode('');
      }
      setOtpStep('otp');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send OTP');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    setVerifyingProgress(25);
    const progTimer = setInterval(() => {
      setVerifyingProgress((p) => (p >= 85 ? 85 : p + 20));
    }, 120);

    if (firebaseConfirmation) {
      try {
        const userCred = await firebaseConfirmation.confirm(otpCode);
        const idToken = await userCred.user.getIdToken();

        const res = await fetch(`${apiBase}/auth/phone/firebase`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            idToken,
            role,
            name: name.trim() || undefined,
          }),
        });

        const data = (await res.json()) as {
          user?: PortalUser;
          accessToken?: string;
          message?: string | string[];
        };
        if (!res.ok || !data.user || !data.accessToken) {
          const msg = Array.isArray(data.message)
            ? data.message[0]
            : data.message;
          throw new Error(msg ?? 'Firebase authentication failed on backend');
        }

        setVerifyingProgress(100);
        setUser(data.user);
        void registerCapacitorPush(data.accessToken, apiBase);
        onAuthenticated?.(data.user, data.accessToken);
        return;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Invalid OTP code');
        return;
      } finally {
        clearInterval(progTimer);
        setSubmitting(false);
        setVerifyingProgress(0);
      }
    }

    try {
      await new Promise((r) => setTimeout(r, 350));
      const rawDigits = phone.replace(/\D/g, '').slice(-10);
      const e164Phone = `+91${rawDigits}`;
      const res = await fetch(`${apiBase}/auth/phone/verify-otp`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: e164Phone,
          otp: otpCode,
          name: name.trim() || undefined,
          role,
        }),
      });
      const data = (await res.json()) as {
        user?: PortalUser;
        accessToken?: string;
        message?: string | string[];
      };
      if (!res.ok || !data.user || !data.accessToken) {
        const msg = Array.isArray(data.message)
          ? data.message[0]
          : data.message;
        throw new Error(msg ?? 'Invalid OTP');
      }
      setVerifyingProgress(100);
      setUser(data.user);
      void registerCapacitorPush(data.accessToken, apiBase);
      onAuthenticated?.(data.user, data.accessToken);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OTP verification failed');
    } finally {
      clearInterval(progTimer);
      setSubmitting(false);
      setVerifyingProgress(0);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (emailInvalid) return;
    setError(null);
    setSubmitting(true);
    try {
      const endpoint = mode === 'signup' ? '/auth/signup' : '/auth/login';
      const payload =
        mode === 'signup'
          ? { name, email, password, phone: phone || undefined, role }
          : { email, password, role };

      const res = await fetch(`${apiBase}${endpoint}`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        user?: PortalUser;
        accessToken?: string;
        message?: string;
      };
      if (!res.ok || !data.user || !data.accessToken) {
        throw new Error(
          typeof data.message === 'string'
            ? data.message
            : 'Authentication failed. Check your details.',
        );
      }
      setUser(data.user);
      void registerCapacitorPush(data.accessToken, apiBase);
      onAuthenticated?.(data.user, data.accessToken);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (user) {
    return (
      <GlassCard className="mx-auto w-full max-w-md text-center">
        <ShieldCheck className="mx-auto mb-3 h-9 w-9 text-[var(--accent)]" />
        <h1 className="text-xl font-bold">{user.name}</h1>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          {user.email} • Verified {user.role}
        </p>
      </GlassCard>
    );
  }

  const wrap = (content: React.ReactNode) =>
    bare ? (
      <div className="w-full">{content}</div>
    ) : (
      <GlassCard className="mx-auto w-full max-w-md p-6 sm:p-7">
        {content}
      </GlassCard>
    );

  if (authMethod === 'phone' && otpStep === 'otp') {
    return wrap(
      <>
        <button
          type="button"
          onClick={() => {
            setOtpStep('phone');
            setError(null);
          }}
          aria-label="Back to phone number"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        <div className="mt-4 flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">Enter OTP</h1>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              We&apos;ve sent a 6-digit OTP to your phone number.
            </p>
          </div>
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent)]/12 text-[var(--accent)]">
            <UtensilsCrossed className="h-6 w-6" />
          </div>
        </div>

        {demoOtpHint && (
          <button
            type="button"
            onClick={() => setOtpCode(demoOtpHint)}
            className="mt-3 flex w-full items-center justify-between rounded-xl bg-[var(--accent)]/10 px-3.5 py-2.5 text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent)]/15 transition cursor-pointer"
          >
            <span>
              Demo OTP: <span className="font-mono font-extrabold">{demoOtpHint}</span>
            </span>
            <span className="text-[11px] font-bold underline">Click to fill</span>
          </button>
        )}

        <form onSubmit={(e) => void handleVerifyOtp(e)} className="mt-4 flex flex-col gap-3">
          <div className="overflow-hidden rounded-2xl border border-black/10 bg-black/5 dark:border-white/12 dark:bg-white/5">
            <div className="border-b border-black/8 px-4 py-2.5 dark:border-white/10">
              <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
                Phone number
              </p>
              <p className="mt-0.5 text-sm font-bold">
                IN +91 &nbsp;{phone.replace(/\D/g, '').slice(-10)}
              </p>
            </div>
            <div className="px-4 py-2.5">
              <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                One time password
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                autoFocus
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                placeholder="6-digit OTP"
                className="mt-0.5 w-full bg-transparent text-base font-extrabold tracking-[0.25em] outline-none placeholder:tracking-normal placeholder:font-normal placeholder:text-sm"
              />
            </div>
          </div>

          {error && (
            <p role="alert" className="pl-1 text-xs font-medium text-red-500">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || otpCode.length < 6}
            className="relative mt-1 flex w-full items-center justify-center overflow-hidden rounded-full bg-[var(--accent)]/75 py-3 text-xs font-extrabold uppercase tracking-wider text-white shadow-md shadow-blue-500/20 transition hover:bg-[var(--accent)] disabled:opacity-60 cursor-pointer"
          >
            {submitting && (
              <span
                style={{ width: `${verifyingProgress}%` }}
                className="absolute inset-y-0 left-0 bg-[var(--accent)] transition-all duration-150"
              />
            )}
            <span className="relative z-10">
              {submitting ? 'VERIFYING OTP...' : 'VERIFY OTP'}
            </span>
          </button>
        </form>
      </>,
    );
  }

  return wrap(
    <>
      {/* Clean Swiggy + Apple Minimal Login Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            {mode === 'login' ? 'Login' : 'Sign up'}
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            or{' '}
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'login' ? 'signup' : 'login');
                setError(null);
              }}
              className="font-bold text-[var(--accent)] hover:underline cursor-pointer"
            >
              {mode === 'login' ? 'create an account' : 'login to your account'}
            </button>
          </p>
          <div className="mt-3 h-0.5 w-7 rounded-full bg-[var(--accent)]" />
        </div>

        <div className="flex h-13 w-13 shrink-0 flex-col items-center justify-center rounded-2xl bg-[var(--accent)]/12 text-[var(--accent)]">
          <UtensilsCrossed className="h-6 w-6" />
        </div>
      </div>

      <p className="mt-3 text-xs text-[var(--text-secondary)]">
        <span className="font-semibold text-[var(--text-primary)]">{title}</span> •{' '}
        {subtitle}
      </p>

      <div>
        {authMethod === 'phone' ? (
          <form onSubmit={(e) => void handleSendOtp(e)} className="mt-5 flex flex-col gap-3">
            {mode === 'signup' && (
              <label className="relative">
                <User className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full Name"
                  autoComplete="name"
                  className="w-full rounded-2xl border border-black/10 bg-black/5 py-3 pl-11 pr-4 text-sm outline-none focus:ring-2 focus:ring-[var(--accent)] dark:border-white/12 dark:bg-white/10"
                />
              </label>
            )}
            <div className="flex items-center gap-2 rounded-2xl border border-black/10 bg-black/5 px-4 py-3 focus-within:ring-2 focus-within:ring-[var(--accent)] dark:border-white/12 dark:bg-white/10">
              <span className="shrink-0 border-r border-black/15 pr-2.5 text-xs font-bold text-[var(--text-secondary)] dark:border-white/15">
                IN +91
              </span>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                placeholder="Phone number"
                autoComplete="tel-national"
                className="w-full bg-transparent text-sm font-semibold outline-none placeholder:font-normal placeholder:text-[var(--text-secondary)]"
              />
            </div>

            {error && (
              <p role="alert" className="pl-1 text-xs font-medium text-red-500">
                {error}
              </p>
            )}

            <SpringButton type="submit" disabled={submitting} className="mt-1 w-full py-3">
              {submitting ? 'Sending OTP...' : mode === 'signup' ? 'SIGN UP' : 'LOGIN'}
            </SpringButton>

            <div id="recaptcha-container" ref={recaptchaContainerRef} />

            <button
              type="button"
              onClick={() => {
                setAuthMethod('email');
                setError(null);
              }}
              className="mt-1 text-center text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer"
            >
              Use Email &amp; Password instead
            </button>
          </form>
        ) : (
          <>
            <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 flex flex-col gap-3">
          {mode === 'signup' && (
            <>
              <label className="relative">
                <User className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full Name"
                  autoComplete="name"
                  className="w-full rounded-full bg-black/5 py-3 pl-11 pr-4 text-sm outline-none focus:ring-2 focus:ring-[var(--accent)] dark:bg-white/10"
                />
              </label>
              <label className="relative">
                <Phone className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Mobile Number (+919876543210)"
                  autoComplete="tel"
                  className="w-full rounded-full bg-black/5 py-3 pl-11 pr-4 text-sm outline-none focus:ring-2 focus:ring-[var(--accent)] dark:bg-white/10"
                />
              </label>
            </>
          )}

          <div>
            <label className="relative block">
              <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email Address"
                autoComplete="email"
                className={`w-full rounded-full bg-black/5 py-3 pl-11 pr-4 text-sm outline-none transition dark:bg-white/10 ${
                  emailInvalid
                    ? 'ring-2 ring-red-500/80'
                    : 'focus:ring-2 focus:ring-[var(--accent)]'
                }`}
              />
            </label>
            {emailInvalid && (
              <p className="mt-1 pl-4 text-xs font-medium text-red-500">
                That email doesn&apos;t look right
              </p>
            )}
          </div>

          <div className="relative">
            <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
            <input
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              className="w-full rounded-full bg-black/5 py-3 pl-11 pr-11 text-sm outline-none focus:ring-2 focus:ring-[var(--accent)] dark:bg-white/10"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] cursor-pointer"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {mode === 'login' ? (
            <div className="flex items-center justify-between px-1 pt-0.5 text-xs">
              <label className="inline-flex cursor-pointer items-center gap-2 text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={keepSignedIn}
                  onChange={(e) => setKeepSignedIn(e.target.checked)}
                  className="h-4 w-4 rounded accent-[var(--accent)]"
                />
                <span>Keep me signed in</span>
              </label>
              <span className="font-semibold text-[var(--accent)]">
                Forgot Password?
              </span>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-1.5 px-2 pt-1 text-[11px]">
              {PASSWORD_RULES.map((rule) => {
                const ok = rule.test(password);
                return (
                  <span
                    key={rule.label}
                    className={`inline-flex items-center gap-1 ${
                      ok ? 'font-semibold text-emerald-500' : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    <Check className="h-3 w-3" />
                    {rule.label}
                  </span>
                );
              })}
            </div>
          )}

          {error && (
            <p role="alert" className="pl-2 text-xs font-medium text-red-500">
              {error}
            </p>
          )}

          <SpringButton type="submit" disabled={submitting} className="mt-2 w-full py-3">
            {submitting
              ? 'Please wait...'
              : mode === 'signup'
                ? 'Sign Up'
                : 'Log In'}
          </SpringButton>
        </form>
        <button
          type="button"
          onClick={() => {
            setAuthMethod('phone');
            setOtpStep('phone');
            setError(null);
          }}
          className="mt-3 block w-full text-center text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer"
        >
          Use Phone Number &amp; OTP instead
        </button>
      </>
        )}

        <div className="my-5 flex items-center gap-3 text-xs text-[var(--text-secondary)]">
          <span className="h-px flex-1 bg-black/10 dark:bg-white/10" />
          <span>Or continue with</span>
          <span className="h-px flex-1 bg-black/10 dark:bg-white/10" />
        </div>

        <div className="flex flex-col gap-2.5">
          {googleClientId && (
            <div ref={googleRef} className="flex justify-center min-h-[44px]" />
          )}
          <button
            type="button"
            onClick={() => void handleDirectGoogleLogin()}
            disabled={submitting}
            className="liquid-glass inline-flex items-center justify-center gap-2.5 rounded-full py-2.5 px-4 text-xs font-bold cursor-pointer hover:opacity-90 border border-black/10 dark:border-white/15"
          >
            <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.2.8 3.9 1.5l2.7-2.6C16.9 3.3 14.7 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"
              />
            </svg>
            <span>{googleClientId ? 'Instant Sign In with Google (Demo / Dev)' : 'Sign In with Google'}</span>
          </button>
        </div>

        <p className="mt-4 text-center text-[11px] leading-relaxed text-[var(--text-secondary)]">
          By clicking on {mode === 'login' ? 'Login' : 'Sign Up'}, I accept the{' '}
          <a
            href="/terms"
            className="font-semibold text-[var(--text-primary)] underline-offset-2 hover:underline"
          >
            Terms &amp; Conditions
          </a>{' '}
          &amp;{' '}
          <a
            href="/privacy"
            className="font-semibold text-[var(--text-primary)] underline-offset-2 hover:underline"
          >
            Privacy Policy
          </a>
          .
        </p>
      </div>
    </>,
  );
}
