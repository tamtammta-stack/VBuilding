import VisibilityIcon from '@mui/icons-material/Visibility';
import { IconButton, Paper, Tooltip } from '@mui/material';
import { useTranslation } from 'react-i18next';
import DataTable from '../../components/DataTable';
import StatusChip from '../../components/StatusChip';
import { formatDateTime } from '../../utils/format';
import { statusColor } from './caseRules';

/** The resident's own cases: what was reported, where it stands, when it was sent. */
export default function MyCasesTable({ cases, loading, pagination, onOpenDetail }) {
  const { t, i18n } = useTranslation();

  const columns = [
    { key: 'code', label: t('cases.code'), render: (row) => <strong>{row.code}</strong> },
    {
      key: 'caseType',
      label: t('cases.caseType'),
      render: (row) => t(`enums.caseType.${row.caseType}`),
    },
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
    {
      key: 'actions',
      label: t('common.actions'),
      align: 'right',
      render: (row) => (
        <Tooltip title={t('common.details')}>
          <IconButton size="small" onClick={() => onOpenDetail(row)}>
            <VisibilityIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      ),
    },
  ];

  return (
    <Paper>
      <DataTable
        columns={columns}
        rows={cases}
        loading={loading}
        pagination={pagination}
        size="small"
      />
    </Paper>
  );
}
