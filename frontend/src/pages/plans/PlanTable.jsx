import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import { IconButton, Paper, Stack, Tooltip } from '@mui/material';
import { useTranslation } from 'react-i18next';
import DataTable from '../../components/DataTable';
import StatusChip from '../../components/StatusChip';
import { formatCurrency } from '../../utils/format';

/**
 * The plan catalogue. `onEdit` and `onDelete` are left out when the user may not change the
 * catalogue, so the permission gate lives in the page and this component only asks whether it
 * has a handler.
 */
export default function PlanTable({ plans, loading, onEdit, onDelete }) {
  const { t, i18n } = useTranslation();

  const renderActions = (plan) => (
    <>
      {onEdit && (
        <Tooltip title={t('common.edit')}>
          <IconButton size="small" onClick={() => onEdit(plan)}>
            <EditIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      )}

      {/* A plan a tenant still sits on cannot be removed; the server refuses and says why. */}
      {onDelete && (
        <Tooltip title={t('common.delete')}>
          <IconButton size="small" color="error" onClick={() => onDelete(plan)}>
            <DeleteIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      )}
    </>
  );

  const renderBadges = (plan) => (
    <Stack direction="row" spacing={1}>
      {plan.isDefault && <StatusChip label={t('plans.isDefault')} color="primary" />}
      <StatusChip
        label={plan.isActive ? t('common.active') : t('plans.inactive')}
        color={plan.isActive ? 'success' : 'default'}
      />
    </Stack>
  );

  const columns = [
    { key: 'code', label: t('plans.code'), render: (plan) => <strong>{plan.code}</strong> },
    { key: 'name', label: t('plans.name') },
    {
      key: 'monthlyPrice',
      label: t('plans.monthlyPrice'),
      align: 'right',
      render: (plan) => formatCurrency(plan.monthlyPrice, i18n.language),
    },
    { key: 'tenantCount', label: t('plans.tenantCount'), align: 'right' },
    { key: 'badges', label: t('common.status'), render: renderBadges },
    { key: 'actions', label: t('common.actions'), align: 'right', render: renderActions },
  ];

  return (
    <Paper>
      <DataTable columns={columns} rows={plans} loading={loading} size="small" />
    </Paper>
  );
}
