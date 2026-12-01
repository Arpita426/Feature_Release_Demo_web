import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AuthUser } from '../types/auth';
import {
  fetchCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from '../services/authApi';

const AUTH_TOKEN_KEY = 'demostore_auth_token';

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isInitializing: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (input: {
    fullName: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem(AUTH_TOKEN_KEY);
    } catch {
      return null;
    }
  });
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isInitializing, setIsInitializing] = useState<boolean>(true);

  const persistToken = useCallback((nextToken: string | null) => {
    setToken(nextToken);
    try {
      if (nextToken) {
        window.localStorage.setItem(AUTH_TOKEN_KEY, nextToken);
      } else {
        window.localStorage.removeItem(AUTH_TOKEN_KEY);
      }
      // Remove legacy manual userId key if present
      window.localStorage.removeItem('demostore_user_id');
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function restoreSession() {
      if (!token) {
        if (active) {
          setUser(null);
          setIsInitializing(false);
        }
        return;
      }

      try {
        const currentUser = await fetchCurrentUser(token);
        if (active) {
          setUser(currentUser);
        }
      } catch {
        if (active) {
          persistToken(null);
          setUser(null);
        }
      } finally {
        if (active) {
          setIsInitializing(false);
        }
      }
    }

    void restoreSession();
    return () => {
      active = false;
    };
  }, [token, persistToken]);

  const login = useCallback(
    async (email: string, password: string) => {
      const data = await loginUser({ email, password });
      persistToken(data.token);
      setUser(data.user);
    },
    [persistToken]
  );

  const register = useCallback(
    async (input: {
      fullName: string;
      email: string;
      password: string;
      confirmPassword: string;
    }) => {
      const data = await registerUser(input);
      persistToken(data.token);
      setUser(data.user);
    },
    [persistToken]
  );

  const logout = useCallback(async () => {
    const activeToken = token;
    persistToken(null);
    setUser(null);
    await logoutUser(activeToken);
  }, [token, persistToken]);

  return (
    <AuthContext.Provider value={{ user, token, isInitializing, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
