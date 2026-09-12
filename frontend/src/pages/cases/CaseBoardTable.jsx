import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import PersonAddAltIcon from '@mui/icons-material/PersonAddAlt';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { IconButton, Paper, Stack, Tooltip, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { P } from '../../api/permissions';
import DataTable from '../../components/DataTable';
import StatusChip from '../../components/StatusChip';
import { useAuth } from '../../context/AuthContext';
import CaseBadges from './CaseBadges';
import { priorityColor, statusColor } from './caseRules';

/**
 * Danh sách điều phối. `onAssign` and `onEscalate` are left out when the user holds neither
 * power, so the permission gate lives in the page and this component only asks whether it has a
 * handler. The reporter column is dropped the same way — the server strips those fields too.
 */
export default function CaseBoardTable({
  cases,
  loading,
  pagination,
  onOpenDetail,
  onAssign,
  onEscalate,
}) {
  const { t } = useTranslation();
  const { can } = useAuth();

  const renderActions = (row) => (
    <>
      <Tooltip title={t('common.details')}>
        <IconButton size="small" onClick={() => onOpenDetail(row)}>
          <VisibilityIcon fontSize="small" />
        </IconButton>
      </Tooltip>

      {onAssign && (
        <Tooltip title={t('cases.assign')}>
          <IconButton size="small" onClick={() => onAssign(row)}>
            <PersonAddAltIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      )}

      {onEscalate && (
        <Tooltip title={t('cases.escalate')}>
          <IconButton size="small" color="warning" onClick={() => onEscalate(row)}>
            <ArrowUpwardIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      )}
    </>
  );

  const columns = [
    {
      key: 'code',
      label: t('cases.code'),
      render: (row) => (
        <Stack>
          <Typography variant="body2" fontWeight={700}>
            {row.code}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {t(`enums.caseType.${row.caseType}`)}
          </Typography>
        </Stack>
      ),
    },
    { key: 'issueGroupName', label: t('cases.issueGroup') },
    { key: 'locationText', label: t('cases.location') },
    can(P.cases.viewReporter) && {
      key: 'reporterName',
      label: t('cases.reporter'),
      render: (row) => row.reporterName ?? t('common.notAvailable'),
    },
    {
      key: 'priority',
      label: t('cases.priority'),
      render: (row) => (
        <StatusChip
          label={t(`enums.casePriority.${row.priority}`)}
          color={priorityColor(row.priority)}
        />
      ),
    },
    {
      key: 'status',
      label: t('common.status'),
      render: (row) => (
        <StatusChip label={t(`enums.caseStatus.${row.status}`)} color={statusColor(row.status)} />
      ),
    },
    { key: 'badges', label: t('cases.flags'), render: (row) => <CaseBadges subject={row} /> },
    {
      key: 'assigneeName',
      label: t('cases.assignee'),
      render: (row) => row.assigneeName ?? t('cases.unassigned'),
    },
    { key: 'actions', label: t('common.actions'), align: 'right', render: renderActions },
  ].filter(Boolean);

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
