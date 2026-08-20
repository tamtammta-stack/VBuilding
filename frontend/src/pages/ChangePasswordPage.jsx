import { Alert, Button, Card, CardContent, Stack, TextField, Typography } from '@mui/material';
import { useState } from 'react';
import api, { errorMessage } from '../api/client';

export default function ChangePasswordPage() {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [message, setMessage] = useState(null);

  async function submit(e) {
    e.preventDefault();
    if (form.newPassword !== form.confirm) {
      setMessage({ type: 'error', text: 'Xác nhận mật khẩu không khớp.' });
      return;
    }
    try {
      await api.post('/api/account/my-profile/change-password', {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      setMessage({ type: 'success', text: 'Đổi mật khẩu thành công.' });
      setForm({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (e2) {
      setMessage({ type: 'error', text: errorMessage(e2) });
    }
  }

  return (
    <Card sx={{ maxWidth: 480 }}>
      <CardContent>
        <Typography variant="h6" fontWeight={700} gutterBottom>
          Đổi mật khẩu
        </Typography>

        {message && (
          <Alert severity={message.type} sx={{ mb: 2 }}>
            {message.text}
          </Alert>
        )}

        <form onSubmit={submit}>
          <Stack spacing={2}>
            <TextField
              label="Mật khẩu hiện tại"
              type="password"
              value={form.currentPassword}
              onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
              required
            />
            <TextField
              label="Mật khẩu mới"
              type="password"
              value={form.newPassword}
              onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
              required
            />
            <TextField
              label="Xác nhận mật khẩu mới"
              type="password"
              value={form.confirm}
              onChange={(e) => setForm({ ...form, confirm: e.target.value })}
              required
            />
            <Button type="submit" variant="contained">
              Cập nhật
            </Button>
          </Stack>
        </form>
      </CardContent>
    </Card>
  );
}
