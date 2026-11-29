import React from 'react';
import { Link } from 'react-router-dom';
import { Bell, Lock, Menu, Shield } from 'lucide-react';

interface NavbarProps {
  title: string;
  subtitle?: string;
  onMenuClick: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ title, subtitle, onMenuClick }) => {
  return (
    <header className="sticky top-0 z-30 bg-[#040914]/90 backdrop-blur-md border-b border-slate-800/80 px-5 lg:px-8 py-4 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 rounded-xl bg-slate-800/80 text-slate-200 hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
        </button>
        <div>
          <h1 className="text-lg lg:text-xl font-bold text-white tracking-tight">{title}</h1>
          {subtitle && <p className="text-xs text-slate-400">{subtitle}</p>}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Link
          to="/privacy-security"
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-300 border border-emerald-500/20"
        >
          <Shield className="w-3.5 h-3.5" aria-hidden="true" /> AES-256-GCM Protected
        </Link>
        <Link
          to="/notifications"
          aria-label="View notifications"
          className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition focus:outline-none focus:ring-2 focus:ring-blue-500"
          title="Notifications"
        >
          <Bell className="w-4 h-4" aria-hidden="true" />
        </Link>
        <Link
          to="/vault"
          aria-label="Open Secure Offer Vault"
          className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-blue-300 hover:text-blue-200 hover:border-blue-500/40 transition focus:outline-none focus:ring-2 focus:ring-blue-500"
          title="Offer Vault"
        >
          <Lock className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>
    </header>
  );
};
