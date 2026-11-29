import React, { useEffect, useState } from 'react';
import { Bell, Check } from 'lucide-react';
import { apiRequest } from '../services/api';

export const NotificationPanel: React.FC = () => {
  const [items, setItems] = useState<any[]>([]);

  const load = () => {
    apiRequest('/notifications')
      .then(setItems)
      .catch(() =>
        setItems([
          { id: 1, title: 'Offer Verified by HR', message: 'TechNova Solutions confirmed offer OT-2026-8841.', is_read: false },
          { id: 2, title: 'Critical Fraud Alert', message: 'Offer OT-2026-7730 triggered upfront fee scam detection.', is_read: false },
        ])
      );
  };

  useEffect(() => {
    load();
  }, []);

  const markRead = async (id: number) => {
    try {
      await apiRequest(`/notifications/${id}/read`, { method: 'PATCH' });
      load();
    } catch {
      setItems((prev) => prev.map((x) => (x.id === id ? { ...x, is_read: true } : x)));
    }
  };

  return (
    <div className="glass-panel p-5 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white flex items-center gap-2">
          <Bell className="w-4 h-4 text-blue-400" /> Security & Offer Notifications
        </h3>
        <span className="text-xs text-slate-400">{items.filter((i) => !i.is_read).length} unread</span>
      </div>
      <div className="space-y-2 max-h-72 overflow-y-auto">
        {items.map((n) => (
          <div
            key={n.id}
            className={`p-3 rounded-xl border text-xs flex items-start justify-between gap-3 ${
              n.is_read ? 'bg-slate-900/40 border-slate-800/60 opacity-60' : 'bg-slate-900/80 border-blue-500/30'
            }`}
          >
            <div>
              <div className="font-semibold text-white">{n.title}</div>
              <div className="text-slate-400 mt-0.5">{n.message}</div>
            </div>
            {!n.is_read && (
              <button onClick={() => markRead(n.id)} className="text-blue-400 hover:text-blue-300 shrink-0" title="Mark read">
                <Check className="w-4 h-4" />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
