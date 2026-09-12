import { Checkbox, FormControlLabel, MenuItem, Paper, Stack, TextField } from '@mui/material';
import { useTranslation } from 'react-i18next';
import {
  CasePriorityValues,
  CaseStatusValues,
  CaseTypeValues,
  HandlingDepartmentValues,
  enumOptions,
} from '../../api/enums';
import BuildingFilter from '../../components/BuildingFilter';
import SearchField from '../../components/SearchField';

/**
 * The filter bar of the coordination list. `search` bundles the search-box state the way the
 * board hook exposes it, and `assignees` is empty for a caller who may not list users, which
 * simply leaves that dropdown with nothing but "all".
 */
export default function CaseBoardFilters({
  buildingId,
  onBuildingChange,
  filters,
  onFilterChange,
  search,
  assignees,
}) {
  const { t } = useTranslation();

  const selects = [
    {
      field: 'caseType',
      label: t('cases.caseType'),
      options: enumOptions(t, 'caseType', CaseTypeValues),
    },
    {
      field: 'status',
      label: t('common.status'),
      options: enumOptions(t, 'caseStatus', CaseStatusValues),
    },
    {
      field: 'priority',
      label: t('cases.priority'),
      options: enumOptions(t, 'casePriority', CasePriorityValues),
    },
    {
      field: 'department',
      label: t('cases.department'),
      options: enumOptions(t, 'department', HandlingDepartmentValues),
    },
    {
      field: 'assigneeUserId',
      label: t('cases.assignee'),
      options: assignees.map((user) => ({ value: user.id, label: user.userName })),
    },
  ];

  const toggles = [
    { field: 'onlyOverdue', label: t('cases.onlyOverdue') },
    { field: 'onlyMine', label: t('cases.onlyMine') },
  ];

  return (
    <Paper sx={{ p: 2 }}>
      <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap alignItems="center">
        <BuildingFilter value={buildingId} onChange={onBuildingChange} />

        {selects.map((select) => (
          <TextField
            key={select.field}
            select
            size="small"
            label={select.label}
            value={filters[select.field]}
            onChange={(event) => onFilterChange(select.field, event.target.value)}
            sx={{ minWidth: 170 }}
          >
            <MenuItem value="">{t('common.all')}</MenuItem>
            {select.options.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </TextField>
        ))}

        {toggles.map((toggle) => (
          <FormControlLabel
            key={toggle.field}
            label={toggle.label}
            control={
              <Checkbox
                checked={filters[toggle.field]}
                onChange={(event) => onFilterChange(toggle.field, event.target.checked)}
              />
            }
          />
        ))}

        <SearchField
          value={search.keyword}
          onChange={search.onChange}
          onSubmit={search.onSubmit}
          placeholder={t('cases.searchPlaceholder')}
        />
      </Stack>
    </Paper>
  );
}
