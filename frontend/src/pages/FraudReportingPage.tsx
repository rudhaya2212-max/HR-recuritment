import React, { useEffect, useState } from 'react';
import { Flag, Globe, ShieldAlert } from 'lucide-react';
import { apiRequest } from '../services/api';
import { RiskBadge } from '../components/StatusBadge';

export const FraudReportingPage: React.FC = () => {
  const [reports, setReports] = useState<any[]>([]);
  const [form, setForm] = useState({
    offer_uid: '',
    company_name: '',
    suspicious_email: '',
    suspicious_website: '',
    description: '',
    severity: 'High',
  });
  const [urlQuery, setUrlQuery] = useState('');
  const [urlResult, setUrlResult] = useState<any | null>(null);
  const [msg, setMsg] = useState('');

  const loadReports = () => {
    apiRequest('/fraud-reports').then(setReports).catch(() => setReports([]));
  };

  useEffect(() => {
    loadReports();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{ message: string }>('/fraud-reports', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setMsg(res.message);
      setForm({ offer_uid: '', company_name: '', suspicious_email: '', suspicious_website: '', description: '', severity: 'High' });
      loadReports();
    } catch (err: any) {
      setMsg(err.message);
    }
  };

  const handleCheckWebsite = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiRequest('/ai/website-check', {
      method: 'POST',
      body: JSON.stringify({ url_or_email: urlQuery }),
    });
    setUrlResult(res);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Fraud Reporting & Suspicious Website Shield</h1>
        <p className="text-sm text-slate-400">
          Report fraudulent recruiters or check suspicious recruitment portals. Reports go to Super Admin human review before any blacklisting.
        </p>
      </div>

      {msg && <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-200 text-sm">{msg}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Submit Fraud Report */}
        <form onSubmit={handleSubmit} className="glass-panel p-6 space-y-4">
          <h2 className="text-base font-semibold text-white flex items-center gap-2">
            <Flag className="w-5 h-5 text-rose-400" /> Submit Fraud Report
          </h2>
          <input className="enterprise-input" placeholder="Company / Impersonator Name *" value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} required />
          <div className="grid grid-cols-2 gap-3">
            <input className="enterprise-input" placeholder="Offer ID (Optional)" value={form.offer_uid} onChange={(e) => setForm({ ...form, offer_uid: e.target.value })} />
            <select className="enterprise-input" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })}>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Critical">Critical</option>
            </select>
          </div>
          <input className="enterprise-input" placeholder="Suspicious Recruiter Email" value={form.suspicious_email} onChange={(e) => setForm({ ...form, suspicious_email: e.target.value })} />
          <input className="enterprise-input" placeholder="Suspicious Recruitment Website URL" value={form.suspicious_website} onChange={(e) => setForm({ ...form, suspicious_website: e.target.value })} />
          <textarea rows={3} className="enterprise-input" placeholder="Describe what happened (e.g. upfront fee demand, fake interview)..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
          <button type="submit" className="btn-primary w-full">Submit Report for Admin Review</button>
        </form>

        {/* Website / Email Checker */}
        <div className="glass-panel p-6 space-y-4">
          <h2 className="text-base font-semibold text-white flex items-center gap-2">
            <Globe className="w-5 h-5 text-blue-400" /> Suspicious Recruitment Website & Email Detector
          </h2>
          <form onSubmit={handleCheckWebsite} className="flex gap-2">
            <input className="enterprise-input" placeholder="Enter URL or email (e.g. http://apex-cyber-jobs.xyz)" value={urlQuery} onChange={(e) => setUrlQuery(e.target.value)} required />
            <button type="submit" className="btn-primary shrink-0">Scan</button>
          </form>
          {urlResult && (
            <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-blue-300">{urlResult.target}</span>
                <RiskBadge risk={urlResult.risk_level} />
              </div>
              <div className="text-sm text-white">Risk Score: {urlResult.risk_score}/100</div>
              <ul className="space-y-1 text-xs text-slate-300 list-disc list-inside">
                {urlResult.findings.map((f: string, idx: number) => (
                  <li key={idx}>{f}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Submitted Reports */}
      <div className="glass-panel p-6 space-y-3">
        <h2 className="text-base font-semibold text-white flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-amber-400" /> Recent Fraud Reports
        </h2>
        <div className="space-y-2">
          {reports.map((r) => (
            <div key={r.id} className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="font-medium text-white">{r.company_name}</div>
                <div className="text-xs text-slate-400">{r.description}</div>
              </div>
              <div className="flex items-center gap-2">
                <RiskBadge risk={r.severity} />
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300">{r.status}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
