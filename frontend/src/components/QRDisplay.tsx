import React from 'react';
import { Lock, QrCode } from 'lucide-react';
import { Link } from 'react-router-dom';

interface QRDisplayProps {
  qrImageBase64?: string;
  qrToken: string;
  offerUid: string;
}

export const QRDisplay: React.FC<QRDisplayProps> = ({ qrImageBase64, qrToken, offerUid }) => {
  return (
    <div className="glass-panel p-6 flex flex-col items-center text-center space-y-4">
      <div className="flex items-center gap-2 text-base font-semibold text-white">
        <QrCode className="w-5 h-5 text-blue-400" /> Dynamic Public Verification QR
      </div>
      {qrImageBase64 ? (
        <img
          src={qrImageBase64}
          alt={`QR for ${offerUid}`}
          className="w-44 h-44 rounded-xl bg-white p-2 border border-slate-700 shadow-lg"
        />
      ) : (
        <div className="w-44 h-44 rounded-xl bg-slate-900 border border-slate-700 flex flex-col items-center justify-center p-4">
          <QrCode className="w-16 h-16 text-blue-400 mb-2" />
          <span className="text-[11px] font-mono text-slate-400 break-all">{qrToken}</span>
        </div>
      )}
      <div className="flex items-center gap-1.5 text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1.5 rounded-full">
        <Lock className="w-3.5 h-3.5" /> Zero confidential candidate PII exposed
      </div>
      <Link to={`/qr-verify/${qrToken}`} className="btn-secondary text-xs">
        Open Public Verification View
      </Link>
    </div>
  );
};
