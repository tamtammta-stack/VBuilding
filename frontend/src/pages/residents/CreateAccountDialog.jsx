import { TextField } from '@mui/material';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import FormDialog from '../../components/FormDialog';
import { accountDraftOf } from './residentRules';

const EMPTY_ACCOUNT = { userName: '', password: '' };

/** Gives one resident a portal account so they can see their own invoices and raise tickets. */
export default function CreateAccountDialog({ open, resident, onClose, onSubmit }) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(EMPTY_ACCOUNT);

  // The dialog stays mounted so it can animate closed, so the draft is refilled every time it
  // opens instead of by remounting the component.
  useEffect(() => {
    if (open) setDraft(accountDraftOf(resident));
  }, [open, resident]);

  const update = (field, value) => setDraft((previous) => ({ ...previous, [field]: value }));

  return (
    <FormDialog
      open={open}
      title={t('residents.createAccountFor', { name: resident?.fullName })}
      submitLabel={t('residents.createAccountAction')}
      maxWidth="xs"
      onClose={onClose}
      onSubmit={() => onSubmit(draft)}
    >
      <TextField
        label={t('users.userName')}
        helperText={t('residents.userNameHint')}
        value={draft.userName}
        onChange={(event) => update('userName', event.target.value)}
      />

      <TextField
        label={t('residents.tempPassword')}
        type="password"
        helperText={t('residents.tempPasswordHint')}
        value={draft.password}
        onChange={(event) => update('password', event.target.value)}
      />
    </FormDialog>
  );
}
