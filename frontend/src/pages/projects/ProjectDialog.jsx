import { Checkbox, FormControlLabel, TextField } from '@mui/material';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import FormDialog from '../../components/FormDialog';
import { emptyProjectDraft, projectDraftOf } from './projectRules';

/** Creates a project, or edits the one passed as `project`. */
export default function ProjectDialog({ open, project, onClose, onSubmit }) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(emptyProjectDraft);

  // The dialog stays mounted so it can animate closed, so the draft is refilled every time it
  // opens instead of by remounting the component.
  useEffect(() => {
    if (open) setDraft(projectDraftOf(project));
  }, [open, project]);

  const update = (field, value) => setDraft((previous) => ({ ...previous, [field]: value }));

  return (
    <FormDialog
      open={open}
      title={project ? t('projects.edit') : t('projects.add')}
      onClose={onClose}
      onSubmit={() => onSubmit(draft)}
      submitDisabled={!draft.code.trim() || !draft.name.trim()}
    >
      <TextField
        required
        label={t('projects.code')}
        value={draft.code}
        onChange={(event) => update('code', event.target.value)}
        helperText={t('projects.codeHint')}
        inputProps={{ maxLength: 50 }}
      />

      <TextField
        required
        label={t('projects.name')}
        value={draft.name}
        onChange={(event) => update('name', event.target.value)}
        inputProps={{ maxLength: 200 }}
      />

      <TextField
        label={t('projects.address')}
        value={draft.address}
        onChange={(event) => update('address', event.target.value)}
        inputProps={{ maxLength: 500 }}
      />

      <FormControlLabel
        label={t('common.active')}
        control={
          <Checkbox
            checked={Boolean(draft.isActive)}
            onChange={(event) => update('isActive', event.target.checked)}
          />
        }
      />
    </FormDialog>
  );
}
