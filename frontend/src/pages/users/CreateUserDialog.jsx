import { TextField, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import FormDialog from '../../components/FormDialog';
import RoleCheckboxList from './RoleCheckboxList';

const EMPTY_FORM = { userName: '', name: '', email: '', password: '', roleNames: [] };

/** Creates a local account. Invited people go through `InviteUsersDialog` instead. */
export default function CreateUserDialog({ open, roles, onClose, onSubmit }) {
  const { t } = useTranslation();
  const [form, setForm] = useState(EMPTY_FORM);

  // Opening the dialog starts a new account rather than resuming the last abandoned one.
  useEffect(() => {
    if (open) setForm(EMPTY_FORM);
  }, [open]);

  const setField = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  return (
    <FormDialog
      open={open}
      title={t('users.add')}
      onClose={onClose}
      onSubmit={() => onSubmit(form)}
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
        label={t('auth.password')}
        type="password"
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
