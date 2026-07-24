import React, { createContext, useState, useEffect, useContext } from 'react';
import { authStorage, apiService } from '../services/api';
import { useRouter } from 'expo-router';

interface User {
  id: string;
  name: string;
  email: string;
  role?: string;
  trainerId?: string | null;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  checkSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    checkSession();
  }, []);

  const checkSession = async () => {
    try {
      const token = await authStorage.getToken();
      const storedUser = await authStorage.getUser();
      if (token && storedUser) {
        setUser(storedUser);
      } else {
        setUser(null);
      }
    } catch (e) {
      console.error('Failed to load session', e);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      const res = await apiService.login(email, password);
      if (res.success && res.user) {
        setUser(res.user);
        return { success: true };
      } else {
        return { success: false, error: res.error || 'Login failed' };
      }
    } catch (error: any) {
      console.error('Login error in AuthContext', error);
      return { 
        success: false, 
        error: error.response?.data?.error || 'Failed to connect to server. Please check your network.' 
      };
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      await authStorage.clearAuth();
      setUser(null);
      router.replace('/');
    } catch (e) {
      console.error('Logout error', e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, checkSession }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
