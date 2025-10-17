import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { apiFetch } from '../api/client.js';

const AuthContext = createContext(undefined);

function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function bootstrap() {
      try {
        const response = await apiFetch('/auth/me', { method: 'GET' });
        if (!response.ok) {
          throw new Error('Unauthenticated');
        }
        const data = await response.json();
        if (isMounted) {
          setUser(data.user);
        }
      } catch (error) {
        if (isMounted) {
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    bootstrap();

    return () => {
      isMounted = false;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const response = await apiFetch(
      '/auth/login',
      {
        method: 'POST',
        body: credentials,
      },
      false
    );

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}));
      throw new Error(errorBody.message || 'Giriş yapılamadı');
    }

    const data = await response.json();
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const response = await apiFetch(
      '/auth/register',
      {
        method: 'POST',
        body: payload,
      },
      false
    );

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}));
      throw new Error(errorBody.message || 'Kayıt oluşturulamadı');
    }

    const data = await response.json();
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    await apiFetch(
      '/auth/logout',
      {
        method: 'POST',
      },
      false
    );
    setUser(null);
  }, []);

  const forgotPassword = useCallback(async (payload) => {
    const response = await apiFetch(
      '/auth/forgot-password',
      {
        method: 'POST',
        body: payload,
      },
      false
    );

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}));
      throw new Error(errorBody.message || 'İşlem başarısız');
    }

    return response.json();
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      login,
      register,
      logout,
      forgotPassword,
    }),
    [user, loading, login, register, logout, forgotPassword]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

function useAuth() {
  const context = useContext(AuthContext);

  if (context === undefined) {
    throw new Error('useAuth sadece AuthProvider içinde kullanılabilir');
  }

  return context;
}

export { AuthProvider, useAuth };
