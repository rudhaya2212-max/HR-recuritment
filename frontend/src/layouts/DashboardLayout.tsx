import React, { useEffect, useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  Bell,
  Bot,
  Building2,
  CheckSquare,
  FileSearch,
  FileText,
  GraduationCap,
  History,
  KeyRound,
  LayoutDashboard,
  Lock,
  QrCode,
  Scale,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { NavItem, Sidebar } from '../components/Sidebar';
import { Navbar } from '../components/Navbar';

const NAV_ITEMS: NavItem[] = [
  { label: 'Candidate Dashboard', to: '/candidate', icon: <LayoutDashboard className="w-4 h-4" />, roles: ['candidate', 'admin'] },
  { label: 'HR Dashboard', to: '/hr', icon: <CheckSquare className="w-4 h-4" />, roles: ['hr', 'company', 'admin'] },
  { label: 'Company Dashboard', to: '/company', icon: <Building2 className="w-4 h-4" />, roles: ['company', 'hr', 'admin'] },
  { label: 'Super Admin', to: '/admin', icon: <ShieldAlert className="w-4 h-4" />, roles: ['admin'] },
  { label: 'Upload Offer', to: '/upload-offer', icon: <Upload className="w-4 h-4" /> },
  { label: 'OCR Extraction', to: '/ocr-extraction', icon: <FileSearch className="w-4 h-4" /> },
  { label: 'AI Verification', to: '/ai-results', icon: <Activity className="w-4 h-4" /> },
  { label: 'Integrity Score', to: '/integrity-score', icon: <Award className="w-4 h-4" /> },
  { label: 'Offer Decoder', to: '/offer-decoder', icon: <FileText className="w-4 h-4" /> },
  { label: 'Salary Comparison', to: '/salary-comparison', icon: <Scale className="w-4 h-4" /> },
  { label: 'Company Trust', to: '/company-trust', icon: <ShieldCheck className="w-4 h-4" /> },
  { label: 'QR Verification', to: '/qr-verify', icon: <QrCode className="w-4 h-4" /> },
  { label: 'Bulk Verification', to: '/bulk-verification', icon: <BarChart3 className="w-4 h-4" />, roles: ['hr', 'company', 'admin', 'placement_officer'] },
  { label: 'Campus Placement', to: '/campus-placement', icon: <GraduationCap className="w-4 h-4" /> },
  { label: 'Secure Offer Vault', to: '/vault', icon: <Lock className="w-4 h-4" /> },
  { label: 'Privacy & Security', to: '/privacy-security', icon: <Shield className="w-4 h-4" /> },
  { label: 'OTP / MFA', to: '/otp-verification', icon: <KeyRound className="w-4 h-4" /> },
  { label: 'Access History', to: '/access-history', icon: <History className="w-4 h-4" /> },
  { label: 'Fraud Reporting', to: '/fraud-reporting', icon: <ShieldAlert className="w-4 h-4" /> },
  { label: 'AI Fraud Chatbot', to: '/ai-chatbot', icon: <Bot className="w-4 h-4" /> },
  { label: 'Notifications', to: '/notifications', icon: <Bell className="w-4 h-4" /> },
  { label: 'User Settings', to: '/settings', icon: <Settings className="w-4 h-4" /> },
];

export const DashboardLayout: React.FC<{ title?: string; subtitle?: string; children: React.ReactNode }> = ({
  title = 'OFFERTRUST Security Workspace',
  subtitle,
  children,
}) => {
  const { isLocked, unlockSession } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && sidebarOpen) {
        setSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sidebarOpen]);

  return (
    <div className="min-h-screen bg-[#040914] text-slate-100 flex">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-blue-600 focus:text-white focus:font-semibold"
      >
        Skip to main content
      </a>

      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/70 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <Sidebar items={NAV_ITEMS} open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0">
        <Navbar title={title} subtitle={subtitle} onMenuClick={() => setSidebarOpen(true)} />
        <main id="main-content" tabIndex={-1} className="flex-1 p-5 lg:p-8 max-w-7xl w-full mx-auto focus:outline-none">
          {children}
        </main>
      </div>

      {isLocked && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="session-lock-title"
          className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-xl flex items-center justify-center p-4"
        >
          <div className="glass-panel max-w-md w-full p-8 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center mx-auto">
              <Lock className="w-7 h-7 text-blue-400" aria-hidden="true" />
            </div>
            <h2 id="session-lock-title" className="text-xl font-bold text-white">Session Auto-Locked</h2>
            <p className="text-sm text-slate-300">
              For your security, OFFERTRUST locked this session after 15 minutes of inactivity.
            </p>
            <button onClick={unlockSession} className="btn-primary w-full">
              Resume Secure Session
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
