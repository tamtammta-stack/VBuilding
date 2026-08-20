import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { errorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ userName: '', password: '', tenantName: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(form);
      navigate(location.state?.from?.pathname || '/', { replace: true });
    } catch (err) {
      setError(errorMessage(err, 'Đăng nhập thất bại.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: '#eef1f7',
        p: 2,
      }}
    >
      <Card sx={{ width: 420 }} elevation={3}>
        <CardContent sx={{ p: 4 }}>
          <Typography variant="h5" fontWeight={700} gutterBottom>
            VBuilding Admin
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Đăng nhập hệ thống quản lý tòa nhà
          </Typography>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <form onSubmit={handleSubmit}>
            <Stack spacing={2}>
              <TextField
                label="Tenant"
                placeholder="Bỏ trống nếu đăng nhập vào host"
                value={form.tenantName}
                onChange={set('tenantName')}
                fullWidth
              />
              <TextField
                label="Tên đăng nhập"
                value={form.userName}
                onChange={set('userName')}
                required
                autoFocus
                fullWidth
              />
              <TextField
                label="Mật khẩu"
                type="password"
                value={form.password}
                onChange={set('password')}
                required
                fullWidth
              />
              <Button type="submit" variant="contained" size="large" disabled={submitting}>
                {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
              </Button>
            </Stack>
          </form>

          <Divider sx={{ my: 3 }}>Tài khoản mặc định</Divider>

          <Button
            fullWidth
            size="small"
            variant="outlined"
            onClick={() => setForm({ userName: 'admin', password: '1q2w3E*', tenantName: '' })}
          >
            admin / 1q2w3E*
          </Button>

          <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
            Tài khoản do DbMigrator tạo ở lần chạy đầu. Hãy đổi mật khẩu ngay sau khi đăng nhập.
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
}
