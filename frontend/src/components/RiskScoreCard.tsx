import React from 'react';
import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { RiskBadge } from './StatusBadge';

interface RiskScoreCardProps {
  score: number;
  riskLevel: string;
  offerUid?: string;
  companyName?: string;
  explanations?: { category?: string; title?: string; severity: string; message?: string; explanation?: string }[];
}

export const RiskScoreCard: React.FC<RiskScoreCardProps> = ({
  score,
  riskLevel,
  offerUid,
  companyName,
  explanations = [],
}) => {
  const ringColor =
    score >= 80
      ? 'border-emerald-500 text-emerald-400'
      : score >= 55
      ? 'border-amber-500 text-amber-400'
      : score >= 35
      ? 'border-orange-500 text-orange-400'
      : 'border-rose-500 text-rose-400';

  return (
    <div className="glass-panel p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          {offerUid && <div className="text-xs font-mono text-blue-400">{offerUid}</div>}
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            {score >= 70 ? (
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
            ) : (
              <ShieldAlert className="w-5 h-5 text-rose-400" />
            )}
            {companyName ? `${companyName} — Integrity Assessment` : 'AI Integrity & Risk Assessment'}
          </h3>
        </div>
        <RiskBadge level={riskLevel} />
      </div>

      <div className="flex items-center gap-6">
        <div className={`w-24 h-24 rounded-full border-4 flex flex-col items-center justify-center bg-slate-900/90 shrink-0 ${ringColor}`}>
          <span className="text-2xl font-extrabold">{score}</span>
          <span className="text-[10px] text-slate-400 uppercase">of 100</span>
        </div>
        <div className="flex-1 space-y-2">
          <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
            />
          </div>
          <p className="text-xs text-slate-400">
            AI risk scoring is decision-support only and does not replace official HR confirmation.
          </p>
        </div>
      </div>

      {explanations.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-slate-800/80">
          {explanations.map((item, i) => (
            <div key={i} className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 flex items-start justify-between gap-3 text-xs">
              <div>
                <span className="font-semibold text-blue-300">{item.category || item.title || 'Signal'}: </span>
                <span className="text-slate-300">{item.message || item.explanation}</span>
              </div>
              <RiskBadge level={item.severity} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
