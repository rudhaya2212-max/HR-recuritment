import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../services/api';

export interface UserProfile {
  id: number;
  email: string;
  full_name: string;
  role: 'candidate' | 'hr' | 'company' | 'admin' | 'placement_officer';
  company_id?: number | null;
  phone?: string | null;
  mfa_enabled: boolean;
  has_privacy_password: boolean;
  is_approved: boolean;
}

interface AuthContextType {
  user: UserProfile | null;
  loading: boolean;
  isLocked: boolean;
  unlockSession: () => void;
  login: (email: string, password: string) => Promise<UserProfile>;
  register: (payload: any) => Promise<UserProfile>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isLocked, setIsLocked] = useState(false);

  const refreshUser = async () => {
    const token = localStorage.getItem('offertrust_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const me = await apiRequest<UserProfile>('/auth/me');
      setUser(me);
    } catch {
      localStorage.removeItem('offertrust_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  // Auto-lock after 15 minutes of inactivity
  useEffect(() => {
    if (!user) return;
    let timer: number;
    const resetTimer = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        setIsLocked(true);
      }, 15 * 60 * 1000);
    };
    const events = ['mousemove', 'keydown', 'click', 'scroll'];
    events.forEach((e) => window.addEventListener(e, resetTimer));
    resetTimer();
    return () => {
      window.clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, resetTimer));
    };
  }, [user]);

  const login = async (email: string, password: string) => {
    const res = await apiRequest<{ access_token: string; user: UserProfile }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem('offertrust_token', res.access_token);
    setUser(res.user);
    setIsLocked(false);
    return res.user;
  };

  const register = async (payload: any) => {
    const res = await apiRequest<{ access_token: string; user: UserProfile }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    localStorage.setItem('offertrust_token', res.access_token);
    setUser(res.user);
    setIsLocked(false);
    return res.user;
  };

  const logout = () => {
    localStorage.removeItem('offertrust_token');
    setUser(null);
    setIsLocked(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isLocked,
        unlockSession: () => setIsLocked(false),
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
