import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export interface NavItem {
  label: string;
  to: string;
  icon: React.ReactNode;
  roles?: string[];
}

interface SidebarProps {
  items: NavItem[];
  open: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ items, open, onClose }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const visibleNav = items.filter((item) => !item.roles || (user && item.roles.includes(user.role)));

  return (
    <aside
      className={`fixed lg:static inset-y-0 left-0 z-50 w-68 bg-[#070F21] border-r border-slate-800/80 flex flex-col transition-transform duration-200 ${open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
    >
      <div className="p-5 border-b border-slate-800/80 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-600/30">
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="font-extrabold tracking-tight text-white text-base leading-none">OFFERTRUST</div>
            <div className="text-[10px] text-blue-400 font-semibold tracking-wider uppercase mt-0.5">
              Zero-Trust Verify
            </div>
          </div>
        </Link>
        <button
          type="button"
          className="lg:hidden text-slate-400 hover:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 rounded-lg p-1"
          onClick={onClose}
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto p-3 space-y-1">
        {visibleNav.map((item) => {
          const active = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={onClose}
              aria-current={active ? 'page' : undefined}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-blue-500/60 ${active
                  ? 'bg-gradient-to-r from-blue-600/25 to-indigo-600/15 text-blue-300 border border-blue-500/30'
                  : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800/60'
                }`}
            >
              <span aria-hidden="true">{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800/80 space-y-3">
        {user && (
          <div className="bg-slate-900/90 rounded-xl p-3 border border-slate-800">
            <div className="text-xs font-semibold text-white truncate">{user.full_name}</div>
            <div className="text-[11px] text-slate-400 truncate">{user.email}</div>
            <span className="inline-block mt-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-blue-500/15 text-blue-300 border border-blue-500/30">
              {user.role.replace('_', ' ')}
            </span>
          </div>
        )}
        <button
          onClick={() => {
            logout();
            navigate('/login');
          }}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 transition"
        >
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </div>
    </aside>
  );
};
