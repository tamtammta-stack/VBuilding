import { Alert, Box, CircularProgress } from '@mui/material';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Chặn route ở phía client. Backend vẫn kiểm tra lại quyền trên từng API,
 * phần này chỉ để trải nghiệm người dùng tốt hơn.
 */
export default function RequirePermission({ permission, children }) {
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
        Bạn không có quyền truy cập chức năng này ({permission}).
      </Alert>
    );
  }

  return children;
}
