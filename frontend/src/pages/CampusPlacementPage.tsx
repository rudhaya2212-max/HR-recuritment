import React, { useEffect, useState } from 'react';
import { GraduationCap, PlusCircle, ToggleLeft, ToggleRight } from 'lucide-react';
import { apiRequest } from '../services/api';

export const CampusPlacementPage: React.FC = () => {
  const [drives, setDrives] = useState<any[]>([]);
  const [form, setForm] = useState({
    university_name: '',
    drive_title: '',
    company_name: '',
    one_student_one_offer: true,
  });

  const loadDrives = () => {
    apiRequest('/campus/drives').then(setDrives).catch(() => setDrives([]));
  };

  useEffect(() => {
    loadDrives();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/campus/drives', {
      method: 'POST',
      body: JSON.stringify(form),
    });
    setForm({ university_name: '', drive_title: '', company_name: '', one_student_one_offer: true });
    loadDrives();
  };

  const togglePolicy = async (id: number) => {
    await apiRequest(`/campus/drives/${id}/toggle-policy`, { method: 'PATCH' });
    loadDrives();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Campus Placement & Bulk Verification</h1>
        <p className="text-sm text-slate-400">
          Manage university placement drives, verified offer counts, and configurable One-Student-One-Offer policies.
        </p>
      </div>

      <form onSubmit={handleCreate} className="glass-panel p-6 grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
        <div>
          <label className="block text-xs text-slate-400 mb-1">University</label>
          <input className="enterprise-input" placeholder="e.g. NIT Trichy" value={form.university_name} onChange={(e) => setForm({ ...form, university_name: e.target.value })} required />
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1">Drive Title</label>
          <input className="enterprise-input" placeholder="e.g. 2026 SDE Drive" value={form.drive_title} onChange={(e) => setForm({ ...form, drive_title: e.target.value })} required />
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1">Company</label>
          <input className="enterprise-input" placeholder="e.g. TechNova" value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} required />
        </div>
        <button type="submit" className="btn-primary text-sm">
          <PlusCircle className="w-4 h-4" /> Add Campus Drive
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {drives.map((d) => (
          <div key={d.id} className="glass-panel p-5 space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center">
                  <GraduationCap className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <h2 className="font-semibold text-white">{d.drive_title}</h2>
                  <p className="text-xs text-slate-400">{d.university_name} • {d.company_name}</p>
                </div>
              </div>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300">{d.status}</span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="p-3 rounded-xl bg-slate-900/70">
                <div className="text-xs text-slate-400">Total Offers</div>
                <div className="text-xl font-bold text-white">{d.total_offers}</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/70">
                <div className="text-xs text-slate-400">Verified Offers</div>
                <div className="text-xl font-bold text-emerald-400">{d.verified_offers}</div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-800">
              <span className="text-xs text-slate-300">One-Student-One-Offer Policy</span>
              <button
                onClick={() => togglePolicy(d.id)}
                className="flex items-center gap-1.5 text-xs font-medium text-blue-400 hover:text-blue-300"
              >
                {d.one_student_one_offer ? (
                  <>
                    <ToggleRight className="w-6 h-6 text-emerald-400" /> Enforced
                  </>
                ) : (
                  <>
                    <ToggleLeft className="w-6 h-6 text-slate-500" /> Flexible
                  </>
                )}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
