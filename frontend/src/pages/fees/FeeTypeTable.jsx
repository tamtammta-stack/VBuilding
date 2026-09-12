import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import { IconButton, Paper, Tooltip } from '@mui/material';
import { useTranslation } from 'react-i18next';
import DataTable from '../../components/DataTable';
import StatusChip from '../../components/StatusChip';
import { formatCurrency } from '../../utils/format';

/** The fee-type catalogue. A missing `onEdit` / `onDelete` means the user lacks that permission. */
export default function FeeTypeTable({ feeTypes, loading, onEdit, onDelete }) {
  const { t, i18n } = useTranslation();

  const renderActions = (feeType) => (
    <>
      {onEdit && (
        <Tooltip title={t('common.edit')}>
          <IconButton size="small" onClick={() => onEdit(feeType)}>
            <EditIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      )}

      {onDelete && (
        <Tooltip title={t('common.delete')}>
          <IconButton size="small" color="error" onClick={() => onDelete(feeType)}>
            <DeleteIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      )}
    </>
  );

  const columns = [
    {
      key: 'code',
      label: t('fees.feeCode'),
      render: (feeType) => <strong>{feeType.code}</strong>,
    },
    { key: 'name', label: t('fees.feeName') },
    {
      key: 'calculation',
      label: t('fees.calculation'),
      render: (feeType) => t(`enums.feeCalculation.${feeType.calculation}`),
    },
    {
      key: 'unitPrice',
      label: t('fees.unitPriceLabel'),
      align: 'right',
      render: (feeType) => formatCurrency(feeType.unitPrice, i18n.language),
    },
    { key: 'unit', label: t('fees.unit') },
    { key: 'usageCount', label: t('fees.usage'), align: 'right' },
    {
      key: 'status',
      label: t('common.status'),
      render: (feeType) => (
        <StatusChip
          label={feeType.isActive ? t('common.active') : t('common.locked')}
          color={feeType.isActive ? 'success' : 'default'}
        />
      ),
    },
    { key: 'actions', label: t('common.actions'), align: 'right', render: renderActions },
  ];

  return (
    <Paper>
      <DataTable columns={columns} rows={feeTypes} loading={loading} size="small" />
    </Paper>
  );
}
