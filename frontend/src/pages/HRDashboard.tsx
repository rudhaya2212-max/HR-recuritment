import React, { useEffect, useState } from 'react';
import { CheckCircle2, PlusCircle, ShieldAlert, XCircle } from 'lucide-react';
import { apiRequest } from '../services/api';
import { IntegrityScoreBadge, RiskBadge, StatusBadge } from '../components/StatusBadge';

export const HRDashboard: React.FC = () => {
  const [offers, setOffers] = useState<any[]>([]);
  const [selectedUids, setSelectedUids] = useState<string[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState({
    company_name: 'TechNova Solutions Pvt Ltd',
    candidate_name: '',
    designation: '',
    salary_annual: 1500000,
    currency: 'INR',
    joining_date: '2026-07-15',
    hr_email: 'priya.nair@technova.io',
  });

  const loadOffers = () => {
    apiRequest('/offers')
      .then((data) => {
        // Prioritize high-risk offers first in Smart Verification Queue
        const weight: Record<string, number> = { Critical: 4, High: 3, Medium: 2, Low: 1 };
        const sorted = [...data].sort((a, b) => (weight[b.risk_level] || 0) - (weight[a.risk_level] || 0));
        setOffers(sorted);
      })
      .catch(() => setOffers([]));
  };

  useEffect(() => {
    loadOffers();
  }, []);

  const handleStatusChange = async (uid: string, status: string) => {
    try {
      await apiRequest(`/offers/${uid}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, notes: `Updated via HR Smart Queue` }),
      });
      setMsg(`Offer ${uid} marked as ${status}.`);
      loadOffers();
    } catch (e: any) {
      setMsg(e.message);
    }
  };

  const handleBulkVerify = async () => {
    if (selectedUids.length === 0) return;
    try {
      const res = await apiRequest<{ verified_count: number }>('/offers/bulk-verify', {
        method: 'POST',
        body: JSON.stringify(selectedUids),
      });
      setMsg(`Bulk verified ${res.verified_count} offers.`);
      setSelectedUids([]);
      loadOffers();
    } catch (e: any) {
      setMsg(e.message);
    }
  };

  const handleCreateOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/offers/create-manual', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setShowCreate(false);
      setMsg('New official offer issued and QR-enabled.');
      loadOffers();
    } catch (err: any) {
      setMsg(err.message);
    }
  };

  const toggleSelect = (uid: string) => {
    setSelectedUids((prev) => (prev.includes(uid) ? prev.filter((x) => x !== uid) : [...prev, uid]));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">HR Verification Queue & Automation</h1>
          <p className="text-sm text-slate-400">
            High-risk offers are automatically prioritized at the top. AI analysis supports your decision—official HR confirmation finalizes trust.
          </p>
        </div>
        <div className="flex gap-3">
          {selectedUids.length > 0 && (
            <button onClick={handleBulkVerify} className="btn-secondary text-sm">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Bulk Verify ({selectedUids.length})
            </button>
          )}
          <button onClick={() => setShowCreate(!showCreate)} className="btn-primary text-sm">
            <PlusCircle className="w-4 h-4" /> Issue Official Offer
          </button>
        </div>
      </div>

      {msg && (
        <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-200 text-sm">
          {msg}
        </div>
      )}

      {showCreate && (
        <form onSubmit={handleCreateOffer} className="glass-panel p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-3 text-base font-semibold text-white">Issue Verified Corporate Offer</div>
          <input
            className="enterprise-input"
            placeholder="Candidate Full Name"
            value={form.candidate_name}
            onChange={(e) => setForm({ ...form, candidate_name: e.target.value })}
            required
          />
          <input
            className="enterprise-input"
            placeholder="Designation (e.g. SDE II)"
            value={form.designation}
            onChange={(e) => setForm({ ...form, designation: e.target.value })}
            required
          />
          <input
            type="number"
            className="enterprise-input"
            placeholder="Annual CTC"
            value={form.salary_annual}
            onChange={(e) => setForm({ ...form, salary_annual: Number(e.target.value) })}
            required
          />
          <input
            className="enterprise-input"
            placeholder="Company Name"
            value={form.company_name}
            onChange={(e) => setForm({ ...form, company_name: e.target.value })}
            required
          />
          <input
            className="enterprise-input"
            placeholder="Joining Date (YYYY-MM-DD)"
            value={form.joining_date}
            onChange={(e) => setForm({ ...form, joining_date: e.target.value })}
          />
          <button type="submit" className="btn-primary text-sm">
            Create & Sign Offer
          </button>
        </form>
      )}

      <div className="glass-panel overflow-hidden">
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-amber-400" />
            <h2 className="text-base font-semibold text-white">Smart Verification Queue (Prioritized by Risk)</h2>
          </div>
          <span className="text-xs text-slate-400">{offers.length} total records</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-900/80 text-slate-400 text-xs uppercase">
              <tr>
                <th className="px-4 py-3">Select</th>
                <th className="px-4 py-3">Offer ID</th>
                <th className="px-4 py-3">Candidate</th>
                <th className="px-4 py-3">Role & CTC</th>
                <th className="px-4 py-3">Integrity</th>
                <th className="px-4 py-3">Risk</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">HR Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {offers.map((o) => (
                <tr key={o.offer_uid} className="hover:bg-slate-900/40">
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={selectedUids.includes(o.offer_uid)}
                      onChange={() => toggleSelect(o.offer_uid)}
                      className="rounded border-slate-700 bg-slate-900 text-blue-600"
                    />
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-blue-400">{o.offer_uid}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-white">{o.candidate_name}</div>
                    <div className="text-xs text-slate-400">{o.company_name}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-slate-200">{o.designation}</div>
                    <div className="text-xs text-slate-400">
                      {o.currency} {Number(o.salary_annual).toLocaleString()}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <IntegrityScoreBadge score={o.integrity_score} />
                  </td>
                  <td className="px-4 py-3">
                    <RiskBadge risk={o.risk_level} />
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={o.status} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleStatusChange(o.offer_uid, 'Verified')}
                        className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 text-xs font-medium flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Confirm
                      </button>
                      <button
                        onClick={() => handleStatusChange(o.offer_uid, 'Rejected')}
                        className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-medium flex items-center gap-1"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Reject
                      </button>
                      <button
                        onClick={() => handleStatusChange(o.offer_uid, 'Withdrawn')}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs"
                      >
                        Withdraw
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
