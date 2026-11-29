import React, { useState } from 'react';
import { FileSearch, ShieldAlert } from 'lucide-react';
import { apiRequest } from '../services/api';
import { IntegrityScoreBadge, RiskBadge } from '../components/StatusBadge';

export const OfferDecoderPage: React.FC = () => {
  const [text, setText] = useState(
    'We are pleased to offer you the position of Software Engineer at FinTech Labs with CTC INR 14,00,000. A 24-month employment bond of INR 2,00,000 applies upon early exit, along with a 12-month non-compete clause and 60 days notice period.'
  );
  const [companyName, setCompanyName] = useState('FinTech Labs');
  const [hrEmail, setHrEmail] = useState('hr@fintechlabs.io');
  const [salary, setSalary] = useState(1400000);
  const [analysis, setAnalysis] = useState<any | null>(null);

  const handleDecode = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiRequest('/ai/decode-text', {
      method: 'POST',
      body: JSON.stringify({
        text,
        company_name: companyName,
        hr_email: hrEmail,
        salary_annual: Number(salary),
      }),
    });
    setAnalysis(res);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">AI Offer Decoder & Clause Fairness Analyzer</h1>
        <p className="text-sm text-slate-400">
          Paste any offer letter text to detect hidden employment bonds, non-compete restrictions, notice periods, and compute an Offer Fairness Score.
        </p>
      </div>

      <form onSubmit={handleDecode} className="glass-panel p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <input className="enterprise-input" placeholder="Company Name" value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
          <input className="enterprise-input" placeholder="HR Email" value={hrEmail} onChange={(e) => setHrEmail(e.target.value)} />
          <input type="number" className="enterprise-input" placeholder="Annual Salary" value={salary} onChange={(e) => setSalary(Number(e.target.value))} />
        </div>
        <textarea
          rows={5}
          className="enterprise-input font-mono text-xs"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste offer clauses here..."
        />
        <button type="submit" className="btn-primary">
          <FileSearch className="w-4 h-4" /> Decode Offer & Score Fairness
        </button>
      </form>

      {analysis && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="glass-panel p-6 space-y-4">
            <h2 className="text-base font-semibold text-white">Fairness & Risk Summary</h2>
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-400">Offer Fairness Score</span>
              <span className="text-2xl font-bold text-blue-400">{analysis.ai_decoder.offer_fairness_score}/100</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-400">Integrity Score</span>
              <IntegrityScoreBadge score={analysis.integrity_score} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-400">Risk Level</span>
              <RiskBadge risk={analysis.risk_level} />
            </div>
            <div className="p-3 rounded-xl bg-slate-900/70 text-xs text-slate-300">
              {analysis.ai_decoder.summary}
            </div>
          </div>

          <div className="glass-panel p-6 lg:col-span-2 space-y-4">
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-amber-400" /> Detected Clauses & Risk Indicators
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800">
                <div className="text-xs text-slate-400">Employment Bond</div>
                <div className={`font-semibold mt-1 ${analysis.ai_decoder.employment_bond_detected ? 'text-amber-400' : 'text-emerald-400'}`}>
                  {analysis.ai_decoder.employment_bond_detected ? 'Detected' : 'None Detected'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800">
                <div className="text-xs text-slate-400">Non-Compete</div>
                <div className={`font-semibold mt-1 ${analysis.ai_decoder.non_compete_detected ? 'text-amber-400' : 'text-emerald-400'}`}>
                  {analysis.ai_decoder.non_compete_detected ? 'Detected' : 'None Detected'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800">
                <div className="text-xs text-slate-400">Notice Period</div>
                <div className="font-semibold text-white mt-1">{analysis.ai_decoder.notice_period}</div>
              </div>
            </div>
            <div className="space-y-2">
              {(analysis.risk_explanations || []).map((e: any, idx: number) => (
                <div key={idx} className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 text-xs text-slate-200 flex justify-between gap-4">
                  <span><strong className="text-blue-400">{e.category}:</strong> {e.message}</span>
                  <RiskBadge risk={e.severity} />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
