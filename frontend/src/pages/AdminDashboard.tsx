import React, { useEffect, useState } from 'react';
import { AlertOctagon, CheckCircle2, ShieldAlert, Users } from 'lucide-react';
import { apiRequest } from '../services/api';

export const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<any>(null);
  const [reports, setReports] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [msg, setMsg] = useState('');

  const loadAll = () => {
    apiRequest('/admin/stats').then(setStats).catch(() => {});
    apiRequest('/fraud-reports').then(setReports).catch(() => {});
    apiRequest('/admin/users').then(setUsers).catch(() => {});
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleReviewReport = async (id: number, status: string, blacklist: boolean) => {
    try {
      await apiRequest(`/fraud-reports/${id}/review`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          blacklist_company: blacklist,
          blacklist_reason: blacklist ? 'Confirmed fraud after human admin evidence review.' : undefined,
        }),
      });
      setMsg(`Fraud report #${id} updated to ${status}.`);
      loadAll();
    } catch (e: any) {
      setMsg(e.message);
    }
  };

  const handleToggleUser = async (id: number) => {
    try {
      await apiRequest(`/admin/users/${id}/toggle-approve`, { method: 'PATCH' });
      loadAll();
    } catch (e: any) {
      setMsg(e.message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Super Admin Governance & Fraud Intelligence</h1>
        <p className="text-sm text-slate-400">
          Platform-wide telemetry, user/company approvals, and human-reviewed fraud investigation. Blacklisting never happens automatically on unverified allegations.
        </p>
      </div>

      {msg && <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-200 text-sm">{msg}</div>}

      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="glass-panel p-4">
            <div className="text-xs text-slate-400">Total Users</div>
            <div className="text-2xl font-bold text-white mt-1">{stats.total_users}</div>
          </div>
          <div className="glass-panel p-4">
            <div className="text-xs text-slate-400">Verified Offers</div>
            <div className="text-2xl font-bold text-emerald-400 mt-1">{stats.verified_offers}</div>
          </div>
          <div className="glass-panel p-4">
            <div className="text-xs text-slate-400">Pending Offers</div>
            <div className="text-2xl font-bold text-amber-400 mt-1">{stats.pending_offers}</div>
          </div>
          <div className="glass-panel p-4">
            <div className="text-xs text-slate-400">High/Critical Alerts</div>
            <div className="text-2xl font-bold text-rose-400 mt-1">{stats.high_risk_offers}</div>
          </div>
          <div className="glass-panel p-4">
            <div className="text-xs text-slate-400">Blacklisted Entities</div>
            <div className="text-2xl font-bold text-rose-300 mt-1">{stats.blacklisted_companies}</div>
          </div>
        </div>
      )}

      {/* Fraud Reports Review */}
      <div className="glass-panel overflow-hidden">
        <div className="p-5 border-b border-slate-800 flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-rose-400" />
          <h2 className="text-base font-semibold text-white">Fraud Complaints & Human-Reviewed Blacklist Queue</h2>
        </div>
        <div className="divide-y divide-slate-800">
          {reports.map((r) => (
            <div key={r.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-white">{r.company_name}</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30">
                    {r.severity}
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">{r.status}</span>
                </div>
                <p className="text-sm text-slate-300">{r.description}</p>
                <p className="text-xs text-slate-500 font-mono">
                  Email: {r.suspicious_email || 'N/A'} | Web: {r.suspicious_website || 'N/A'}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => handleReviewReport(r.id, 'Confirmed Fraud', true)}
                  className="px-3 py-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-rose-200 text-xs font-medium flex items-center gap-1"
                >
                  <AlertOctagon className="w-3.5 h-3.5" /> Confirm & Blacklist
                </button>
                <button
                  onClick={() => handleReviewReport(r.id, 'Dismissed', false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs"
                >
                  Dismiss
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* User Management */}
      <div className="glass-panel overflow-hidden">
        <div className="p-5 border-b border-slate-800 flex items-center gap-2">
          <Users className="w-5 h-5 text-blue-400" />
          <h2 className="text-base font-semibold text-white">User & HR Account Approvals</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-900/80 text-slate-400 text-xs uppercase">
              <tr>
                <th className="px-5 py-3">Name</th>
                <th className="px-5 py-3">Email</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">MFA</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-5 py-3 font-medium text-white">{u.full_name}</td>
                  <td className="px-5 py-3 text-slate-400 font-mono text-xs">{u.email}</td>
                  <td className="px-5 py-3 capitalize text-blue-300">{u.role}</td>
                  <td className="px-5 py-3">{u.mfa_enabled ? 'Enabled' : 'Off'}</td>
                  <td className="px-5 py-3">
                    {u.is_approved ? (
                      <span className="text-emerald-400 text-xs flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approved
                      </span>
                    ) : (
                      <span className="text-amber-400 text-xs">Pending</span>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    <button
                      onClick={() => handleToggleUser(u.id)}
                      className="text-xs px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                    >
                      {u.is_approved ? 'Revoke' : 'Approve'}
                    </button>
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
