import React, { useEffect, useState } from 'react';
import { Building2, CheckCircle2, Globe, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../services/api';

export const CompanyDashboard: React.FC = () => {
  const [companies, setCompanies] = useState<any[]>([]);
  const [msg, setMsg] = useState('');

  const loadCompanies = () => {
    apiRequest('/companies')
      .then(setCompanies)
      .catch(() => setCompanies([]));
  };

  useEffect(() => {
    loadCompanies();
  }, []);

  const handleVerifyDomain = async (id: number) => {
    try {
      const res = await apiRequest<{ message: string }>(`/companies/${id}/verify-domain`, {
        method: 'POST',
      });
      setMsg(res.message);
      loadCompanies();
    } catch (e: any) {
      setMsg(e.message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Company Portal & Domain Verification</h1>
        <p className="text-sm text-slate-400">
          Manage corporate domain authenticity, trust scores, and protect your brand from fake offer impersonators.
        </p>
      </div>

      {msg && (
        <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-200 text-sm">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {companies.map((c) => (
          <div key={c.id} className="glass-panel p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Building2 className="w-6 h-6 text-blue-400" />
                {c.domain_verified ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Verified Domain
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs bg-amber-500/15 text-amber-300 border border-amber-500/30">
                    Unverified
                  </span>
                )}
              </div>
              <h2 className="text-lg font-semibold text-white">{c.name}</h2>
              <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
                <Globe className="w-3.5 h-3.5" /> {c.domain}
              </div>
              <p className="text-xs text-slate-400">
                {c.industry || 'Technology'} • {c.headquarters || 'Global'}
              </p>
            </div>

            <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
              <div>
                <div className="text-xs text-slate-400">Company Trust Score</div>
                <div className="text-xl font-bold text-blue-400 flex items-center gap-1">
                  <ShieldCheck className="w-4 h-4" /> {c.trust_score}/100
                </div>
              </div>
              {!c.domain_verified && (
                <button onClick={() => handleVerifyDomain(c.id)} className="btn-primary text-xs py-2 px-3">
                  Verify DNS (Sim)
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
