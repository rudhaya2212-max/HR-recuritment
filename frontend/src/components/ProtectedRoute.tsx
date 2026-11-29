import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { DashboardLayout } from '../layouts/DashboardLayout';

interface ProtectedRouteProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  title,
  subtitle,
}) => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-[#040914] flex items-center justify-center text-slate-400 text-sm">
        Initializing OFFERTRUST Security Session...
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return (
    <DashboardLayout title={title} subtitle={subtitle}>
      {children}
    </DashboardLayout>
  );
};
