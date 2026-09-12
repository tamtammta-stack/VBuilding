import {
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
import { errorMessage } from '../api';
import NoticeBar from '../components/NoticeBar';
import { useAuth } from '../context/AuthContext';
import { useNotice } from '../hooks';
import { SUPPORTED_LANGUAGES } from '../i18n';

const EMPTY_FORM = { userName: '', password: '', tenantName: '' };

/** Public sign-in screen: tenant, credentials and the language the app starts in. */
export default function LoginPage() {
  const { t, i18n } = useTranslation();
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const notice = useNotice();
  const { clear, showError } = notice;

  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    clear();
    setSubmitting(true);
    try {
      await login(form);
      // Back to wherever the guard interrupted the visitor, or to the dashboard.
      navigate(location.state?.from?.pathname || '/', { replace: true });
    } catch (err) {
      // The banner flattens the error itself but knows no fallback, so the wording that belongs
      // to signing in is applied first — a network failure carries no message of its own.
      showError(new Error(errorMessage(err, t('auth.signInFailed'))));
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

          {notice.notice && (
            <Box sx={{ mb: 2 }}>
              <NoticeBar notice={notice.notice} onClose={clear} />
            </Box>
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
