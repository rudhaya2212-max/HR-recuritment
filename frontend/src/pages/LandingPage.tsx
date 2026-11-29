import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  FileSearch,
  Lock,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

export const LandingPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#040914] text-slate-100">
      {/* Top Navbar */}
      <nav className="border-b border-slate-800/80 bg-[#040914]/80 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-600/30">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="font-extrabold text-lg tracking-tight text-white">OFFERTRUST</span>
              <span className="hidden sm:inline-block ml-2 text-xs text-blue-400 font-medium">
                Verify Every Offer, Protect Every Career.
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link to="/qr-verify" className="btn-secondary text-sm py-2">
              <QrCode className="w-4 h-4" />
              Public QR Verify
            </Link>
            <Link to="/auth" className="btn-primary text-sm py-2">
              Launch Portal
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden py-20 lg:py-28 px-6">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-900/25 via-[#040914] to-[#040914] pointer-events-none" />
        <div className="max-w-6xl mx-auto relative z-10 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-300 text-xs font-semibold mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            Enterprise Offer Verification & Recruitment Fraud Shield
          </div>
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-tight mb-6">
            Verify Every Offer.
            <br />
            <span className="bg-gradient-to-r from-blue-400 via-cyan-300 to-indigo-400 bg-clip-text text-transparent">
              Protect Every Career.
            </span>
          </h1>
          <p className="text-slate-300 text-base sm:text-lg max-w-3xl mx-auto mb-10 leading-relaxed">
            OFFERTRUST combines Tesseract OCR, AI scam &amp; clause intelligence, SHA-256 duplicate detection,
            official HR confirmation workflows, privacy-preserving QR verification, and an AES-256-GCM encrypted Offer Vault.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link to="/auth" className="btn-primary px-7 py-3.5 text-base">
              Get Started Now
              <ArrowRight className="w-5 h-5" />
            </Link>
            <Link to="/qr-verify" className="btn-secondary px-7 py-3.5 text-base">
              <QrCode className="w-5 h-5 text-blue-400" />
              Verify Offer via QR / ID
            </Link>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="max-w-7xl mx-auto px-6 pb-20">
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              icon: <FileSearch className="w-6 h-6 text-blue-400" />,
              title: 'OCR & Metadata Forensics',
              desc: 'Extracts company, salary, HR email, and PDF metadata with SHA-256 duplicate fingerprinting.',
            },
            {
              icon: <ShieldAlert className="w-6 h-6 text-amber-400" />,
              title: 'AI Integrity Score (0–100)',
              desc: 'Detects upfront fee scams, lookalike domains, and salary outliers with clear risk explanations.',
            },
            {
              icon: <CheckCircle2 className="w-6 h-6 text-emerald-400" />,
              title: 'Official HR Confirmation',
              desc: 'AI assists detection, while official verification is backed by verified HR and company queues.',
            },
            {
              icon: <QrCode className="w-6 h-6 text-cyan-400" />,
              title: 'Privacy-Safe QR Verification',
              desc: 'Dynamic QR codes validate offer status and SHA-256 integrity without exposing candidate PII.',
            },
            {
              icon: <Lock className="w-6 h-6 text-indigo-400" />,
              title: 'AES-256-GCM Offer Vault',
              desc: 'Separate privacy password, auto-lock, and time-limited password-protected sharing links.',
            },
            {
              icon: <Bot className="w-6 h-6 text-purple-400" />,
              title: 'AI Offer Decoder & Campus Suite',
              desc: 'Detects bonds & non-competes, computes take-home pay, and enforces One-Student-One-Offer.',
            },
          ].map((f) => (
            <div key={f.title} className="glass-panel p-6 hover:border-blue-500/40 transition">
              <div className="w-12 h-12 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center mb-4">
                {f.icon}
              </div>
              <h3 className="text-lg font-bold text-white mb-2">{f.title}</h3>
              <p className="text-sm text-slate-400 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-slate-800/80 py-8 text-center text-xs text-slate-500">
        OFFERTRUST – VERIFY EVERY OFFER, PROTECT EVERY CAREER. • Enterprise Cybersecurity Hackathon Edition
      </footer>
    </div>
  );
};
