import { Checkbox, FormControlLabel, MenuItem, TextField } from '@mui/material';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import FormDialog from '../../components/FormDialog';
import { assignableProjects, buildingDraftOf } from './buildingRules';

/** Edits a building, including which project it belongs to. */
export default function BuildingDialog({ building, projects, onClose, onSubmit }) {
  const { t } = useTranslation();
  const open = Boolean(building);
  const [draft, setDraft] = useState(() => buildingDraftOf({}));

  // The dialog stays mounted so it can animate closed, so the draft is refilled every time it
  // opens instead of by remounting the component.
  useEffect(() => {
    if (building) setDraft(buildingDraftOf(building));
  }, [building]);

  const update = (field, value) => setDraft((previous) => ({ ...previous, [field]: value }));
  const choices = assignableProjects(projects, building?.projectId);

  return (
    <FormDialog
      open={open}
      title={t('buildings.edit')}
      onClose={onClose}
      onSubmit={() => onSubmit(draft)}
      submitDisabled={!draft.projectId || !draft.code.trim() || !draft.name.trim()}
    >
      <TextField
        select
        required
        label={t('buildings.project')}
        value={draft.projectId}
        onChange={(event) => update('projectId', event.target.value)}
      >
        {choices.map((project) => (
          <MenuItem key={project.id} value={project.id}>
            {project.name}
          </MenuItem>
        ))}
      </TextField>

      <TextField
        required
        label={t('buildings.code')}
        value={draft.code}
        onChange={(event) => update('code', event.target.value)}
        inputProps={{ maxLength: 50 }}
      />

      <TextField
        required
        label={t('buildings.name')}
        value={draft.name}
        onChange={(event) => update('name', event.target.value)}
        inputProps={{ maxLength: 200 }}
      />

      <TextField
        label={t('buildings.address')}
        value={draft.address}
        onChange={(event) => update('address', event.target.value)}
        inputProps={{ maxLength: 500 }}
      />

      <TextField
        type="number"
        label={t('buildings.floorCount')}
        value={draft.numberOfFloors}
        onChange={(event) => update('numberOfFloors', event.target.value)}
        inputProps={{ min: 0, max: 200 }}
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
