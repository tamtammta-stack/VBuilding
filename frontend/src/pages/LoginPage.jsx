import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { errorMessage } from '../api/client';
import { SUPPORTED_LANGUAGES } from '../i18n';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { t, i18n } = useTranslation();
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
      setError(errorMessage(err, t('auth.signInFailed')));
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
        bgcolor: 'background.default',
        p: 2,
      }}
    >
      <Card sx={{ width: 420 }} elevation={3}>
        <CardContent sx={{ p: 4 }}>
          <Stack direction="row" alignItems="flex-start">
            <Box sx={{ flexGrow: 1 }}>
              <Typography variant="h5" fontWeight={700} gutterBottom>
                {t('auth.title')}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                {t('auth.subtitle')}
              </Typography>
            </Box>

            <TextField
              select
              size="small"
              value={i18n.resolvedLanguage}
              onChange={(e) => i18n.changeLanguage(e.target.value)}
              sx={{ width: 130 }}
            >
              {SUPPORTED_LANGUAGES.map((language) => (
                <MenuItem key={language.code} value={language.code}>
                  {language.label}
                </MenuItem>
              ))}
            </TextField>
          </Stack>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <form onSubmit={handleSubmit}>
            <Stack spacing={2}>
              <TextField
                label={t('auth.tenant')}
                placeholder={t('auth.tenantHint')}
                value={form.tenantName}
                onChange={set('tenantName')}
                fullWidth
              />
              <TextField
                label={t('auth.userName')}
                value={form.userName}
                onChange={set('userName')}
                required
                autoFocus
                fullWidth
              />
              <TextField
                label={t('auth.password')}
                type="password"
                value={form.password}
                onChange={set('password')}
                required
                fullWidth
              />
              <Button type="submit" variant="contained" size="large" disabled={submitting}>
                {submitting ? t('auth.signingIn') : t('auth.signIn')}
              </Button>
            </Stack>
          </form>

          {/* Convenience only while developing; never shipped to a production build. */}
          {import.meta.env.DEV && (
            <>
              <Divider sx={{ my: 3 }}>{t('auth.defaultAccount')}</Divider>

              <Button
                fullWidth
                size="small"
                variant="outlined"
                onClick={() => setForm({ userName: 'admin', password: '1q2w3E*', tenantName: '' })}
              >
                admin / 1q2w3E*
              </Button>

              <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
                {t('auth.defaultAccountHint')}
              </Typography>
            </>
          )}
        </CardContent>
      </Card>
    </Box>
  );
}
