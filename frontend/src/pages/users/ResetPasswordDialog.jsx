import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessage } from '../../api';
import FormDialog from '../../components/FormDialog';
import PasswordField from '../../components/PasswordField';

/** Sets a new password for someone else's account; the owner is not asked for the old one. */
export default function ResetPasswordDialog({ open, onClose, onSubmit }) {
  const { t } = useTranslation();
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // The box is cleared on every open so a password is never left behind in the DOM.
  useEffect(() => {
    if (open) {
      setPassword('');
      setError(null);
    }
  }, [open]);

  async function handleSubmit() {
    setError(null);
    setSubmitting(true);
    try {
      await onSubmit(password);
    } catch (submitError) {
      setError(errorMessage(submitError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <FormDialog
      open={open}
      title={t('users.resetPassword')}
      onClose={onClose}
      onSubmit={handleSubmit}
      submitLabel={t('common.confirm')}
      submitting={submitting}
      error={error}
      maxWidth="xs"
    >
      <PasswordField
        label={t('users.newPassword')}
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        required
      />
    </FormDialog>
  );
}
