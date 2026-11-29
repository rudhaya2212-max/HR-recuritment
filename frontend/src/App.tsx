import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DashboardLayout } from './layouts/DashboardLayout';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { CandidateDashboard } from './pages/CandidateDashboard';
import { HRDashboard } from './pages/HRDashboard';
import { CompanyDashboard } from './pages/CompanyDashboard';
import { AdminDashboard } from './pages/AdminDashboard';
import { OfferUploadPage } from './pages/OfferUploadPage';
import { QRVerificationPage } from './pages/QRVerificationPage';
import { SalaryComparisonPage } from './pages/SalaryComparisonPage';
import { OfferDecoderPage } from './pages/OfferDecoderPage';
import { FraudReportingPage } from './pages/FraudReportingPage';
import { AIChatbotPage } from './pages/AIChatbotPage';
import { VaultPage } from './pages/VaultPage';
import { PrivacySecurityPage } from './pages/PrivacySecurityPage';
import { CampusPlacementPage } from './pages/CampusPlacementPage';
import { NotificationsPage, UserSettingsPage } from './pages/NotificationsSettingsPage';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-[#040914] flex items-center justify-center text-slate-400 text-sm">
        Initializing OFFERTRUST Security Session...
      </div>
    );
  }
  if (!user) return <Navigate to="/auth" replace />;
  return <DashboardLayout>{children}</DashboardLayout>;
};

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/qr-verify" element={<div className="min-h-screen bg-[#040914] p-6"><QRVerificationPage /></div>} />
          <Route path="/qr-verify/:token" element={<div className="min-h-screen bg-[#040914] p-6"><QRVerificationPage /></div>} />

          {/* Role Dashboards */}
          <Route path="/candidate" element={<ProtectedRoute><CandidateDashboard /></ProtectedRoute>} />
          <Route path="/dashboard" element={<ProtectedRoute><CandidateDashboard /></ProtectedRoute>} />
          <Route path="/hr" element={<ProtectedRoute><HRDashboard /></ProtectedRoute>} />
          <Route path="/hr-dashboard" element={<ProtectedRoute><HRDashboard /></ProtectedRoute>} />
          <Route path="/company" element={<ProtectedRoute><CompanyDashboard /></ProtectedRoute>} />
          <Route path="/company-dashboard" element={<ProtectedRoute><CompanyDashboard /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin-dashboard" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />

          {/* Offer & AI Verification */}
          <Route path="/upload-offer" element={<ProtectedRoute><OfferUploadPage initialTab="upload" /></ProtectedRoute>} />
          <Route path="/ocr-extraction" element={<ProtectedRoute><OfferUploadPage initialTab="ocr" /></ProtectedRoute>} />
          <Route path="/ocr" element={<ProtectedRoute><OfferUploadPage initialTab="ocr" /></ProtectedRoute>} />
          <Route path="/ai-results" element={<ProtectedRoute><OfferUploadPage initialTab="ai" /></ProtectedRoute>} />
          <Route path="/integrity-score" element={<ProtectedRoute><OfferUploadPage initialTab="score" /></ProtectedRoute>} />
          <Route path="/company-trust" element={<ProtectedRoute><CompanyDashboard /></ProtectedRoute>} />

          {/* Advanced AI & Tools */}
          <Route path="/salary-comparison" element={<ProtectedRoute><SalaryComparisonPage /></ProtectedRoute>} />
          <Route path="/offer-decoder" element={<ProtectedRoute><OfferDecoderPage /></ProtectedRoute>} />
          <Route path="/fraud-reporting" element={<ProtectedRoute><FraudReportingPage /></ProtectedRoute>} />
          <Route path="/fraud-report" element={<ProtectedRoute><FraudReportingPage /></ProtectedRoute>} />
          <Route path="/ai-chatbot" element={<ProtectedRoute><AIChatbotPage /></ProtectedRoute>} />

          {/* Privacy, Vault & Security */}
          <Route path="/vault" element={<ProtectedRoute><VaultPage /></ProtectedRoute>} />
          <Route path="/privacy-security" element={<ProtectedRoute><PrivacySecurityPage initialTab="security" /></ProtectedRoute>} />
          <Route path="/security-center" element={<ProtectedRoute><PrivacySecurityPage initialTab="security" /></ProtectedRoute>} />
          <Route path="/otp-verification" element={<ProtectedRoute><PrivacySecurityPage initialTab="otp" /></ProtectedRoute>} />
          <Route path="/access-history" element={<ProtectedRoute><PrivacySecurityPage initialTab="history" /></ProtectedRoute>} />

          {/* Campus, Bulk, Notifications & Settings */}
          <Route path="/campus-placement" element={<ProtectedRoute><CampusPlacementPage /></ProtectedRoute>} />
          <Route path="/bulk-verification" element={<ProtectedRoute><HRDashboard /></ProtectedRoute>} />
          <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
          <Route path="/settings" element={<ProtectedRoute><UserSettingsPage /></ProtectedRoute>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
