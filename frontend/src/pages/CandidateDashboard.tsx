import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  FileUp,
  Lock,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { apiRequest } from '../services/api';
import { IntegrityScoreBadge, RiskBadge, StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';

export const CandidateDashboard: React.FC = () => {
  const { user } = useAuth();
  const [offers, setOffers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/offers')
      .then(setOffers)
      .catch(() => setOffers([]))
      .finally(() => setLoading(false));
  }, []);

  const verifiedCount = offers.filter((o) => o.status === 'Verified').length;
  const pendingCount = offers.filter((o) => o.status === 'Pending Verification').length;
  const highRiskCount = offers.filter((o) => o.risk_level === 'High' || o.risk_level === 'Critical').length;

  const chartData = offers.map((o) => ({
    name: o.company_name.split(' ')[0],
    score: o.integrity_score,
    ctcLakhs: Math.round((o.salary_annual || 0) / 100000),
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Candidate Command Center</h1>
          <p className="text-sm text-slate-400">
            Welcome back, <span className="text-slate-200 font-medium">{user?.full_name}</span>. Monitor offer authenticity, risk signals, and encrypted vault assets.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/upload-offer" className="btn-primary text-sm">
            <FileUp className="w-4 h-4" /> Upload & Verify Offer
          </Link>
          <Link to="/vault" className="btn-secondary text-sm">
            <Lock className="w-4 h-4" /> Open Offer Vault
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium uppercase">
            Total Offers <ShieldCheck className="w-4 h-4 text-blue-400" />
          </div>
          <div className="mt-2 text-3xl font-bold text-white">{offers.length}</div>
          <div className="mt-1 text-xs text-slate-400">SHA-256 fingerprinted</div>
        </div>
        <div className="glass-panel p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium uppercase">
            HR Verified <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-3xl font-bold text-emerald-400">{verifiedCount}</div>
          <div className="mt-1 text-xs text-slate-400">Official HR confirmed</div>
        </div>
        <div className="glass-panel p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium uppercase">
            Pending Review <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2 text-3xl font-bold text-amber-400">{pendingCount}</div>
          <div className="mt-1 text-xs text-slate-400">Awaiting HR confirmation</div>
        </div>
        <div className="glass-panel p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium uppercase">
            High / Critical Risk <AlertTriangle className="w-4 h-4 text-rose-400" />
          </div>
          <div className="mt-2 text-3xl font-bold text-rose-400">{highRiskCount}</div>
          <div className="mt-1 text-xs text-slate-400">Flagged by AI Fraud Shield</div>
        </div>
      </div>

      {/* Chart + Expiry Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="glass-panel p-5 lg:col-span-2">
          <h2 className="text-base font-semibold text-white mb-4">Offer Integrity Score Overview</h2>
          <div className="h-60">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                  <YAxis stroke="#94a3b8" fontSize={12} domain={[0, 100]} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px' }}
                  />
                  <Bar dataKey="score" fill="#3b82f6" radius={[6, 6, 0, 0]} name="Integrity Score" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-500 text-sm">
                Upload an offer letter to view integrity analytics.
              </div>
            )}
          </div>
        </div>

        <div className="glass-panel p-5 space-y-4">
          <h2 className="text-base font-semibold text-white">Expiry & Fraud Reminders</h2>
          <div className="space-y-3">
            {offers.slice(0, 3).map((o) => (
              <div key={o.offer_uid} className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-blue-400">{o.offer_uid}</span>
                  <RiskBadge risk={o.risk_level} />
                </div>
                <div className="text-sm font-medium text-white">{o.company_name}</div>
                <div className="text-xs text-slate-400">
                  {o.expiry_date ? `Expires: ${o.expiry_date}` : 'No expiry date extracted'}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Offers Table */}
      <div className="glass-panel overflow-hidden">
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <h2 className="text-base font-semibold text-white">Your Offer Letters</h2>
          <Link to="/ai-results" className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1">
            Detailed AI Analysis <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-900/80 text-slate-400 text-xs uppercase">
              <tr>
                <th className="px-5 py-3">Offer ID</th>
                <th className="px-5 py-3">Company & Role</th>
                <th className="px-5 py-3">Annual CTC</th>
                <th className="px-5 py-3">Integrity Score</th>
                <th className="px-5 py-3">Risk</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-slate-500">
                    Loading offers...
                  </td>
                </tr>
              ) : offers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-slate-500">
                    No offers yet. Upload your first offer letter to begin.
                  </td>
                </tr>
              ) : (
                offers.map((o) => (
                  <tr key={o.offer_uid} className="hover:bg-slate-900/40 transition">
                    <td className="px-5 py-4 font-mono text-xs text-blue-400">{o.offer_uid}</td>
                    <td className="px-5 py-4">
                      <div className="font-medium text-white">{o.company_name}</div>
                      <div className="text-xs text-slate-400">{o.designation}</div>
                    </td>
                    <td className="px-5 py-4 font-medium text-slate-200">
                      {o.currency} {Number(o.salary_annual).toLocaleString()}
                    </td>
                    <td className="px-5 py-4">
                      <IntegrityScoreBadge score={o.integrity_score} />
                    </td>
                    <td className="px-5 py-4">
                      <RiskBadge risk={o.risk_level} />
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <Link
                          to={`/qr-verify/${o.qr_token}`}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-blue-400"
                          title="Public QR Verification"
                        >
                          <QrCode className="w-4 h-4" />
                        </Link>
                        <Link
                          to={`/ai-results?uid=${o.offer_uid}`}
                          className="text-xs text-slate-300 hover:text-white underline"
                        >
                          Inspect
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
