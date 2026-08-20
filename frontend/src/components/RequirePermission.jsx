import { Alert, Box, CircularProgress } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Client-side route guard. The backend still checks permissions on every call;
 * this only keeps the UI from showing screens the user cannot use.
 */
export default function RequirePermission({ permission, children }) {
  const { t } = useTranslation();
  const { user, loading, can } = useAuth();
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

  if (permission && !can(permission)) {
    return (
      <Alert severity="warning" sx={{ mt: 2 }}>
        {t('auth.noPermission', { permission })}
      </Alert>
    );
  }

  return children;
}
