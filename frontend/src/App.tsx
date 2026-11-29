import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';

const LandingPage = lazy(() => import('./pages/LandingPage').then((m) => ({ default: m.LandingPage })));
const AuthPage = lazy(() => import('./pages/AuthPage').then((m) => ({ default: m.AuthPage })));
const LoginPage = lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('./pages/RegisterPage').then((m) => ({ default: m.RegisterPage })));
const CandidateDashboard = lazy(() => import('./pages/CandidateDashboard').then((m) => ({ default: m.CandidateDashboard })));
const HRDashboard = lazy(() => import('./pages/HRDashboard').then((m) => ({ default: m.HRDashboard })));
const CompanyDashboard = lazy(() => import('./pages/CompanyDashboard').then((m) => ({ default: m.CompanyDashboard })));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard').then((m) => ({ default: m.AdminDashboard })));
const OfferUploadPage = lazy(() => import('./pages/OfferUploadPage').then((m) => ({ default: m.OfferUploadPage })));
const QRVerificationPage = lazy(() => import('./pages/QRVerificationPage').then((m) => ({ default: m.QRVerificationPage })));
const SalaryComparisonPage = lazy(() => import('./pages/SalaryComparisonPage').then((m) => ({ default: m.SalaryComparisonPage })));
const OfferDecoderPage = lazy(() => import('./pages/OfferDecoderPage').then((m) => ({ default: m.OfferDecoderPage })));
const FraudReportingPage = lazy(() => import('./pages/FraudReportingPage').then((m) => ({ default: m.FraudReportingPage })));
const AIChatbotPage = lazy(() => import('./pages/AIChatbotPage').then((m) => ({ default: m.AIChatbotPage })));
const VaultPage = lazy(() => import('./pages/VaultPage').then((m) => ({ default: m.VaultPage })));
const PrivacySecurityPage = lazy(() => import('./pages/PrivacySecurityPage').then((m) => ({ default: m.PrivacySecurityPage })));
const CampusPlacementPage = lazy(() => import('./pages/CampusPlacementPage').then((m) => ({ default: m.CampusPlacementPage })));
const NotificationsPage = lazy(() => import('./pages/NotificationsSettingsPage').then((m) => ({ default: m.NotificationsPage })));
const UserSettingsPage = lazy(() => import('./pages/NotificationsSettingsPage').then((m) => ({ default: m.UserSettingsPage })));

const PageLoader: React.FC = () => (
  <div className="min-h-screen bg-[#040914] flex items-center justify-center text-slate-300 text-sm" role="status" aria-live="polite">
    Loading OFFERTRUST module...
  </div>
);

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/qr-verify" element={<div className="min-h-screen bg-[#040914] p-6"><QRVerificationPage /></div>} />
            <Route path="/qr-verify/:token" element={<div className="min-h-screen bg-[#040914] p-6"><QRVerificationPage /></div>} />

            {/* Role Dashboards */}
            <Route path="/candidate" element={<ProtectedRoute title="Candidate Dashboard"><CandidateDashboard /></ProtectedRoute>} />
            <Route path="/dashboard" element={<ProtectedRoute title="Candidate Dashboard"><CandidateDashboard /></ProtectedRoute>} />
            <Route path="/hr" element={<ProtectedRoute title="HR Verification Queue"><HRDashboard /></ProtectedRoute>} />
            <Route path="/hr-dashboard" element={<ProtectedRoute title="HR Verification Queue"><HRDashboard /></ProtectedRoute>} />
            <Route path="/company" element={<ProtectedRoute title="Company Portal"><CompanyDashboard /></ProtectedRoute>} />
            <Route path="/company-dashboard" element={<ProtectedRoute title="Company Portal"><CompanyDashboard /></ProtectedRoute>} />
            <Route path="/admin" element={<ProtectedRoute title="Super Admin Governance"><AdminDashboard /></ProtectedRoute>} />
            <Route path="/admin-dashboard" element={<ProtectedRoute title="Super Admin Governance"><AdminDashboard /></ProtectedRoute>} />

            {/* Offer & AI Verification */}
            <Route path="/upload-offer" element={<ProtectedRoute title="Upload & Verify Offer"><OfferUploadPage initialTab="upload" /></ProtectedRoute>} />
            <Route path="/ocr-extraction" element={<ProtectedRoute title="OCR Document Extraction"><OfferUploadPage initialTab="ocr" /></ProtectedRoute>} />
            <Route path="/ocr" element={<ProtectedRoute title="OCR Document Extraction"><OfferUploadPage initialTab="ocr" /></ProtectedRoute>} />
            <Route path="/ai-results" element={<ProtectedRoute title="AI Verification Results"><OfferUploadPage initialTab="ai" /></ProtectedRoute>} />
            <Route path="/integrity-score" element={<ProtectedRoute title="Offer Integrity Score"><OfferUploadPage initialTab="score" /></ProtectedRoute>} />
            <Route path="/company-trust" element={<ProtectedRoute title="Company Trust Profile"><CompanyDashboard /></ProtectedRoute>} />

            {/* Advanced AI & Tools */}
            <Route path="/salary-comparison" element={<ProtectedRoute title="Salary Comparison"><SalaryComparisonPage /></ProtectedRoute>} />
            <Route path="/offer-decoder" element={<ProtectedRoute title="AI Offer Decoder"><OfferDecoderPage /></ProtectedRoute>} />
            <Route path="/fraud-reporting" element={<ProtectedRoute title="Fraud Reporting"><FraudReportingPage /></ProtectedRoute>} />
            <Route path="/fraud-report" element={<ProtectedRoute title="Fraud Reporting"><FraudReportingPage /></ProtectedRoute>} />
            <Route path="/ai-chatbot" element={<ProtectedRoute title="AI Fraud Shield Assistant"><AIChatbotPage /></ProtectedRoute>} />

            {/* Privacy, Vault & Security */}
            <Route path="/vault" element={<ProtectedRoute title="Secure Offer Vault"><VaultPage /></ProtectedRoute>} />
            <Route path="/privacy-security" element={<ProtectedRoute title="Privacy & Security Center"><PrivacySecurityPage initialTab="security" /></ProtectedRoute>} />
            <Route path="/security-center" element={<ProtectedRoute title="Privacy & Security Center"><PrivacySecurityPage initialTab="security" /></ProtectedRoute>} />
            <Route path="/otp-verification" element={<ProtectedRoute title="OTP Verification"><PrivacySecurityPage initialTab="otp" /></ProtectedRoute>} />
            <Route path="/access-history" element={<ProtectedRoute title="Access & Audit History"><PrivacySecurityPage initialTab="history" /></ProtectedRoute>} />

            {/* Campus, Bulk, Notifications & Settings */}
            <Route path="/campus-placement" element={<ProtectedRoute title="Campus Placement"><CampusPlacementPage /></ProtectedRoute>} />
            <Route path="/bulk-verification" element={<ProtectedRoute title="Bulk Verification"><HRDashboard /></ProtectedRoute>} />
            <Route path="/notifications" element={<ProtectedRoute title="Notifications"><NotificationsPage /></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute title="User Settings"><UserSettingsPage /></ProtectedRoute>} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
