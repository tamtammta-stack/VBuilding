import { MenuItem, Paper, Stack, TextField } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { PERMISSION_TARGET } from '../../api';
import SearchField from '../../components/SearchField';
import PermissionHistoryTable from './PermissionHistoryTable';
import { usePermissionHistory } from './usePermissionHistory';

/** The "who granted what" tab of the roles screen: a filter bar over the append-only history. */
export default function PermissionHistoryPanel({ notice }) {
  const { t } = useTranslation();
  const history = usePermissionHistory(notice);

  return (
    <Stack spacing={2}>
      <Paper sx={{ p: 2 }}>
        <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
          <TextField
            select
            size="small"
            label={t('roles.historyTarget')}
            value={history.targetKind}
            onChange={(event) => history.setTargetKind(event.target.value)}
            sx={{ minWidth: 170 }}
          >
            <MenuItem value="">{t('common.all')}</MenuItem>
            <MenuItem value={PERMISSION_TARGET.role}>{t('roles.historyTargetRole')}</MenuItem>
            <MenuItem value={PERMISSION_TARGET.user}>{t('roles.historyTargetUser')}</MenuItem>
          </TextField>

          <SearchField
            value={history.keyword}
            onChange={history.setKeyword}
            onSubmit={history.submitSearch}
            placeholder={t('roles.historySearch')}
            sx={{ minWidth: 300 }}
          />
        </Stack>
      </Paper>

      <PermissionHistoryTable
        lines={history.items}
        loading={history.loading}
        pagination={history.pagination}
      />
    </Stack>
  );
}
