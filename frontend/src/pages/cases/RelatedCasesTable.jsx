import { Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import DataTable from '../../components/DataTable';
import StatusChip from '../../components/StatusChip';
import { formatDateTime } from '../../utils/format';
import { statusColor } from './caseRules';

/**
 * Lịch sử liên quan — recent cases from the same place or the same issue group. A lift that has
 * stopped four times this month is a different problem from one that stopped once, and this is
 * where that shows.
 */
export default function RelatedCasesTable({ cases }) {
  const { t, i18n } = useTranslation();

  const columns = [
    { key: 'code', label: t('cases.code') },
    { key: 'issueGroupName', label: t('cases.issueGroup') },
    { key: 'locationText', label: t('cases.location') },
    {
      key: 'reportedAt',
      label: t('cases.reportedAt'),
      render: (row) => formatDateTime(row.reportedAt, i18n.language),
    },
    {
      key: 'status',
      label: t('common.status'),
      render: (row) => (
        <StatusChip label={t(`enums.caseStatus.${row.status}`)} color={statusColor(row.status)} />
      ),
    },
  ];

  return (
    <Stack spacing={1}>
      <Typography variant="subtitle2">{t('cases.relatedHistory')}</Typography>
      <DataTable columns={columns} rows={cases} size="small" emptyMessage={t('cases.noRelated')} />
    </Stack>
  );
}
