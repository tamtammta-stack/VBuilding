import { MenuItem, Paper, Stack, TextField } from '@mui/material';
import { useTranslation } from 'react-i18next';
import BuildingFilter from '../../components/BuildingFilter';
import { recentYears } from './reportCharts';

/** Anything older than three years is archived, so the filter does not offer it. */
const YEAR_CHOICES = recentYears(3);

/** Period and scope of the whole screen: one year, one building or all of them. */
export default function ReportFilters({ year, onYearChange, buildingId, onBuildingChange }) {
  const { t } = useTranslation();

  return (
    <Paper sx={{ p: 2 }}>
      <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
        <TextField
          select
          size="small"
          label={t('reports.year')}
          value={year}
          onChange={(event) => onYearChange(Number(event.target.value))}
          sx={{ minWidth: 140 }}
        >
          {YEAR_CHOICES.map((option) => (
            <MenuItem key={option} value={option}>
              {option}
            </MenuItem>
          ))}
        </TextField>

        <BuildingFilter allowAll value={buildingId} onChange={onBuildingChange} />
      </Stack>
    </Paper>
  );
}
