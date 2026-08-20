import { MenuItem, TextField } from '@mui/material';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../api/client';

/**
 * Building picker shared by the master-data screens.
 * It selects the first building automatically so a screen always has data on open.
 */
export default function BuildingFilter({ value, onChange, allowAll = false, sx }) {
  const { t } = useTranslation();
  const [buildings, setBuildings] = useState([]);

  useEffect(() => {
    let mounted = true;
    api
      .get('/api/app/building')
      .then(({ data }) => {
        if (!mounted) return;
        const items = data.items ?? [];
        setBuildings(items);
        if (!value && !allowAll && items.length > 0) onChange(items[0].id);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Render nothing until the list arrives, otherwise MUI warns about an out-of-range value.
  if (buildings.length === 0) return null;

  return (
    <TextField
      select
      size="small"
      label={t('nav.buildings')}
      value={buildings.some((b) => b.id === value) ? value : ''}
      onChange={(e) => onChange(e.target.value || null)}
      sx={{ minWidth: 220, ...sx }}
    >
      {allowAll && <MenuItem value="">{t('common.all')}</MenuItem>}
      {buildings.map((building) => (
        <MenuItem key={building.id} value={building.id}>
          {building.name}
        </MenuItem>
      ))}
    </TextField>
  );
}
