import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../config/api';
import { User, FarmerProfile, BuyerProfile } from '../types';

interface AuthContextValue {
  user: User | null;
  profile: FarmerProfile | BuyerProfile | null;
  token: string | null;
  loading: boolean;
  login: (phone: string, password: string) => Promise<User>;
  register: (payload: Record<string, unknown>) => Promise<User>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('agriconnect_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [profile, setProfile] = useState<FarmerProfile | BuyerProfile | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('agriconnect_token'));
  const [loading, setLoading] = useState<boolean>(Boolean(localStorage.getItem('agriconnect_token')));

  const refreshUser = useCallback(async () => {
    const storedToken = localStorage.getItem('agriconnect_token');
    if (!storedToken) {
      setLoading(false);
      return;
    }
    try {
      const res = await api.get('/auth/me');
      setUser(res.data.data.user);
      setProfile(res.data.data.profile);
      localStorage.setItem('agriconnect_user', JSON.stringify(res.data.data.user));
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 401 || status === 403) {
        localStorage.removeItem('agriconnect_token');
        localStorage.removeItem('agriconnect_refresh_token');
        localStorage.removeItem('agriconnect_user');
        setUser(null);
        setToken(null);
        setProfile(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (phone: string, password: string): Promise<User> => {
    const res = await api.post('/auth/login', { phone, password });
    const { user: loggedInUser, accessToken, refreshToken } = res.data.data;
    localStorage.setItem('agriconnect_token', accessToken);
    localStorage.setItem('agriconnect_refresh_token', refreshToken);
    localStorage.setItem('agriconnect_user', JSON.stringify(loggedInUser));
    setToken(accessToken);
    setUser(loggedInUser);
    await refreshUser();
    return loggedInUser;
  };

  const register = async (payload: Record<string, unknown>): Promise<User> => {
    const res = await api.post('/auth/register', payload);
    const { user: newUser, accessToken, refreshToken } = res.data.data;
    localStorage.setItem('agriconnect_token', accessToken);
    localStorage.setItem('agriconnect_refresh_token', refreshToken);
    localStorage.setItem('agriconnect_user', JSON.stringify(newUser));
    setToken(accessToken);
    setUser(newUser);
    await refreshUser();
    return newUser;
  };

  const logout = () => {
    api.post('/auth/logout').catch(() => undefined);
    localStorage.removeItem('agriconnect_token');
    localStorage.removeItem('agriconnect_refresh_token');
    localStorage.removeItem('agriconnect_user');
    setUser(null);
    setProfile(null);
    setToken(null);
  };

  return (
    <AuthContext.Provider value={{ user, profile, token, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
