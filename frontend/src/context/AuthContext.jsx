import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import api, { clearAuth, loadAuth, saveAuth } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => loadAuth());
  const [loading, setLoading] = useState(true);

  // On reload: verify the token is still valid and refresh the profile and permissions.
  useEffect(() => {
    let mounted = true;
    async function bootstrap() {
      if (!auth?.accessToken) {
        setLoading(false);
        return;
      }
      try {
        const { data } = await api.get('/api/auth/me');
        if (!mounted) return;
        const next = { ...auth, user: data };
        saveAuth(next);
        setAuth(next);
      } catch {
        if (mounted) {
          clearAuth();
          setAuth(null);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    bootstrap();
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function login({ userName, password, tenantName }) {
    const { data } = await api.post('/api/auth/login', {
      userName,
      password,
      tenantName: tenantName || null,
    });
    saveAuth(data);
    setAuth(data);
    return data;
  }

  // Tokens are stateless JWTs, so signing out only needs to clear the client state.
  // The cached theme goes too, otherwise the next user on this browser inherits it.
  function logout() {
    clearAuth();
    localStorage.removeItem('vbuilding.theme');
    setAuth(null);
  }

  const value = useMemo(() => {
    const user = auth?.user ?? null;
    const permissions = user?.grantedPermissions ?? [];
    const roles = user?.roles ?? [];

    return {
      auth,
      user,
      roles,
      permissions,
      loading,
      login,
      logout,
      isAdmin: roles.includes('admin'),
      can: (permission) => !permission || permissions.includes(permission),
      hasRole: (role) => roles.includes(role),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside an AuthProvider');
  return ctx;
}
