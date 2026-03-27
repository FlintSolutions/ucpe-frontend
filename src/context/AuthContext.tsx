import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { api, ApiError } from '../services/api';
import { type NotActivatedError } from '../utils/authErrors';

export interface AuthUser {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  role: 'public' | 'client' | 'admin' | 'employee';
  country: string | null;
  address: string | null;
  phone: string | null;
  isActivated: boolean;
  permissions: string[] | null;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => Promise<void>;
  loginWithData: (userData: AuthUser) => void;
}

export interface RegisterData {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  country?: string;
  address?: string;
  phone?: string;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser]       = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<{ success: boolean; data: AuthUser }>('/api/users/me')
      .then(res => setUser(res.data))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  async function login(email: string, password: string): Promise<AuthUser> {
    try {
      const res = await api.post<{ success: boolean; data: AuthUser }>(
        '/api/auth/login', { email, password }
      );
      setUser(res.data);
      return res.data;
    } catch (err: unknown) {
      if (err instanceof ApiError && err.code === 'ACCOUNT_NOT_ACTIVATED') {
        const notActivated = new Error(err.message) as NotActivatedError;
        notActivated.code  = 'ACCOUNT_NOT_ACTIVATED';
        const d            = err.data as Record<string, unknown> | undefined;
        notActivated.email = typeof d?.email === 'string' ? d.email : email;
        throw notActivated;
      }
      throw new Error(err instanceof Error ? err.message : 'Erreur de connexion.');
    }
  }

  async function register(data: RegisterData): Promise<void> {
    await api.post('/api/auth/register', data);
  }

  function loginWithData(userData: AuthUser): void {
    setUser(userData);
  }

  async function logout(): Promise<void> {
    await api.post('/api/auth/logout', {});
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, loginWithData }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

/** Returns true if user can access the given admin page key */
// eslint-disable-next-line react-refresh/only-export-components
export function canAccessPage(user: AuthUser | null, pageKey: string): boolean {
  if (!user) return false;
  if (user.role === 'admin') return true;
  if (user.role === 'employee') return user.permissions?.includes(pageKey) ?? false;
  return false;
}