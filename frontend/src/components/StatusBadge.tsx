import React from 'react';
import { AlertTriangle, CheckCircle2, Clock, ShieldAlert, XCircle } from 'lucide-react';

export const RiskBadge: React.FC<{ level?: string; risk?: string }> = ({ level, risk }) => {
  const val = level || risk || 'Medium';
  const styles: Record<string, string> = {
    Low: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    Medium: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    High: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
    Critical: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
  };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${styles[val] || styles.Medium}`}>
      {val === 'Low' ? <CheckCircle2 className="w-3.5 h-3.5" /> : <ShieldAlert className="w-3.5 h-3.5" />}
      {val} Risk
    </span>
  );
};

export const IntegrityScoreBadge: React.FC<{ score: number }> = ({ score }) => {
  const cls =
    score >= 80
      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
      : score >= 55
        ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
        : 'bg-rose-500/15 text-rose-300 border-rose-500/30';
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border ${cls}`}>
      {score}/100
    </span>
  );
};

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  let cls = 'bg-slate-700/40 text-slate-200 border-slate-600/50';
  let icon = <Clock className="w-3.5 h-3.5" />;

  if (status === 'Verified' || status === 'Accepted' || status === 'HR Confirmed') {
    cls = 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    icon = <CheckCircle2 className="w-3.5 h-3.5" />;
  } else if (status.includes('Pending')) {
    cls = 'bg-blue-500/15 text-blue-300 border-blue-500/30';
  } else if (status.includes('Rejected') || status.includes('Flagged') || status === 'Withdrawn') {
    cls = 'bg-rose-500/15 text-rose-300 border-rose-500/30';
    icon = status === 'Withdrawn' ? <AlertTriangle className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />;
  }

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${cls}`}>
      {icon}
      {status}
    </span>
  );
};

export const IntegrityScoreCard: React.FC<{ score: number; riskLevel: string }> = ({ score, riskLevel }) => {
  const color =
    score >= 80 ? 'text-emerald-400' : score >= 55 ? 'text-amber-400' : score >= 35 ? 'text-orange-400' : 'text-rose-400';
  const bar =
    score >= 80 ? 'from-emerald-500 to-teal-400' : score >= 55 ? 'from-amber-500 to-yellow-400' : 'from-rose-600 to-orange-500';

  return (
    <div className="glass-panel p-5">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold">Offer Integrity Score</span>
        <RiskBadge level={riskLevel} />
      </div>
      <div className="flex items-baseline gap-2 mb-3">
        <span className={`text-4xl font-extrabold ${color}`}>{score}</span>
        <span className="text-slate-400 text-sm">/ 100</span>
      </div>
      <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
        <div className={`h-full bg-gradient-to-r ${bar} rounded-full transition-all duration-500`} style={{ width: `${Math.min(100, Math.max(0, score))}%` }} />
      </div>
      <p className="text-[11px] text-slate-400 mt-3">
        AI analysis provides decision-support signals only and does not replace official HR confirmation.
      </p>
    </div>
  );
};
