import { ListSubheader, MenuItem, TextField, Tooltip } from '@mui/material';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { buildingsApi, errorMessage } from '../api';
import { useLookup } from '../hooks';
import { buildingSections } from '../pages/projects/projectRules';

/**
 * Building picker shared by the master-data screens.
 * It selects the first building automatically so a screen always has data on open,
 * and shows why it is empty instead of silently disappearing.
 *
 * Buildings are listed under their project once the workspace has more than one, so two
 * "Block A" in different developments are still telling apart.
 */
export default function BuildingFilter({ value, onChange, allowAll = false, sx }) {
  const { t } = useTranslation();
  const { options: buildings, loading, error } = useLookup(() => buildingsApi.options(), []);

  useEffect(() => {
    // A screen that insists on one building would stay blank until the user picked; "all" is a
    // valid choice for the screens that offer it, so those are left alone.
    if (allowAll || value || buildings.length === 0) return;
    onChange(buildings[0].id);
  }, [allowAll, buildings, onChange, value]);

  // Usually a missing VBuilding.Buildings permission; the page would otherwise just render blank
  // with no explanation.
  const message = error ? errorMessage(error) : '';

  const sections = buildingSections(buildings);
  const grouped = sections.length > 1;

  const select = (
    <TextField
      select
      size="small"
      label={t('nav.buildings')}
      value={buildings.some((building) => building.id === value) ? value : ''}
      onChange={(event) => onChange(event.target.value || null)}
      disabled={loading || buildings.length === 0}
      error={Boolean(message)}
      helperText={message || undefined}
      sx={{ minWidth: 220, ...sx }}
    >
      {allowAll && <MenuItem value="">{t('common.all')}</MenuItem>}
      {/* A flat list, not nested elements: a Select only matches items it finds directly. */}
      {sections.flatMap((section) => [
        grouped && <ListSubheader key={`project-${section.key}`}>{section.label}</ListSubheader>,
        ...section.buildings.map((building) => (
          <MenuItem key={building.id} value={building.id} sx={grouped ? { pl: 4 } : undefined}>
            {building.name}
          </MenuItem>
        )),
      ])}
    </TextField>
  );

  return message ? <Tooltip title={message}>{select}</Tooltip> : select;
}
