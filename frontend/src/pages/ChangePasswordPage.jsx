import { Alert, Button, Card, CardContent, Stack, TextField, Typography } from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import api, { errorMessage } from '../api/client';

export default function ChangePasswordPage() {
  const { t } = useTranslation();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [message, setMessage] = useState(null);

  async function submit(e) {
    e.preventDefault();
    if (form.newPassword !== form.confirm) {
      setMessage({ type: 'error', text: t('auth.passwordMismatch') });
      return;
    }
    try {
      await api.post('/api/account/my-profile/change-password', {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      setMessage({ type: 'success', text: t('auth.passwordChanged') });
      setForm({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (error) {
      setMessage({ type: 'error', text: errorMessage(error) });
    }
  }

  return (
    <Card sx={{ maxWidth: 480 }}>
      <CardContent>
        <Typography variant="h6" fontWeight={700} gutterBottom>
          {t('common.changePassword')}
        </Typography>

        {message && (
          <Alert severity={message.type} sx={{ mb: 2 }}>
            {message.text}
          </Alert>
        )}

        <form onSubmit={submit}>
          <Stack spacing={2}>
            <TextField
              label={t('auth.currentPassword')}
              type="password"
              value={form.currentPassword}
              onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
              required
            />
            <TextField
              label={t('auth.newPassword')}
              type="password"
              value={form.newPassword}
              onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
              required
            />
            <TextField
              label={t('auth.confirmPassword')}
              type="password"
              value={form.confirm}
              onChange={(e) => setForm({ ...form, confirm: e.target.value })}
              required
            />
            <Button type="submit" variant="contained">
              {t('auth.update')}
            </Button>
          </Stack>
        </form>
      </CardContent>
    </Card>
  );
}
