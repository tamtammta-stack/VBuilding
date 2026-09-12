import { MenuItem, Paper, Stack, TextField } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { InvoiceStatusValues, enumOptions } from '../../api/enums';
import BuildingFilter from '../../components/BuildingFilter';
import SearchField from '../../components/SearchField';
import { MONTHS, monthLabel, recentYears } from './invoiceRules';

/** Invoices older than three years are archived, so the filter does not offer them. */
const YEAR_CHOICES = recentYears(3);

/**
 * The filter bar of the invoice tab. `search` bundles the search box state as `usePagedList`
 * exposes it, which keeps the parameter count down.
 */
export default function InvoiceFilters({
  buildingId,
  onBuildingChange,
  filters,
  onFilterChange,
  search,
}) {
  const { t } = useTranslation();
  const statusOptions = enumOptions(t, 'invoiceStatus', InvoiceStatusValues);

  return (
    <Paper sx={{ p: 2 }}>
      <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
        <BuildingFilter value={buildingId} onChange={onBuildingChange} />

        <TextField
          select
          size="small"
          label={t('fees.year')}
          value={filters.year}
          onChange={(event) => onFilterChange('year', event.target.value)}
          sx={{ minWidth: 120 }}
        >
          {YEAR_CHOICES.map((year) => (
            <MenuItem key={year} value={year}>
              {year}
            </MenuItem>
          ))}
        </TextField>

        <TextField
          select
          size="small"
          label={t('fees.month')}
          value={filters.month}
          onChange={(event) => onFilterChange('month', event.target.value)}
          sx={{ minWidth: 120 }}
        >
          <MenuItem value="">{t('common.all')}</MenuItem>
          {MONTHS.map((month) => (
            <MenuItem key={month} value={month}>
              {monthLabel(month)}
            </MenuItem>
          ))}
        </TextField>

        <TextField
          select
          size="small"
          label={t('common.status')}
          value={filters.status}
          onChange={(event) => onFilterChange('status', event.target.value)}
          sx={{ minWidth: 180 }}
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
          placeholder={t('fees.searchPlaceholder')}
          sx={{ minWidth: 240 }}
        />
      </Stack>
    </Paper>
  );
}
