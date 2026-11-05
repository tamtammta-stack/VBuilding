import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import ViewListIcon from '@mui/icons-material/ViewList';
import { IconButton, Paper, Tooltip, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { ApartmentStatusColor } from '../../api/enums';
import DataTable from '../../components/DataTable';
import StatusChip from '../../components/StatusChip';
import { areaLabel, cardsLabel, statusLabel } from './apartmentRules';

/**
 * The apartment list. `onEdit` / `onDelete` are left out when the user lacks that permission, so
 * the gates live in the page and this component only asks whether it has a handler.
 */
export default function ApartmentTable({
  apartments,
  loading,
  pagination,
  onOpenDetail,
  onEdit,
  onDelete,
}) {
  const { t } = useTranslation();

  const renderPrimaryContact = (apartment) => (
    <>
      {apartment.primaryContactName}
      {apartment.primaryContactPhone && (
        <Typography variant="caption" color="text.secondary" display="block">
          {apartment.primaryContactPhone}
        </Typography>
      )}
    </>
  );

  const renderActions = (apartment) => (
    <>
      <Tooltip title={t('apartments.detail')}>
        <IconButton size="small" onClick={() => onOpenDetail(apartment)}>
          <ViewListIcon fontSize="small" />
        </IconButton>
      </Tooltip>

      {onEdit && (
        <Tooltip title={t('common.edit')}>
          <IconButton size="small" onClick={() => onEdit(apartment)}>
            <EditIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      )}

      {onDelete && (
        <Tooltip title={t('common.delete')}>
          <IconButton size="small" color="error" onClick={() => onDelete(apartment)}>
            <DeleteIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      )}
    </>
  );

  const columns = [
    {
      key: 'code',
      label: t('apartments.code'),
      render: (apartment) => <strong>{apartment.code}</strong>,
    },
    { key: 'floorName', label: t('apartments.floor') },
    {
      key: 'area',
      label: t('apartments.area'),
      align: 'right',
      render: (apartment) => areaLabel(apartment.area),
    },
    {
      key: 'bedroomCount',
      label: t('apartments.bedrooms'),
      align: 'right',
      render: (apartment) => apartment.bedroomCount || '',
    },
    {
      key: 'status',
      label: t('common.status'),
      render: (apartment) => (
        <StatusChip
          label={statusLabel(apartment.status, t)}
          color={ApartmentStatusColor[apartment.status]}
        />
      ),
    },
    {
      key: 'cards',
      label: t('apartments.cards'),
      render: (apartment) => cardsLabel(apartment.cards, t),
    },
    {
      key: 'primaryContact',
      label: t('apartments.primaryContact'),
      render: renderPrimaryContact,
    },
    { key: 'residentCount', label: t('apartments.residents'), align: 'right' },
    { key: 'vehicleCount', label: t('apartments.vehicles'), align: 'right' },
    { key: 'actions', label: t('common.actions'), align: 'right', render: renderActions },
  ];

  return (
    <Paper>
      <DataTable
        columns={columns}
        rows={apartments}
        loading={loading}
        pagination={pagination}
        size="small"
      />
    </Paper>
  );
}
