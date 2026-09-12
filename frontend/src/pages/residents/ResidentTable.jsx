import BadgeIcon from '@mui/icons-material/Badge';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import { Chip, IconButton, Paper, Tooltip } from '@mui/material';
import { useTranslation } from 'react-i18next';
import DataTable from '../../components/DataTable';
import { formatDate } from '../../utils/format';
import { canCreateAccount } from './residentRules';

/**
 * The resident list. A missing handler means the user lacks that permission, so the gates live in
 * the page and this component only asks whether it has one.
 */
export default function ResidentTable({
  residents,
  loading,
  pagination,
  onCreateAccount,
  onEdit,
  onDelete,
}) {
  const { t, i18n } = useTranslation();

  const renderName = (resident) => (
    <>
      {resident.fullName}
      {resident.isPrimaryContact && (
        <Chip size="small" label={t('residents.primaryContact')} color="primary" sx={{ ml: 1 }} />
      )}
      {!resident.isActive && <Chip size="small" label={t('residents.movedOut')} sx={{ ml: 1 }} />}
    </>
  );

  const renderActions = (resident) => (
    <>
      {onCreateAccount && canCreateAccount(resident) && (
        <Tooltip title={t('residents.createAccount')}>
          <IconButton size="small" onClick={() => onCreateAccount(resident)}>
            <BadgeIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      )}

      {onEdit && (
        <Tooltip title={t('common.edit')}>
          <IconButton size="small" onClick={() => onEdit(resident)}>
            <EditIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      )}

      {onDelete && (
        <Tooltip title={t('common.delete')}>
          <IconButton size="small" color="error" onClick={() => onDelete(resident)}>
            <DeleteIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      )}
    </>
  );

  const columns = [
    { key: 'fullName', label: t('residents.fullName'), render: renderName },
    { key: 'apartmentCode', label: t('residents.apartment') },
    {
      key: 'type',
      label: t('residents.type'),
      render: (resident) => t(`enums.residentType.${resident.type}`),
    },
    { key: 'phone', label: t('residents.phone') },
    {
      key: 'dateOfBirth',
      label: t('residents.dateOfBirth'),
      render: (resident) => formatDate(resident.dateOfBirth, i18n.language),
    },
    {
      key: 'userName',
      label: t('residents.appAccount'),
      render: (resident) => resident.userName ?? t('common.notAvailable'),
    },
    { key: 'actions', label: t('common.actions'), align: 'right', render: renderActions },
  ];

  return (
    <Paper>
      <DataTable
        columns={columns}
        rows={residents}
        loading={loading}
        pagination={pagination}
        size="small"
      />
    </Paper>
  );
}
