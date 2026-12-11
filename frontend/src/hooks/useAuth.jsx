import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('saa_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('saa_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('saa_token')));

  const refreshProfile = useCallback(async () => {
    const currentToken = localStorage.getItem('saa_token');
    if (!currentToken) {
      setLoading(false);
      return;
    }
    try {
      const profile = await authApi.me();
      setUser(profile);
      localStorage.setItem('saa_user', JSON.stringify(profile));
    } catch {
      localStorage.removeItem('saa_token');
      localStorage.removeItem('saa_user');
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const loginSuccess = (authPayload) => {
    localStorage.setItem('saa_token', authPayload.access_token);
    localStorage.setItem('saa_user', JSON.stringify(authPayload.user));
    setToken(authPayload.access_token);
    setUser(authPayload.user);
  };

  const updateUserLocal = (updatedUser) => {
    localStorage.setItem('saa_user', JSON.stringify(updatedUser));
    setUser(updatedUser);
  };

  const logout = () => {
    localStorage.removeItem('saa_token');
    localStorage.removeItem('saa_user');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token && user),
        loading,
        loginSuccess,
        updateUserLocal,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
