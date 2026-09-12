import { MenuItem, Paper, Stack, TextField } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { ResidentTypeValues, enumOptions } from '../../api/enums';
import BuildingFilter from '../../components/BuildingFilter';
import SearchField from '../../components/SearchField';

/**
 * The filter bar of the resident list. `search` bundles the search box state the way
 * `usePagedList` exposes it, which keeps the parameter count down.
 */
export default function ResidentFilters({
  buildingId,
  onBuildingChange,
  filters,
  onFilterChange,
  search,
}) {
  const { t } = useTranslation();
  const typeOptions = enumOptions(t, 'residentType', ResidentTypeValues);

  return (
    <Paper sx={{ p: 2 }}>
      <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
        <BuildingFilter value={buildingId} onChange={onBuildingChange} />

        <TextField
          select
          size="small"
          label={t('residents.type')}
          value={filters.type}
          onChange={(event) => onFilterChange('type', event.target.value)}
          sx={{ minWidth: 170 }}
        >
          <MenuItem value="">{t('common.all')}</MenuItem>
          {typeOptions.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>

        <SearchField
          value={search.keyword}
          onChange={search.onChange}
          onSubmit={search.onSubmit}
          placeholder={t('residents.searchPlaceholder')}
          sx={{ minWidth: 280 }}
        />
      </Stack>
    </Paper>
  );
}
