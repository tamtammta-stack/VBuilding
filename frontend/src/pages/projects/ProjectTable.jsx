import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import { IconButton, Paper, Tooltip } from '@mui/material';
import { useTranslation } from 'react-i18next';
import DataTable from '../../components/DataTable';
import StatusChip from '../../components/StatusChip';

/**
 * The project list. `onEdit` and `onDelete` are left out when the user may not change projects,
 * so the permission gate lives in the page and this component only asks whether it has a handler.
 */
export default function ProjectTable({ projects, loading, onEdit, onDelete }) {
  const { t } = useTranslation();

  const renderActions = (project) => (
    <>
      {onEdit && (
        <Tooltip title={t('common.edit')}>
          <IconButton size="small" onClick={() => onEdit(project)}>
            <EditIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      )}

      {onDelete && (
        <Tooltip title={t('common.delete')}>
          <IconButton size="small" color="error" onClick={() => onDelete(project)}>
            <DeleteIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      )}
    </>
  );

  const columns = [
    { key: 'code', label: t('projects.code'), render: (p) => <strong>{p.code}</strong> },
    { key: 'name', label: t('projects.name') },
    { key: 'address', label: t('projects.address') },
    { key: 'buildingCount', label: t('projects.buildingCount'), align: 'right' },
    { key: 'apartmentCount', label: t('projects.apartmentCount'), align: 'right' },
    {
      key: 'isActive',
      label: t('common.status'),
      render: (p) => (
        <StatusChip
          label={p.isActive ? t('common.active') : t('projects.inactive')}
          color={p.isActive ? 'success' : 'default'}
        />
      ),
    },
    { key: 'actions', label: t('common.actions'), align: 'right', render: renderActions },
  ];

  return (
    <Paper>
      <DataTable
        columns={columns}
        rows={projects}
        loading={loading}
        emptyMessage={t('projects.empty')}
        size="small"
      />
    </Paper>
  );
}
