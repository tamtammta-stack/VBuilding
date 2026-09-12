import { Checkbox, FormControlLabel, MenuItem, TextField } from '@mui/material';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CASE_PRIORITY, CASE_TYPE } from '../../api';
import { CasePriorityValues, enumOptions } from '../../api/enums';
import FormDialog from '../../components/FormDialog';
import { caseTypeOptions, departmentOptions, durationLabel } from './caseRules';

const TECHNICAL_DEPARTMENT = 1;
const DEFAULT_SLA_MINUTES = 60;

const EMPTY_GROUP = {
  code: '',
  name: '',
  caseType: CASE_TYPE.feedback,
  defaultDepartment: TECHNICAL_DEPARTMENT,
  slaMinutes: DEFAULT_SLA_MINUTES,
  defaultPriority: CASE_PRIORITY.normal,
  isEmergencyByDefault: false,
  isActive: true,
  displayOrder: 0,
};

/** Creates an issue group, or edits the one passed as `group`. */
export default function IssueGroupDialog({ open, group, onClose, onSubmit }) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(EMPTY_GROUP);

  // The dialog stays mounted so it can animate closed, so the draft is refilled every time it
  // opens instead of by remounting the component.
  useEffect(() => {
    if (open) setDraft(group ? { ...group } : { ...EMPTY_GROUP });
  }, [open, group]);

  const update = (field, value) => setDraft((previous) => ({ ...previous, [field]: value }));

  const selects = [
    { field: 'caseType', label: t('issueGroups.caseType'), options: caseTypeOptions(t) },
    {
      field: 'defaultDepartment',
      label: t('issueGroups.department'),
      options: departmentOptions(t),
    },
    {
      field: 'defaultPriority',
      label: t('issueGroups.defaultPriority'),
      options: enumOptions(t, 'casePriority', CasePriorityValues),
    },
  ];

  const checkboxes = [
    { field: 'isEmergencyByDefault', label: t('issueGroups.emergencyByDefault') },
    { field: 'isActive', label: t('common.active') },
  ];

  return (
    <FormDialog
      open={open}
      title={group ? t('issueGroups.edit') : t('issueGroups.add')}
      maxWidth="xs"
      onClose={onClose}
      onSubmit={() => onSubmit(draft)}
      submitDisabled={!draft.code.trim() || !draft.name.trim()}
    >
      <TextField
        required
        label={t('issueGroups.code')}
        value={draft.code}
        onChange={(event) => update('code', event.target.value)}
        // Cases already reference the code in exported reports, so the server ignores changes.
        disabled={Boolean(group)}
        helperText={group ? t('issueGroups.codeReadOnly') : undefined}
      />

      <TextField
        required
        label={t('issueGroups.name')}
        value={draft.name}
        onChange={(event) => update('name', event.target.value)}
      />

      {selects.map((select) => (
        <TextField
          key={select.field}
          select
          label={select.label}
          value={draft[select.field]}
          onChange={(event) => update(select.field, Number(event.target.value))}
        >
          {select.options.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>
      ))}

      <TextField
        required
        type="number"
        label={t('issueGroups.slaMinutes')}
        value={draft.slaMinutes}
        onChange={(event) => update('slaMinutes', event.target.value)}
        helperText={durationLabel(Number(draft.slaMinutes) || 0, t)}
      />

      <TextField
        type="number"
        label={t('issueGroups.displayOrder')}
        value={draft.displayOrder}
        onChange={(event) => update('displayOrder', event.target.value)}
      />

      {checkboxes.map((checkbox) => (
        <FormControlLabel
          key={checkbox.field}
          label={checkbox.label}
          control={
            <Checkbox
              checked={Boolean(draft[checkbox.field])}
              onChange={(event) => update(checkbox.field, event.target.checked)}
            />
          }
        />
      ))}
    </FormDialog>
  );
}
