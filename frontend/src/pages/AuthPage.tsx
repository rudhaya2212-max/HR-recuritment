import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Briefcase,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import characterImg from '../assets/auth-character-3d.jpg';

interface AuthPageProps {
  initialMode?: 'login' | 'register';
}

const ROLE_OPTIONS = [
  { value: 'candidate', label: 'Candidate' },
  { value: 'hr', label: 'HR Manager' },
  { value: 'company', label: 'Company Admin' },
  { value: 'admin', label: 'Super Admin' },
  { value: 'placement_officer', label: 'Placement Officer' },
];

export const AuthPage: React.FC<AuthPageProps> = ({ initialMode = 'login' }) => {
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(() => localStorage.getItem('offertrust_remember_email') || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('candidate');
  const [companyName, setCompanyName] = useState('');
  const [companyDomain, setCompanyDomain] = useState('');
  const [rememberMe, setRememberMe] = useState(Boolean(localStorage.getItem('offertrust_remember_email')));

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showForgotNote, setShowForgotNote] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setError('');
    setSuccess('');
  }, [initialMode]);

  const routeByRole = (r: string) => {
    if (r === 'hr') return '/hr';
    if (r === 'company') return '/company';
    if (r === 'admin') return '/admin';
    if (r === 'placement_officer') return '/campus-placement';
    return '/candidate';
  };

  const validateEmail = (val: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!validateEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (mode === 'register') {
      if (fullName.trim().length < 2) {
        setError('Please enter your full name.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match. Please re-enter carefully.');
        return;
      }
      if ((role === 'hr' || role === 'company') && !companyName.trim()) {
        setError('Company name is required for HR Manager and Company Admin accounts.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        if (rememberMe) {
          localStorage.setItem('offertrust_remember_email', email.trim());
        } else {
          localStorage.removeItem('offertrust_remember_email');
        }
        const u = await login(email.trim(), password);
        setSuccess('Authenticated successfully. Redirecting to your workspace...');
        navigate(routeByRole(u.role));
      } else {
        const u = await register({
          full_name: fullName.trim(),
          email: email.trim(),
          password,
          role,
          company_name: companyName.trim() || undefined,
          company_domain: companyDomain.trim() || undefined,
        });
        setSuccess('Account created successfully. Redirecting...');
        navigate(routeByRole(u.role));
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please verify your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const switchMode = (next: 'login' | 'register') => {
    setMode(next);
    setError('');
    setSuccess('');
    setShowForgotNote(false);
  };

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-gradient-to-br from-[#070e5b] via-[#2a1c7a] to-[#632693] flex items-center justify-center p-4 sm:p-6 lg:p-10">
      {/* Main Split Card */}
      <div className="w-full max-w-5xl bg-white rounded-[2rem] shadow-[0_25px_70px_rgba(4,9,40,0.55)] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* LEFT SECTION: Dark Navy Curved Panel + 3D Character */}
        <div className="lg:col-span-5 relative bg-[#040a46] flex flex-col items-center justify-between pt-8 pb-6 px-6 overflow-hidden min-h-[300px] lg:min-h-[600px]">
          {/* Subtle radial studio lighting */}
          <div className="absolute -top-20 -left-20 w-72 h-72 bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 right-0 w-72 h-72 bg-purple-600/20 rounded-full blur-3xl pointer-events-none" />

          {/* Curved white edge SVG on desktop (matches reference arc) */}
          <svg
            viewBox="0 0 100 600"
            preserveAspectRatio="none"
            className="hidden lg:block absolute top-0 right-0 h-full w-16 text-white pointer-events-none z-10"
          >
            <path d="M100,0 L100,600 L0,600 C70,450 70,150 0,0 Z" fill="currentColor" />
          </svg>

          {/* Brand Pill */}
          <Link
            to="/"
            className="relative z-20 self-start inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-white text-xs font-bold tracking-wider uppercase backdrop-blur-sm hover:bg-white/15 transition"
          >
            <ShieldCheck className="w-4 h-4 text-cyan-300" />
            OFFERTRUST
          </Link>

          {/* 3D Character Illustration inside dark navy circular/curved backdrop */}
          <div className="relative z-10 my-auto flex items-center justify-center w-full pt-4">
            <div className="relative w-56 h-56 sm:w-64 sm:h-64 lg:w-72 lg:h-72 rounded-full bg-gradient-to-b from-[#0b1975]/70 to-[#030734] p-2 shadow-[0_20px_50px_rgba(0,0,0,0.65)] ring-1 ring-blue-400/20 flex items-center justify-center overflow-hidden">
              <img
                src={characterImg}
                alt="OFFERTRUST Enterprise Professional"
                className="w-full h-full object-cover object-top rounded-full scale-105 drop-shadow-[0_12px_25px_rgba(0,0,0,0.7)]"
              />
            </div>
          </div>

          <div className="relative z-20 text-center lg:pr-8 pt-2">
            <p className="text-xs font-medium text-blue-200/80">
              AI-Powered Offer Verification &amp; Fraud Shield
            </p>
          </div>
        </div>

        {/* RIGHT SECTION: White Rounded Auth Form */}
        <div className="lg:col-span-7 bg-white px-6 py-8 sm:px-10 sm:py-10 lg:px-12 flex flex-col justify-center">
          <div className="max-w-md w-full mx-auto">
            {/* Heading & Subtitle */}
            <div className="text-center mb-6">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0b1354] tracking-tight">
                Welcome to OFFERTRUST
              </h1>
              <p className="text-xs sm:text-sm font-medium text-slate-500 mt-1">
                Verify Every Offer, Protect Every Career.
              </p>
            </div>

            {/* Login / Register Pill Toggle */}
            <div className="grid grid-cols-2 p-1 rounded-full bg-slate-100 border border-slate-200 mb-6">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`py-2 rounded-full text-xs sm:text-sm font-semibold transition ${mode === 'login'
                  ? 'bg-gradient-to-r from-[#0b1775] to-[#5b21b6] text-white shadow-md'
                  : 'text-slate-600 hover:text-[#0b1354]'
                  }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`py-2 rounded-full text-xs sm:text-sm font-semibold transition ${mode === 'register'
                  ? 'bg-gradient-to-r from-[#0b1775] to-[#5b21b6] text-white shadow-md'
                  : 'text-slate-600 hover:text-[#0b1354]'
                  }`}
              >
                Create Account
              </button>
            </div>

            {/* Error / Success Alerts */}
            {error && (
              <div role="alert" className="mb-4 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}
            {success && (
              <div role="status" aria-live="polite" className="mb-4 p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{success}</span>
              </div>
            )}
            {showForgotNote && (
              <div className="mb-4 p-3 rounded-2xl bg-blue-50 border border-blue-200 text-[#0b1354] text-xs">
                Password recovery uses OTP verification. Sign in or contact your organization&apos;s Super Admin, or visit{' '}
                <Link to="/privacy-security" className="font-semibold underline text-indigo-700">
                  Privacy &amp; Security Center
                </Link>
                .
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
              {/* Full Name (Register only) */}
              {mode === 'register' && (
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  <input
                    type="text"
                    aria-label="Full Name"
                    placeholder="Full Name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full pl-11 pr-4 py-3 rounded-full border border-slate-300 bg-white text-sm text-[#0b1354] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-600 transition"
                    required
                  />
                </div>
              )}

              {/* Email Address */}
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="email"
                  aria-label="Email Address"
                  placeholder="Email Address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 rounded-full border border-slate-300 bg-white text-sm text-[#0b1354] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-600 transition"
                  required
                />
              </div>

              {/* Password */}
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  aria-label="Password"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-11 pr-11 py-3 rounded-full border border-slate-300 bg-white text-sm text-[#0b1354] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-600 transition"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0b1354] transition"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Confirm Password & Account Role (Register only) */}
              {mode === 'register' && (
                <>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" aria-hidden="true" />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      aria-label="Confirm Password"
                      placeholder="Confirm Password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full pl-11 pr-11 py-3 rounded-full border border-slate-300 bg-white text-sm text-[#0b1354] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-600 transition"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((v) => !v)}
                      aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0b1354] transition"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  <div className="relative">
                    <Briefcase className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      aria-label="Account Role"
                      className="w-full pl-11 pr-4 py-3 rounded-full border border-slate-300 bg-white text-sm text-[#0b1354] focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-600 transition"
                    >
                      {ROLE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {(role === 'hr' || role === 'company') && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="relative">
                        <Building2 className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          placeholder="Company Name"
                          value={companyName}
                          onChange={(e) => setCompanyName(e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 rounded-full border border-slate-300 bg-white text-xs text-[#0b1354] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-600"
                          required
                        />
                      </div>
                      <input
                        type="text"
                        placeholder="Domain (e.g. technova.io)"
                        value={companyDomain}
                        onChange={(e) => setCompanyDomain(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-full border border-slate-300 bg-white text-xs text-[#0b1354] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-600"
                      />
                    </div>
                  )}
                </>
              )}

              {/* Remember Me + Forgot Password (Login only) */}
              {mode === 'login' && (
                <div className="flex items-center justify-between text-xs px-1 pt-0.5">
                  <label className="flex items-center gap-2 text-slate-600 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    Remember Me
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowForgotNote((v) => !v)}
                    className="font-semibold text-[#1d2d9c] hover:text-purple-700 hover:underline transition"
                  >
                    Forgot Password?
                  </button>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 mt-2 rounded-full bg-gradient-to-r from-[#0b1775] via-[#2b2a99] to-[#6b21a8] hover:from-[#12229d] hover:to-[#7e22ce] text-white font-semibold text-sm shadow-lg shadow-indigo-900/25 transition-all duration-200 disabled:opacity-50"
              >
                {submitting
                  ? mode === 'login'
                    ? 'Signing In...'
                    : 'Creating Account...'
                  : mode === 'login'
                    ? 'Sign In'
                    : 'Create Account'}
              </button>
            </form>

            {/* Bottom Toggle Link */}
            <p className="text-center text-xs text-slate-500 mt-5">
              {mode === 'login' ? (
                <>
                  Don&apos;t have an Account?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className="font-bold text-[#0b1354] hover:text-purple-700 underline"
                  >
                    Sign Up
                  </button>
                </>
              ) : (
                <>
                  Already have an Account?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="font-bold text-[#0b1354] hover:text-purple-700 underline"
                  >
                    Login
                  </button>
                </>
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
