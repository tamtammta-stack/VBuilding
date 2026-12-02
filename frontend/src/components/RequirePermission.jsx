import { Alert, Box, CircularProgress } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Client-side route guard. The backend still checks permissions on every call;
 * this only keeps the UI from showing screens the user cannot use.
 *
 * `permission` and `feature` fail differently on purpose. A missing permission is about this
 * person, so the screen says so and the user can ask for it; a missing feature is about the whole
 * workspace's plan, nobody signed in can do anything about it from here, and the menu entry is
 * gone as well — so that one redirects home rather than leaving a dead end at a bookmarked URL.
 */
export default function RequirePermission({ permission, feature, children }) {
  const { t } = useTranslation();
  const { user, loading, can, hasFeature } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Accounts created with a temporary password must set their own before doing anything.
  if (user.shouldChangePassword && location.pathname !== '/change-password') {
    return <Navigate to="/change-password" replace />;
  }

  if (permission && !can(permission)) {
    return (
      <Alert severity="warning" sx={{ mt: 2 }}>
        {t('auth.noPermission', { permission: [].concat(permission).join(', ') })}
      </Alert>
    );
  }

  if (feature && !hasFeature(feature)) {
    return <Navigate to="/" replace />;
  }

  return children;
}
