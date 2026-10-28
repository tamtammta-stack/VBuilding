import { InputAdornment, TextField, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessage } from '../../api';
import FormDialog from '../../components/FormDialog';
import PasswordField from '../../components/PasswordField';
import { COUNTRY_PREFIX, digitsOnly, toInternationalPhone } from './phoneNumber';
import RoleCheckboxList from './RoleCheckboxList';

const EMPTY_FORM = {
  userName: '',
  name: '',
  email: '',
  phone: '',
  password: '',
  roleNames: [],
};

/**
 * Creates a local account. Invited people go through `InviteUsersDialog` instead.
 *
 * A rejected request — most often a password the identity rules refuse — is shown here, next to
 * the box that caused it, and the typed values stay on screen.
 */
export default function CreateUserDialog({ open, roles, onClose, onSubmit }) {
  const { t } = useTranslation();
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Opening the dialog starts a new account rather than resuming the last abandoned one.
  useEffect(() => {
    if (open) {
      setForm(EMPTY_FORM);
      setError(null);
    }
  }, [open]);

  const setField = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  async function handleSubmit() {
    const { phone, ...account } = form;

    setError(null);
    setSubmitting(true);
    try {
      await onSubmit({ ...account, phoneNumber: toInternationalPhone(phone) || null });
    } catch (submitError) {
      setError(errorMessage(submitError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <FormDialog
      open={open}
      title={t('users.add')}
      onClose={onClose}
      onSubmit={handleSubmit}
      submitting={submitting}
      error={error}
    >
      <TextField
        label={t('users.userName')}
        value={form.userName}
        onChange={setField('userName')}
        required
      />
      <TextField label={t('users.fullName')} value={form.name} onChange={setField('name')} />
      <TextField
        label={t('users.email')}
        type="email"
        helperText={t('users.emailHint')}
        value={form.email}
        onChange={setField('email')}
        required
      />
      <TextField
        label={t('users.phone')}
        value={form.phone}
        onChange={(event) => setForm({ ...form, phone: digitsOnly(event.target.value) })}
        helperText={t('users.phoneHint')}
        inputProps={{ inputMode: 'tel', pattern: '0?[0-9]{9,10}' }}
        InputProps={{
          startAdornment: <InputAdornment position="start">{COUNTRY_PREFIX}</InputAdornment>,
        }}
      />
      <PasswordField
        label={t('auth.password')}
        value={form.password}
        onChange={setField('password')}
        required
      />

      <Typography variant="subtitle2">{t('users.roles')}</Typography>
      <RoleCheckboxList
        roles={roles}
        selectedNames={form.roleNames}
        onChange={(roleNames) => setForm({ ...form, roleNames })}
      />
    </FormDialog>
  );
}
