import { MenuItem, TextField } from '@mui/material';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import FormDialog from '../../components/FormDialog';
import { departmentOptions } from './caseRules';

/** Handing a case over needs both halves of the answer: a person and the team they answer to. */
const EMPTY_ASSIGNMENT = { userId: '', department: '' };

export default function AssignCaseDialog({ open, subject, users, onClose, onSubmit }) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(EMPTY_ASSIGNMENT);

  // The dialog stays mounted so it can animate closed, so the draft is refilled on every open
  // rather than by remounting. An already-assigned case opens on its current owner.
  useEffect(() => {
    if (!open) return;
    setDraft({
      userId: subject?.assigneeUserId ?? '',
      department: subject?.department ?? '',
    });
  }, [open, subject]);

  const update = (field, value) => setDraft((previous) => ({ ...previous, [field]: value }));

  return (
    <FormDialog
      open={open}
      title={t('cases.assignTitle', { code: subject?.code })}
      maxWidth="xs"
      submitLabel={t('cases.assign')}
      submitDisabled={draft.userId === '' || draft.department === ''}
      onClose={onClose}
      onSubmit={() => onSubmit({ userId: draft.userId, department: Number(draft.department) })}
    >
      <TextField
        select
        required
        label={t('cases.assignTo')}
        value={draft.userId}
        onChange={(event) => update('userId', event.target.value)}
      >
        {users.map((user) => (
          <MenuItem key={user.id} value={user.id}>
            {user.name ? `${user.name} (${user.userName})` : user.userName}
          </MenuItem>
        ))}
      </TextField>

      <TextField
        select
        required
        label={t('cases.department')}
        value={draft.department}
        onChange={(event) => update('department', event.target.value)}
      >
        {departmentOptions(t).map((option) => (
          <MenuItem key={option.value} value={option.value}>
            {option.label}
          </MenuItem>
        ))}
      </TextField>
    </FormDialog>
  );
}
