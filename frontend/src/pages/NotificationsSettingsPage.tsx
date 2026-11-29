import React, { useEffect, useState } from 'react';
import { Bell, Check, Settings, UserCheck } from 'lucide-react';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';

export const NotificationsPage: React.FC = () => {
  const [notifs, setNotifs] = useState<any[]>([]);

  const load = () => {
    apiRequest('/notifications').then(setNotifs).catch(() => setNotifs([]));
  };

  useEffect(() => {
    load();
  }, []);

  const markRead = async (id: number) => {
    await apiRequest(`/notifications/${id}/read`, { method: 'PATCH' });
    load();
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-white">Notifications & Security Alerts</h1>
        <p className="text-sm text-slate-400">Real-time offer verification updates, expiry reminders, and fraud alerts.</p>
      </div>
      <div className="space-y-3">
        {notifs.length === 0 ? (
          <div className="glass-panel p-6 text-center text-slate-500 text-sm">No notifications.</div>
        ) : (
          notifs.map((n) => (
            <div key={n.id} className={`glass-panel p-4 flex items-start justify-between gap-4 ${n.is_read ? 'opacity-60' : 'border-blue-500/40'}`}>
              <div className="flex items-start gap-3">
                <Bell className="w-5 h-5 text-blue-400 mt-0.5 shrink-0" />
                <div>
                  <div className="font-semibold text-white text-sm">{n.title}</div>
                  <div className="text-xs text-slate-300 mt-0.5">{n.message}</div>
                </div>
              </div>
              {!n.is_read && (
                <button onClick={() => markRead(n.id)} className="btn-secondary text-xs py-1 px-2.5 shrink-0">
                  <Check className="w-3.5 h-3.5" /> Read
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export const UserSettingsPage: React.FC = () => {
  const { user } = useAuth();
  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-white">User Profile & Settings</h1>
        <p className="text-sm text-slate-400">Manage account metadata, role permissions, and session security.</p>
      </div>
      <div className="glass-panel p-6 space-y-4">
        <div className="flex items-center gap-3 pb-4 border-b border-slate-800">
          <div className="w-12 h-12 rounded-2xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center">
            <Settings className="w-6 h-6 text-blue-400" />
          </div>
          <div>
            <div className="font-bold text-white">{user?.full_name}</div>
            <div className="text-xs text-slate-400 font-mono">{user?.email}</div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div className="p-3 rounded-xl bg-slate-900/70">
            <div className="text-xs text-slate-400">Assigned Role</div>
            <div className="font-semibold text-blue-300 capitalize mt-0.5">{user?.role}</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-900/70">
            <div className="text-xs text-slate-400">MFA / OTP Status</div>
            <div className="font-semibold text-emerald-400 mt-0.5 flex items-center gap-1">
              <UserCheck className="w-4 h-4" /> {user?.mfa_enabled ? 'Enabled' : 'Prototype Ready'}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-slate-900/70">
            <div className="text-xs text-slate-400">Vault Privacy Password</div>
            <div className="font-semibold text-white mt-0.5">{user?.has_privacy_password ? 'Configured' : 'Not Set'}</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-900/70">
            <div className="text-xs text-slate-400">Inactivity Auto-Lock</div>
            <div className="font-semibold text-white mt-0.5">15 Minutes</div>
          </div>
        </div>
      </div>
    </div>
  );
};
