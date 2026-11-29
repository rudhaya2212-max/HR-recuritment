import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  FileText,
  FileUp,
  Fingerprint,
  Info,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import { IntegrityScoreBadge, RiskBadge, StatusBadge } from '../components/StatusBadge';

export const OfferUploadPage: React.FC<{ initialTab?: 'upload' | 'ocr' | 'ai' | 'score' }> = ({
  initialTab = 'upload',
}) => {
  const [searchParams] = useSearchParams();
  const uidParam = searchParams.get('uid');

  const [file, setFile] = useState<File | null>(null);
  const [companyName, setCompanyName] = useState('');
  const [designation, setDesignation] = useState('');
  const [salaryAnnual, setSalaryAnnual] = useState('');
  const [hrEmail, setHrEmail] = useState('');
  const [storeInVault, setStoreInVault] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const [offers, setOffers] = useState<any[]>([]);
  const [activeOffer, setActiveOffer] = useState<any | null>(null);
  const [tab, setTab] = useState<'upload' | 'ocr' | 'ai' | 'score'>(initialTab);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    apiRequest('/offers')
      .then((list) => {
        setOffers(list);
        if (uidParam) {
          apiRequest(`/offers/${uidParam}`).then(setActiveOffer).catch(() => {});
        } else if (list.length > 0 && !activeOffer) {
          apiRequest(`/offers/${list[0].offer_uid}`).then(setActiveOffer).catch(() => {});
        }
      })
      .catch(() => {});
  }, [uidParam]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a PDF, PNG, JPG, or TXT offer file.');
      return;
    }
    setUploading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      if (companyName) fd.append('company_name', companyName);
      if (designation) fd.append('designation', designation);
      if (salaryAnnual) fd.append('salary_annual', salaryAnnual);
      if (hrEmail) fd.append('hr_email', hrEmail);
      fd.append('store_in_vault', String(storeInVault));

      const result = await apiRequest('/offers/upload', {
        method: 'POST',
        body: fd,
      });
      setActiveOffer(result);
      setOffers((prev) => [result, ...prev]);
      setTab('ai');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Offer Upload, OCR & AI Verification Engine</h1>
          <p className="text-sm text-slate-400">
            Upload PDF/Image offers for OCR extraction, SHA-256 duplicate detection, AES-256-GCM vault encryption, and explainable AI risk scoring.
          </p>
        </div>
        {offers.length > 0 && (
          <select
            className="enterprise-input md:w-72"
            value={activeOffer?.offer_uid || ''}
            onChange={(e) => {
              const uid = e.target.value;
              if (uid) apiRequest(`/offers/${uid}`).then(setActiveOffer).catch(() => {});
            }}
          >
            {offers.map((o) => (
              <option key={o.offer_uid} value={o.offer_uid}>
                {o.offer_uid} — {o.company_name}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Sub-navigation tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
        {[
          { id: 'upload', label: '1. Upload Offer', icon: FileUp },
          { id: 'ocr', label: '2. OCR Extraction', icon: FileText },
          { id: 'ai', label: '3. AI Verification Results', icon: Cpu },
          { id: 'score', label: '4. Integrity Score & QR', icon: ShieldCheck },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as any)}
            className={`px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-2 transition ${
              tab === t.id
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/30'
                : 'bg-slate-900 text-slate-400 hover:text-white'
            }`}
          >
            <t.icon className="w-4 h-4" /> {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: UPLOAD */}
      {tab === 'upload' && (
        <form onSubmit={handleUpload} className="glass-panel p-6 space-y-5">
          {error && <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-200 text-sm">{error}</div>}
          <div className="border-2 border-dashed border-slate-700 hover:border-blue-500/70 rounded-2xl p-8 text-center transition bg-slate-900/40">
            <FileUp className="w-10 h-10 text-blue-400 mx-auto mb-3" />
            <p className="text-sm font-medium text-white">
              {file ? `Selected: ${file.name} (${(file.size / 1024).toFixed(1)} KB)` : 'Select Offer Letter (PDF, PNG, JPG, or TXT)'}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Automatically hashed with SHA-256 and encrypted at rest using AES-256-GCM.
            </p>
            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.txt"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="mt-4 text-xs text-slate-300 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-blue-600 file:text-white hover:file:bg-blue-500"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Company Name (Optional override)</label>
              <input className="enterprise-input" placeholder="Auto-detected via OCR if blank" value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Designation (Optional override)</label>
              <input className="enterprise-input" placeholder="e.g. Software Engineer" value={designation} onChange={(e) => setDesignation(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Annual Salary (Optional override)</label>
              <input type="number" className="enterprise-input" placeholder="e.g. 1500000" value={salaryAnnual} onChange={(e) => setSalaryAnnual(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">HR Email (Optional override)</label>
              <input className="enterprise-input" placeholder="e.g. hr@company.com" value={hrEmail} onChange={(e) => setHrEmail(e.target.value)} />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-300">
            <input type="checkbox" checked={storeInVault} onChange={(e) => setStoreInVault(e.target.checked)} className="rounded bg-slate-900 border-slate-700 text-blue-600" />
            Encrypt and store this offer in my password-protected Offer Vault (AES-256-GCM)
          </label>

          <button type="submit" disabled={uploading} className="btn-primary">
            {uploading ? 'Running OCR, SHA-256 & AI Verification...' : 'Upload & Run AI Verification'}
          </button>
        </form>
      )}

      {/* TAB 2: OCR EXTRACTION */}
      {tab === 'ocr' && activeOffer && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass-panel p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">Extracted Structured Fields</h2>
              <span className="text-xs px-2.5 py-1 rounded-full bg-blue-500/15 text-blue-300 border border-blue-500/30">
                {activeOffer.ocr_engine_mode || 'OCR Engine'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="p-3 rounded-xl bg-slate-900/70">
                <div className="text-xs text-slate-400">Company</div>
                <div className="font-medium text-white mt-0.5">{activeOffer.company_name}</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/70">
                <div className="text-xs text-slate-400">Candidate</div>
                <div className="font-medium text-white mt-0.5">{activeOffer.candidate_name}</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/70">
                <div className="text-xs text-slate-400">Designation</div>
                <div className="font-medium text-white mt-0.5">{activeOffer.designation}</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/70">
                <div className="text-xs text-slate-400">Annual CTC</div>
                <div className="font-medium text-white mt-0.5">
                  {activeOffer.currency} {Number(activeOffer.salary_annual).toLocaleString()}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/70">
                <div className="text-xs text-slate-400">HR Email</div>
                <div className="font-mono text-xs text-blue-300 mt-0.5">{activeOffer.hr_email || 'Not extracted'}</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/70">
                <div className="text-xs text-slate-400">Joining Date</div>
                <div className="font-medium text-white mt-0.5">{activeOffer.joining_date || 'Unspecified'}</div>
              </div>
            </div>
          </div>

          <div className="glass-panel p-6 space-y-3">
            <h2 className="text-lg font-semibold text-white">Raw OCR Text Output</h2>
            <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-300 whitespace-pre-wrap max-h-72 overflow-y-auto">
              {activeOffer.ocr_raw_text || 'No raw text recorded.'}
            </pre>
          </div>
        </div>
      )}

      {/* TAB 3: AI VERIFICATION RESULTS */}
      {tab === 'ai' && activeOffer && (
        <div className="space-y-5">
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3 text-xs text-amber-200">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              <strong>Governance Notice:</strong> AI risk analysis is a decision-support signal and does NOT replace official HR confirmation.
            </span>
          </div>

          {activeOffer.is_duplicate && (
            <div className="p-4 rounded-xl bg-rose-500/15 border border-rose-500/40 flex items-center gap-3 text-sm text-rose-200">
              <AlertTriangle className="w-5 h-5 text-rose-400" />
              SHA-256 Duplicate Detected! Matches existing offer <span className="font-mono font-bold">{activeOffer.duplicate_of_uid}</span>.
            </div>
          )}

          <div className="glass-panel p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs font-mono text-blue-400">{activeOffer.offer_uid}</div>
                <h2 className="text-xl font-bold text-white">{activeOffer.company_name} — {activeOffer.designation}</h2>
              </div>
              <div className="flex items-center gap-3">
                <IntegrityScoreBadge score={activeOffer.integrity_score} />
                <RiskBadge risk={activeOffer.risk_level} />
                <StatusBadge status={activeOffer.status} />
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">Explainable Risk Indicators</h3>
              {(activeOffer.risk_explanations || []).map((exp: any, idx: number) => (
                <div key={idx} className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs font-semibold text-blue-400 uppercase">{exp.category}</div>
                    <div className="text-sm text-slate-200 mt-0.5">{exp.message}</div>
                  </div>
                  <RiskBadge risk={exp.severity} />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: INTEGRITY SCORE & QR */}
      {tab === 'score' && activeOffer && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass-panel p-6 space-y-4">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Fingerprint className="w-5 h-5 text-blue-400" /> Cryptographic Integrity & Score
            </h2>
            <div className="flex items-center gap-6">
              <div className="w-28 h-28 rounded-full border-4 border-blue-500 flex flex-col items-center justify-center bg-slate-900">
                <span className="text-3xl font-extrabold text-white">{activeOffer.integrity_score}</span>
                <span className="text-[11px] text-slate-400">/ 100</span>
              </div>
              <div className="space-y-2">
                <RiskBadge risk={activeOffer.risk_level} />
                <div className="text-xs text-slate-400">
                  SHA-256 Document Fingerprint:
                  <div className="font-mono text-[11px] text-emerald-400 break-all mt-0.5">
                    {activeOffer.file_hash_sha256}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="glass-panel p-6 flex flex-col items-center text-center space-y-4">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <QrCode className="w-5 h-5 text-blue-400" /> Dynamic Public Verification QR
            </h2>
            {activeOffer.qr_image_base64 ? (
              <img src={activeOffer.qr_image_base64} alt="Verification QR" className="w-44 h-44 rounded-xl border border-slate-700 bg-white p-2" />
            ) : (
              <div className="p-6 rounded-xl bg-slate-900 text-xs text-slate-400">QR Token: {activeOffer.qr_token}</div>
            )}
            <p className="text-xs text-slate-400 max-w-sm">
              Shareable QR verifies authenticity & revision history without ever exposing your personal name, email, or salary.
            </p>
            <a href={`/qr-verify/${activeOffer.qr_token}`} className="btn-secondary text-xs">
              Open Public QR Verification Page
            </a>
          </div>
        </div>
      )}
    </div>
  );
};
