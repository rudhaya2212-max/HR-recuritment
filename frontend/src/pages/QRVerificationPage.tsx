import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CheckCircle2, Lock, QrCode, Search, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../services/api';
import { IntegrityScoreBadge, RiskBadge, StatusBadge } from '../components/StatusBadge';

export const QRVerificationPage: React.FC = () => {
  const { token } = useParams<{ token?: string }>();
  const [query, setQuery] = useState(token || 'OT-2026-8841');
  const [result, setResult] = useState<any | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const verify = async (val: string) => {
    if (!val.trim()) return;
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest(`/offers/public/qr/${encodeURIComponent(val.trim())}`);
      setResult(data);
    } catch (err: any) {
      setResult(null);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      setQuery(token);
      verify(token);
    } else {
      verify('OT-2026-8841');
    }
  }, [token]);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="glass-panel p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center">
            <QrCode className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Public QR & Offer ID Verification</h1>
            <p className="text-xs text-slate-400">
              Verify offer authenticity, SHA-256 integrity, and revision history. Confidential candidate PII & salary are never exposed.
            </p>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            verify(query);
          }}
          className="flex gap-3"
        >
          <input
            className="enterprise-input"
            placeholder="Enter Offer ID (e.g. OT-2026-8841) or QR Token"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="submit" disabled={loading} className="btn-primary shrink-0">
            <Search className="w-4 h-4" /> Verify
          </button>
        </form>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-200 text-sm">
          {error}
        </div>
      )}

      {result && (
        <div className="glass-panel p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <div className="text-xs font-mono text-blue-400">{result.offer_uid}</div>
              <h2 className="text-xl font-bold text-white">{result.company_name}</h2>
              <p className="text-sm text-slate-400">{result.designation}</p>
            </div>
            <div className="flex items-center gap-3">
              <IntegrityScoreBadge score={result.integrity_score} />
              <RiskBadge risk={result.risk_level} />
              <StatusBadge status={result.status} />
            </div>
          </div>

          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-2 text-xs text-emerald-200">
            <Lock className="w-4 h-4 shrink-0" />
            {result.privacy_notice}
          </div>

          <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800">
            <div className="text-xs text-slate-400">SHA-256 Cryptographic Fingerprint</div>
            <div className="font-mono text-xs text-blue-300 break-all mt-1">{result.file_hash_sha256}</div>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-slate-300 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-blue-400" /> Revision & Status Audit Trail (Rev #{result.revision_number})
            </h3>
            {(result.revisions || []).map((r: any, idx: number) => (
              <div key={idx} className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-200 flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  Rev {r.revision_number}: {r.action}
                </span>
                <span className="text-slate-500 font-mono">{r.created_at?.slice(0, 19).replace('T', ' ')}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
