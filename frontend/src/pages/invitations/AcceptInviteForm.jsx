import { Alert, Button, Chip, Divider, Stack, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { roleLabel, sortRoleNames } from '../../utils/roles';

/** The sign-up form of an invitation that was read successfully. */
export default function AcceptInviteForm({ accept }) {
  const { t } = useTranslation();
  const { invitation, form, setField, submitting, error, clearError, submit } = accept;

  function handleSubmit(event) {
    event.preventDefault();
    submit();
  }

  return (
    <form onSubmit={handleSubmit}>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        {t('invitations.acceptSubtitle', { email: invitation.email })}
      </Typography>

      <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap sx={{ mb: 2 }}>
        {invitation.tenantName && (
          <Chip size="small" color="primary" label={invitation.tenantName} />
        )}
        {sortRoleNames(invitation.roleNames).map((role) => (
          <Chip key={role} size="small" variant="outlined" label={roleLabel(t, role)} />
        ))}
      </Stack>

      <Divider sx={{ mb: 2 }} />

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={clearError}>
          {error}
        </Alert>
      )}

      <Stack spacing={2}>
        <TextField
          label={t('users.userName')}
          value={form.userName}
          onChange={setField('userName')}
          required
          autoFocus
        />
        <TextField label={t('users.fullName')} value={form.name} onChange={setField('name')} />
        <TextField
          label={t('users.phone')}
          value={form.phoneNumber}
          onChange={setField('phoneNumber')}
        />
        <TextField
          label={t('auth.password')}
          type="password"
          value={form.password}
          onChange={setField('password')}
          required
        />
        <TextField
          label={t('auth.confirmPassword')}
          type="password"
          value={form.confirm}
          onChange={setField('confirm')}
          required
        />

        <Button type="submit" variant="contained" size="large" disabled={submitting}>
          {submitting ? t('invitations.creating') : t('invitations.createAccount')}
        </Button>
      </Stack>
    </form>
  );
}
