import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { authApi, clearAuth, loadAuth, saveAuth } from '../api';
import { TOGGLE_ON, toLimit } from '../api/features';
import { useThemeSettings } from '../theme/ThemeSettingsContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { resetToDefaults } = useThemeSettings();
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
        const profile = await authApi.me();
        if (!mounted) return;
        const next = { ...auth, user: profile };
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
    const session = await authApi.login({ userName, password, tenantName });
    saveAuth(session);
    setAuth(session);
    return session;
  }

  // Tokens are stateless JWTs, so signing out only needs to clear the client state.
  // The theme is reset too, otherwise the next user on this browser inherits it.
  function logout() {
    clearAuth();
    resetToDefaults();
    setAuth(null);
  }

  const value = useMemo(() => {
    const user = auth?.user ?? null;
    const permissions = user?.grantedPermissions ?? [];
    const roles = user?.roles ?? [];
    const features = user?.features ?? {};

    // A profile that carries no feature dictionary at all predates the plan module, and hiding
    // every optional module from it would break screens that used to work. An empty plan is a
    // different thing from an unknown one, so only the unknown one falls back to "everything on".
    const featuresUnknown = Object.keys(features).length === 0;

    return {
      auth,
      user,
      roles,
      permissions,
      features,
      loading,
      login,
      logout,
      isAdmin: roles.includes('admin'),
      // An array asks for any one of its entries, for screens two different powers lead to.
      can: (permission) =>
        !permission || [].concat(permission).some((name) => permissions.includes(name)),
      hasRole: (role) => roles.includes(role),
      hasFeature: (name) => featuresUnknown || features[name] === TOGGLE_ON,
      featureValue: (name, fallback) => toLimit(features[name] ?? fallback),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// The hook is the context's public face and belongs next to its provider; the price is a full
// reload instead of a hot one when this file changes, which is rare.
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside an AuthProvider');
  return ctx;
}
