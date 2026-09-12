import { MenuItem, Paper, Stack, TextField } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { ApartmentStatusValues, enumOptions } from '../../api/enums';
import BuildingFilter from '../../components/BuildingFilter';
import SearchField from '../../components/SearchField';

/**
 * The filter bar of the apartment list. `search` bundles the search box state the way
 * `usePagedList` exposes it, which keeps the parameter count down.
 */
export default function ApartmentFilters({
  buildingId,
  onBuildingChange,
  floors,
  filters,
  onFilterChange,
  search,
}) {
  const { t } = useTranslation();
  const statusOptions = enumOptions(t, 'apartmentStatus', ApartmentStatusValues);

  return (
    <Paper sx={{ p: 2 }}>
      <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
        <BuildingFilter value={buildingId} onChange={onBuildingChange} />

        <TextField
          select
          size="small"
          label={t('apartments.floor')}
          value={filters.floorId}
          onChange={(event) => onFilterChange('floorId', event.target.value)}
          sx={{ minWidth: 150 }}
        >
          <MenuItem value="">{t('common.all')}</MenuItem>
          {floors.map((floor) => (
            <MenuItem key={floor.id} value={floor.id}>
              {floor.name}
            </MenuItem>
          ))}
        </TextField>

        <TextField
          select
          size="small"
          label={t('common.status')}
          value={filters.status}
          onChange={(event) => onFilterChange('status', event.target.value)}
          sx={{ minWidth: 170 }}
        >
          <MenuItem value="">{t('common.all')}</MenuItem>
          {statusOptions.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>

        <SearchField
          value={search.keyword}
          onChange={search.onChange}
          onSubmit={search.onSubmit}
          placeholder={t('apartments.searchPlaceholder')}
          sx={{ minWidth: 280 }}
        />
      </Stack>
    </Paper>
  );
}
