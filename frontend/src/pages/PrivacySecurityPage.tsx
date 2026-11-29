import React, { useEffect, useState } from 'react';
import { Download, History, KeyRound, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';

export const PrivacySecurityPage: React.FC<{ initialTab?: 'security' | 'otp' | 'history' }> = ({
  initialTab = 'security',
}) => {
  const { user, refreshUser } = useAuth();
  const [logs, setLogs] = useState<any[]>([]);
  const [otpPreview, setOtpPreview] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [privacyPwd, setPrivacyPwd] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    apiRequest('/audit-logs').then(setLogs).catch(() => setLogs([]));
  }, []);

  const requestOtp = async () => {
    if (!user) return;
    const res = await apiRequest<{ simulated_otp_preview: string; message: string }>(
      `/auth/otp/request?email=${encodeURIComponent(user.email)}`,
      { method: 'POST' }
    );
    setOtpPreview(res.simulated_otp_preview);
    setMsg(res.message);
  };

  const verifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      const res = await apiRequest<{ message: string }>('/auth/otp/verify', {
        method: 'POST',
        body: JSON.stringify({ email: user.email, otp_code: otpInput }),
      });
      await refreshUser();
      setMsg(res.message);
    } catch (err: any) {
      setMsg(err.message);
    }
  };

  const exportData = async () => {
    const data = await apiRequest('/vault/export-my-data');
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'offertrust_my_data_export.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const updatePrivacyPwd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/auth/privacy-password', {
        method: 'POST',
        body: JSON.stringify({ privacy_password: privacyPwd }),
      });
      setPrivacyPwd('');
      await refreshUser();
      setMsg('Vault privacy password updated.');
    } catch (err: any) {
      setMsg(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Privacy & Security Center</h1>
        <p className="text-sm text-slate-400">
          Manage MFA/OTP prototype, separate Vault Privacy Password, GDPR data export, and security audit history.
        </p>
      </div>

      {msg && <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-200 text-sm">{msg}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* OTP / MFA Prototype */}
        <div className="glass-panel p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-blue-400" /> Email OTP & MFA (Prototype)
            </h2>
            <span className={`text-xs px-2.5 py-0.5 rounded-full ${user?.mfa_enabled ? 'bg-emerald-500/15 text-emerald-300' : 'bg-slate-800 text-slate-400'}`}>
              {user?.mfa_enabled ? 'MFA Active' : 'MFA Off'}
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Simulated OTP flow for hackathon demonstration (no live SMTP server connected).
          </p>
          <button onClick={requestOtp} className="btn-secondary text-xs">
            Generate Simulated Email OTP
          </button>
          {otpPreview && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 font-mono">
              Simulated OTP Code: <strong>{otpPreview}</strong>
            </div>
          )}
          <form onSubmit={verifyOtp} className="flex gap-2">
            <input className="enterprise-input" placeholder="Enter 6-digit OTP" value={otpInput} onChange={(e) => setOtpInput(e.target.value)} required />
            <button type="submit" className="btn-primary shrink-0 text-xs">Verify OTP</button>
          </form>
        </div>

        {/* Privacy Password & Data Export */}
        <div className="glass-panel p-6 space-y-4">
          <h2 className="text-base font-semibold text-white flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-blue-400" /> Vault Privacy Password & Data Export
          </h2>
          <form onSubmit={updatePrivacyPwd} className="flex gap-2">
            <input type="password" className="enterprise-input" placeholder="New Vault Privacy Password" value={privacyPwd} onChange={(e) => setPrivacyPwd(e.target.value)} required />
            <button type="submit" className="btn-primary shrink-0 text-xs">Update</button>
          </form>
          <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
            <span className="text-xs text-slate-400">Export your personal offers & audit metadata (JSON)</span>
            <button onClick={exportData} className="btn-secondary text-xs">
              <Download className="w-3.5 h-3.5" /> Export My Data
            </button>
          </div>
        </div>
      </div>

      {/* Access & Audit History */}
      <div className="glass-panel overflow-hidden">
        <div className="p-5 border-b border-slate-800 flex items-center gap-2">
          <History className="w-5 h-5 text-blue-400" />
          <h2 className="text-base font-semibold text-white">Login & Document Access History</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/80 text-slate-400 uppercase">
              <tr>
                <th className="px-5 py-3">Timestamp</th>
                <th className="px-5 py-3">Event</th>
                <th className="px-5 py-3">IP Address</th>
                <th className="px-5 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {logs.map((l) => (
                <tr key={l.id} className={l.is_alert ? 'bg-rose-500/5' : ''}>
                  <td className="px-5 py-3 font-mono text-slate-400">{l.created_at?.slice(0, 19).replace('T', ' ')}</td>
                  <td className={`px-5 py-3 font-semibold ${l.is_alert ? 'text-rose-400' : 'text-blue-300'}`}>{l.event_type}</td>
                  <td className="px-5 py-3 font-mono text-slate-400">{l.ip_address}</td>
                  <td className="px-5 py-3 text-slate-300">{l.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
