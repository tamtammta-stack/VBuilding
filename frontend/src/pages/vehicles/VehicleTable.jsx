import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import { IconButton, Paper, Tooltip } from '@mui/material';
import { useTranslation } from 'react-i18next';
import DataTable from '../../components/DataTable';
import StatusChip from '../../components/StatusChip';
import { formatDate } from '../../utils/format';

/**
 * The registered vehicles of a building. A missing `onEdit` / `onDelete` means the user lacks that
 * permission, so the gates live in the page and this component only asks whether it has a handler.
 */
export default function VehicleTable({ vehicles, loading, pagination, onEdit, onDelete }) {
  const { t, i18n } = useTranslation();

  const renderActions = (vehicle) => (
    <>
      {onEdit && (
        <Tooltip title={t('common.edit')}>
          <IconButton size="small" onClick={() => onEdit(vehicle)}>
            <EditIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      )}

      {onDelete && (
        <Tooltip title={t('common.delete')}>
          <IconButton size="small" color="error" onClick={() => onDelete(vehicle)}>
            <DeleteIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      )}
    </>
  );

  const columns = [
    {
      key: 'plateNumber',
      label: t('vehicles.plateNumber'),
      render: (vehicle) => <strong>{vehicle.plateNumber}</strong>,
    },
    {
      key: 'type',
      label: t('vehicles.type'),
      render: (vehicle) => t(`enums.vehicleType.${vehicle.type}`),
    },
    { key: 'apartmentCode', label: t('vehicles.apartment') },
    {
      key: 'residentName',
      label: t('vehicles.owner'),
      render: (vehicle) => vehicle.residentName ?? vehicle.ownerName ?? t('common.notAvailable'),
    },
    {
      key: 'cardNumber',
      label: t('vehicles.card'),
      render: (vehicle) => vehicle.cardNumber ?? t('common.notAvailable'),
    },
    {
      key: 'expiredAt',
      label: t('vehicles.expiry'),
      render: (vehicle) => formatDate(vehicle.expiredAt, i18n.language),
    },
    {
      key: 'status',
      label: t('common.status'),
      render: (vehicle) => (
        <StatusChip
          label={vehicle.isActive ? t('vehicles.inUse') : t('vehicles.stopped')}
          color={vehicle.isActive ? 'success' : 'default'}
        />
      ),
    },
    { key: 'actions', label: t('common.actions'), align: 'right', render: renderActions },
  ];

  return (
    <Paper>
      <DataTable
        columns={columns}
        rows={vehicles}
        loading={loading}
        pagination={pagination}
        size="small"
      />
    </Paper>
  );
}
