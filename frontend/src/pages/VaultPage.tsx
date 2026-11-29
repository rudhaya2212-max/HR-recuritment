import React, { useEffect, useState } from 'react';
import { Download, KeyRound, Lock, Share2, ShieldCheck, Unlock } from 'lucide-react';
import { apiRequest, downloadVaultFile } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { IntegrityScoreBadge, StatusBadge } from '../components/StatusBadge';

export const VaultPage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [unlocked, setUnlocked] = useState(false);
  const [privacyPwd, setPrivacyPwd] = useState('');
  const [newPrivacyPwd, setNewPrivacyPwd] = useState('');
  const [offers, setOffers] = useState<any[]>([]);
  const [shareOfferId, setShareOfferId] = useState<number | null>(null);
  const [sharePassword, setSharePassword] = useState('');
  const [shareHours, setShareHours] = useState(24);
  const [shareToken, setShareToken] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (unlocked) {
      apiRequest('/vault/offers').then(setOffers).catch(() => setOffers([]));
    }
  }, [unlocked]);

  const handleSetPrivacyPwd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/auth/privacy-password', {
        method: 'POST',
        body: JSON.stringify({ privacy_password: newPrivacyPwd }),
      });
      await refreshUser();
      setUnlocked(true);
      setMsg('Separate Vault Privacy Password configured & Vault unlocked.');
    } catch (err: any) {
      setMsg(err.message);
    }
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/auth/privacy-password/verify', {
        method: 'POST',
        body: JSON.stringify({ privacy_password: privacyPwd }),
      });
      setUnlocked(true);
      setMsg('');
    } catch (err: any) {
      setMsg(err.message);
    }
  };

  const handleCreateShare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shareOfferId) return;
    try {
      const res = await apiRequest<{ share_token: string; expires_at: string }>('/vault/share', {
        method: 'POST',
        body: JSON.stringify({
          offer_id: shareOfferId,
          access_password: sharePassword,
          expires_hours: shareHours,
        }),
      });
      setShareToken(res.share_token);
      setMsg(`Time-limited share token created (expires ${res.expires_at}).`);
    } catch (err: any) {
      setMsg(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">AES-256-GCM Secure Offer Vault</h1>
          <p className="text-sm text-slate-400">
            Protected by a separate Privacy Password. Documents are encrypted at rest with AES-256-GCM.
          </p>
        </div>
        {unlocked && (
          <button onClick={() => setUnlocked(false)} className="btn-secondary text-xs">
            <Lock className="w-4 h-4" /> Lock Vault Now
          </button>
        )}
      </div>

      {msg && <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-200 text-sm">{msg}</div>}

      {!unlocked ? (
        <div className="max-w-md mx-auto glass-panel p-7 space-y-5">
          <div className="w-12 h-12 rounded-2xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center mx-auto">
            <KeyRound className="w-6 h-6 text-blue-400" />
          </div>
          {user?.has_privacy_password ? (
            <form onSubmit={handleUnlock} className="space-y-4">
              <div className="text-center">
                <h2 className="text-lg font-bold text-white">Unlock Encrypted Offer Vault</h2>
                <p className="text-xs text-slate-400 mt-1">
                  Demo candidate privacy password: <span className="font-mono text-blue-300">VaultPin@2026</span>
                </p>
              </div>
              <input
                type="password"
                className="enterprise-input"
                placeholder="Enter Vault Privacy Password"
                value={privacyPwd}
                onChange={(e) => setPrivacyPwd(e.target.value)}
                required
              />
              <button type="submit" className="btn-primary w-full">
                <Unlock className="w-4 h-4" /> Unlock Vault
              </button>
            </form>
          ) : (
            <form onSubmit={handleSetPrivacyPwd} className="space-y-4">
              <div className="text-center">
                <h2 className="text-lg font-bold text-white">Set Separate Privacy Password</h2>
                <p className="text-xs text-slate-400 mt-1">
                  Required before accessing or decrypting documents in your Offer Vault.
                </p>
              </div>
              <input
                type="password"
                className="enterprise-input"
                placeholder="Create Privacy Password (min 6 chars)"
                value={newPrivacyPwd}
                onChange={(e) => setNewPrivacyPwd(e.target.value)}
                required
              />
              <button type="submit" className="btn-primary w-full">
                Save & Unlock Vault
              </button>
            </form>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {offers.map((o) => (
              <div key={o.id} className="glass-panel p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-blue-400">{o.offer_uid}</span>
                  <StatusBadge status={o.status} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-white">{o.company_name}</h3>
                  <p className="text-sm text-slate-400">{o.designation}</p>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="flex items-center gap-1 text-emerald-400">
                    <ShieldCheck className="w-4 h-4" /> AES-256-GCM Encrypted
                  </span>
                  <IntegrityScoreBadge score={o.integrity_score} />
                </div>
                <div className="flex gap-2 pt-2">
                  <button
                    onClick={() => downloadVaultFile(o.id, o.file_name || `${o.offer_uid}.txt`)}
                    className="btn-primary text-xs py-2 flex-1"
                  >
                    <Download className="w-3.5 h-3.5" /> Decrypt & Download
                  </button>
                  <button
                    onClick={() => setShareOfferId(o.id)}
                    className="btn-secondary text-xs py-2"
                  >
                    <Share2 className="w-3.5 h-3.5" /> Share
                  </button>
                </div>
              </div>
            ))}
          </div>

          {shareOfferId && (
            <form onSubmit={handleCreateShare} className="glass-panel p-6 space-y-4 max-w-lg">
              <h2 className="text-base font-semibold text-white">Create Time-Limited Password-Protected Share</h2>
              <input
                type="password"
                className="enterprise-input"
                placeholder="Set Share Access Password"
                value={sharePassword}
                onChange={(e) => setSharePassword(e.target.value)}
                required
              />
              <input
                type="number"
                className="enterprise-input"
                placeholder="Expiry (hours)"
                value={shareHours}
                onChange={(e) => setShareHours(Number(e.target.value))}
                min={1}
                max={168}
              />
              <button type="submit" className="btn-primary text-sm">Generate Share Link</button>
              {shareToken && (
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono text-emerald-400 break-all">
                  Share Token: {shareToken}
                </div>
              )}
            </form>
          )}
        </div>
      )}
    </div>
  );
};
