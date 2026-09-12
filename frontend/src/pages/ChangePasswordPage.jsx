import { Button, Card, CardContent, Stack, TextField, Typography } from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { accountApi } from '../api';
import NoticeBar from '../components/NoticeBar';
import { useNotice } from '../hooks';

const EMPTY_FORM = { currentPassword: '', newPassword: '', confirm: '' };

/** Lets a signed-in user change their own password; also the target of a forced change. */
export default function ChangePasswordPage() {
  const { t } = useTranslation();
  const notice = useNotice();
  const { run, showError } = notice;

  const [form, setForm] = useState(EMPTY_FORM);

  const set = (field) => (event) =>
    setForm((current) => ({ ...current, [field]: event.target.value }));

  async function submit(event) {
    event.preventDefault();

    if (form.newPassword !== form.confirm) {
      // The banner is fed by `errorMessage`, so a local rule is raised the way a server one
      // arrives rather than given a second, differently shaped channel.
      showError(new Error(t('auth.passwordMismatch')));
      return;
    }

    const changed = await run(
      () =>
        accountApi.changePassword({
          currentPassword: form.currentPassword,
          newPassword: form.newPassword,
        }),
      { success: t('auth.passwordChanged') },
    );

    if (changed) setForm(EMPTY_FORM);
  }

  return (
    <Card sx={{ maxWidth: 480 }}>
      <CardContent>
        <Stack spacing={2}>
          <Typography variant="h6" fontWeight={700}>
            {t('common.changePassword')}
          </Typography>

          <NoticeBar notice={notice.notice} onClose={notice.clear} />

          <form onSubmit={submit}>
            <Stack spacing={2}>
              <TextField
                label={t('auth.currentPassword')}
                type="password"
                value={form.currentPassword}
                onChange={set('currentPassword')}
                required
              />
              <TextField
                label={t('auth.newPassword')}
                type="password"
                value={form.newPassword}
                onChange={set('newPassword')}
                required
              />
              <TextField
                label={t('auth.confirmPassword')}
                type="password"
                value={form.confirm}
                onChange={set('confirm')}
                required
              />
              <Button type="submit" variant="contained">
                {t('auth.update')}
              </Button>
            </Stack>
          </form>
        </Stack>
      </CardContent>
    </Card>
  );
}
