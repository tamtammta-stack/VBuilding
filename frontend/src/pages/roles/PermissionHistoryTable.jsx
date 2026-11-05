import { Paper, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { PERMISSION_CHANGE, PERMISSION_TARGET } from '../../api';
import DataTable from '../../components/DataTable';
import StatusChip from '../../components/StatusChip';
import { formatDateTime } from '../../utils/format';
import { roleLabel } from '../../utils/roles';

/** A role is shown under its job title; a user under the name captured when the change was made. */
function targetLabel(line, t) {
  const kind = t(
    line.targetKind === PERMISSION_TARGET.role
      ? 'roles.historyTargetRole'
      : 'roles.historyTargetUser',
  );
  const name =
    line.targetKind === PERMISSION_TARGET.role ? roleLabel(t, line.targetName) : line.targetName;
  return `${kind}: ${name}`;
}

/** The server already localised a permission; a role membership is a role name to translate here. */
function itemLabel(line, t) {
  return line.changeKind === PERMISSION_CHANGE.roleMembership
    ? t('roles.historyRoleMembership', { role: roleLabel(t, line.itemName) })
    : line.itemDisplayName;
}

/** One line per right that changed hands: when, who did it, to whom, which right, which way. */
export default function PermissionHistoryTable({ lines, loading, pagination }) {
  const { t, i18n } = useTranslation();

  const columns = [
    {
      key: 'changedAt',
      label: t('roles.historyTime'),
      render: (line) => formatDateTime(line.changedAt, i18n.language),
    },
    {
      key: 'changedByName',
      label: t('roles.historyActor'),
      render: (line) => line.changedByName ?? t('common.notAvailable'),
    },
    { key: 'target', label: t('roles.historyTarget'), render: (line) => targetLabel(line, t) },
    {
      key: 'item',
      label: t('roles.historyItem'),
      render: (line) => (
        <>
          {itemLabel(line, t)}
          <Typography variant="caption" color="text.secondary" display="block">
            {line.itemName}
          </Typography>
        </>
      ),
    },
    {
      key: 'isGranted',
      label: t('roles.historyChange'),
      render: (line) => (
        <StatusChip
          label={t(line.isGranted ? 'roles.historyGranted' : 'roles.historyRevoked')}
          color={line.isGranted ? 'success' : 'default'}
        />
      ),
    },
  ];

  return (
    <Paper>
      <DataTable
        columns={columns}
        rows={lines}
        loading={loading}
        pagination={pagination}
        emptyMessage={t('roles.historyEmpty')}
        size="small"
      />
    </Paper>
  );
}
