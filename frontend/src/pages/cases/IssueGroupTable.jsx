import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import { IconButton, Paper, Tooltip } from '@mui/material';
import { useTranslation } from 'react-i18next';
import DataTable from '../../components/DataTable';
import StatusChip from '../../components/StatusChip';
import { durationLabel } from './caseRules';

/**
 * The issue-group catalogue. `onEdit` and `onDelete` are left out when the user may not change
 * the catalogue, so the permission gate lives in the page and this component only asks whether
 * it has a handler.
 */
export default function IssueGroupTable({ groups, loading, pagination, onEdit, onDelete }) {
  const { t } = useTranslation();

  const renderActions = (group) => (
    <>
      {onEdit && (
        <Tooltip title={t('common.edit')}>
          <IconButton size="small" onClick={() => onEdit(group)}>
            <EditIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      )}

      {/* A group already used by a case cannot be removed; the server refuses and says why. */}
      {onDelete && (
        <Tooltip title={t('common.delete')}>
          <IconButton size="small" color="error" onClick={() => onDelete(group)}>
            <DeleteIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      )}
    </>
  );

  const columns = [
    { key: 'code', label: t('issueGroups.code'), render: (group) => <strong>{group.code}</strong> },
    { key: 'name', label: t('issueGroups.name') },
    {
      key: 'caseType',
      label: t('issueGroups.caseType'),
      render: (group) => t(`enums.caseType.${group.caseType}`),
    },
    {
      key: 'defaultDepartment',
      label: t('issueGroups.department'),
      render: (group) => t(`enums.department.${group.defaultDepartment}`),
    },
    {
      key: 'slaMinutes',
      label: t('issueGroups.sla'),
      render: (group) => durationLabel(group.slaMinutes, t),
    },
    {
      key: 'defaultPriority',
      label: t('issueGroups.defaultPriority'),
      render: (group) => t(`enums.casePriority.${group.defaultPriority}`),
    },
    { key: 'caseCount', label: t('issueGroups.caseCount'), align: 'right' },
    {
      key: 'isActive',
      label: t('common.status'),
      render: (group) => (
        <StatusChip
          label={t(group.isActive ? 'common.active' : 'issueGroups.inactive')}
          color={group.isActive ? 'success' : 'default'}
        />
      ),
    },
    { key: 'actions', label: t('common.actions'), align: 'right', render: renderActions },
  ];

  return (
    <Paper>
      <DataTable
        columns={columns}
        rows={groups}
        loading={loading}
        pagination={pagination}
        size="small"
      />
    </Paper>
  );
}
