import { Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import DataTable from '../../components/DataTable';
import { formatDateTime } from '../../utils/format';

/**
 * Every move of the promised completion time, with the reason given at the time. Kept visible
 * because a case that slips three times without explanation is exactly what the reader is
 * looking for, and an ETA field alone would hide it.
 */
export default function CaseEtaHistory({ changes }) {
  const { t, i18n } = useTranslation();
  const at = (value) => formatDateTime(value, i18n.language);

  const columns = [
    { key: 'creationTime', label: t('cases.changedAt'), render: (row) => at(row.creationTime) },
    { key: 'previousEta', label: t('cases.previousEta'), render: (row) => at(row.previousEta) },
    { key: 'newEta', label: t('cases.newEta'), render: (row) => at(row.newEta) },
    { key: 'reason', label: t('cases.reason') },
    { key: 'currentSituation', label: t('cases.currentSituation') },
    {
      key: 'authorName',
      label: t('cases.changedBy'),
      // The name is stripped for a caller who may not see that person, so the column falls back
      // rather than leaving the cell blank as if nobody had made the change.
      render: (row) => row.authorName || t('common.notAvailable'),
    },
  ];

  return (
    <Stack spacing={1}>
      <Typography variant="subtitle2">{t('cases.etaHistory')}</Typography>
      <DataTable
        columns={columns}
        rows={changes}
        size="small"
        emptyMessage={t('cases.noEtaChanges')}
      />
    </Stack>
  );
}
