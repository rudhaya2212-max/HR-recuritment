import React, { useState } from 'react';
import { Calculator } from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { apiRequest } from '../services/api';

export const SalaryComparisonPage: React.FC = () => {
  const [annualCtc, setAnnualCtc] = useState(1850000);
  const [bonusPercent, setBonusPercent] = useState(10);
  const [pfEnabled, setPfEnabled] = useState(true);
  const [currency, setCurrency] = useState('INR');
  const [result, setResult] = useState<any | null>(null);

  const calculate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const res = await apiRequest('/ai/salary-calculator', {
      method: 'POST',
      body: JSON.stringify({
        annual_ctc: Number(annualCtc),
        bonus_percent: Number(bonusPercent),
        pf_enabled: pfEnabled,
        currency,
      }),
    });
    setResult(res);
  };

  const chartData = result
    ? [
        { name: 'Your Offer CTC', value: result.annual_ctc },
        { name: 'Net In-Hand/Yr', value: result.estimated_net_annual },
        { name: 'Market Median', value: result.benchmark_median },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Take-Home Salary Calculator & Benchmarking</h1>
        <p className="text-sm text-slate-400">
          Break down CTC vs. variable bonus, PF, estimated tax, and compare against anonymized market medians.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={calculate} className="glass-panel p-6 space-y-4">
          <h2 className="text-base font-semibold text-white flex items-center gap-2">
            <Calculator className="w-5 h-5 text-blue-400" /> Compensation Parameters
          </h2>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Annual CTC</label>
            <input type="number" className="enterprise-input" value={annualCtc} onChange={(e) => setAnnualCtc(Number(e.target.value))} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Variable Bonus (%)</label>
              <input type="number" className="enterprise-input" value={bonusPercent} onChange={(e) => setBonusPercent(Number(e.target.value))} />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Currency</label>
              <select className="enterprise-input" value={currency} onChange={(e) => setCurrency(e.target.value)}>
                <option value="INR">INR</option>
                <option value="USD">USD</option>
              </select>
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-300">
            <input type="checkbox" checked={pfEnabled} onChange={(e) => setPfEnabled(e.target.checked)} className="rounded bg-slate-900 border-slate-700 text-blue-600" />
            Include Provident Fund (PF) deduction
          </label>
          <button type="submit" className="btn-primary w-full">
            Calculate In-Hand Salary & Benchmark
          </button>
        </form>

        <div className="glass-panel p-6 space-y-4">
          {result ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-4 rounded-xl bg-blue-600/15 border border-blue-500/30">
                  <div className="text-xs text-blue-300">Estimated Monthly In-Hand</div>
                  <div className="text-2xl font-bold text-white mt-1">
                    {result.currency} {Number(result.estimated_monthly_in_hand).toLocaleString()}
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
                  <div className="text-xs text-slate-400">Estimated Annual Tax</div>
                  <div className="text-2xl font-bold text-amber-300 mt-1">
                    {result.currency} {Number(result.estimated_tax_annual).toLocaleString()}
                  </div>
                </div>
              </div>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                    <YAxis stroke="#94a3b8" fontSize={11} />
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px' }} />
                    <Bar dataKey="value" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </>
          ) : (
            <div className="h-full flex items-center justify-center text-slate-500 text-sm">
              Enter your CTC and click Calculate to view take-home breakdown and market benchmark.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
