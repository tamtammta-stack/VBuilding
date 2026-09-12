import { TextField } from '@mui/material';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import FormDialog from '../../components/FormDialog';

/** Sets a new password for someone else's account; the owner is not asked for the old one. */
export default function ResetPasswordDialog({ open, onClose, onSubmit }) {
  const { t } = useTranslation();
  const [password, setPassword] = useState('');

  // The box is cleared on every open so a password is never left behind in the DOM.
  useEffect(() => {
    if (open) setPassword('');
  }, [open]);

  return (
    <FormDialog
      open={open}
      title={t('users.resetPassword')}
      onClose={onClose}
      onSubmit={() => onSubmit(password)}
      submitLabel={t('common.confirm')}
      maxWidth="xs"
    >
      <TextField
        label={t('users.newPassword')}
        type="password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
      />
    </FormDialog>
  );
}
